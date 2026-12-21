from typing import Optional
from uuid import UUID

from django.db.models import Case, Count, IntegerField, Q, Value, When
from ninja import Router

from apps.catalog.meilisearch_client import buscar_autocomplete_meili
from apps.catalog.schemas import (
    DepartamentoOpcaoOut,
    MateriaBuscaOut,
    MateriaDetalheOut,
    ProfessorListItemOut,
    ProfessorProfileOut,
)
from apps.catalog.services import (
    buscar_materias as fetch_materias_busca,
    get_materia_por_codigo as fetch_materia_detalhe,
    get_professor_profile as fetch_professor_profile,
    list_professores as fetch_professores_list,
    listar_departamentos as fetch_departamentos,
)
from apps.core.pagination import PaginatedResponse

router = Router()
catalog_router = router


@router.get("/health")
def health_check(request):
    """Confirma que o módulo de catálogo está no ar."""
    return {"status": "ok", "module": "catalog"}


@router.get(
    "/autocomplete",
    summary="Busca instantânea via Meilisearch com sugestão para autocompletar por Tab",
)
def autocomplete_catalogo(
    request,
    termo: str = "",
    tipo: str = "disciplinas",
    departamento: UUID | None = None,
    limit: int = 5,
):
    """
    Busca instantânea (<30ms) no Meilisearch com tolerância a erros de digitação,
    sinônimos da UnB (c1, apc, f1, ed...) e sugestão de autocompletar para Tab.
    Suporta tipo='todos' (disciplinas + docentes relacionados), 'disciplinas' ou 'docentes'.
    """
    from catalog.models import Materia, Professor

    termo_limpo = termo.strip()
    limit_seguro = max(1, min(limit, 10))
    dept_str = str(departamento) if departamento else None

    def _map_materia(h: dict) -> dict:
        return {
            "id": h.get("id"),
            "codigo_materia": h.get("codigo_materia", ""),
            "nome": h.get("nome", ""),
            "creditos": h.get("creditos"),
            "total_turmas": h.get("total_turmas", 0),
            "nivel_de_ensino": h.get("nivel_de_ensino"),
            "departamento": (
                {
                    "codigo": h.get("departamento_codigo") or "",
                    "nome": h.get("departamento_nome") or "",
                }
                if h.get("departamento_codigo") or h.get("departamento_nome")
                else None
            ),
            "destaque": h.get("_formatted", {}).get("nome"),
        }

    def _map_professor(h: dict) -> dict:
        return {
            "id": h["id"],
            "nome_completo": h.get("nome_completo", ""),
            "slug": h.get("slug", ""),
            "url_foto": h.get("url_foto"),
            "titulo_academico": h.get("titulo_academico"),
            "departamento": (
                {
                    "id": h.get("departamento_id"),
                    "codigo": h.get("departamento_codigo") or "",
                    "nome": h.get("departamento_nome") or "",
                }
                if h.get("departamento_codigo") or h.get("departamento_nome")
                else None
            ),
            "destaque": h.get("_formatted", {}).get("nome_completo"),
        }

    if not termo_limpo and departamento is None:
        return {
            "items": [],
            "disciplinas": [],
            "docentes": [],
            "total_estimado": 0,
            "total_disciplinas": 0,
            "total_docentes": 0,
            "tempo_ms": 0,
            "sugestao_tab": None,
            "fonte": "meilisearch",
        }

    def _buscar_disciplinas_postgres(
        termo_q: str, depto_id: str | None, limite: int
    ) -> tuple[list[dict], int, str | None]:
        qs_mat = Materia.objects.select_related("departamento").annotate(
            total_turmas=Count("turmas", distinct=True)
        )
        if depto_id:
            qs_mat = qs_mat.filter(departamento_id=depto_id)
        if termo_q:
            qs_mat = (
                qs_mat.filter(
                    Q(codigo_materia__icontains=termo_q) | Q(nome__icontains=termo_q)
                )
                .annotate(
                    prioridade_match=Case(
                        When(codigo_materia__iexact=termo_q, then=Value(0)),
                        When(codigo_materia__istartswith=termo_q, then=Value(1)),
                        When(nome__istartswith=termo_q, then=Value(2)),
                        default=Value(3),
                        output_field=IntegerField(),
                    ),
                    prioridade_nivel=Case(
                        When(nivel_de_ensino__iexact="GRADUAÇÃO", then=Value(0)),
                        default=Value(1),
                        output_field=IntegerField(),
                    ),
                )
                .order_by("prioridade_match", "prioridade_nivel", "-total_turmas", "nome")
            )
        else:
            qs_mat = qs_mat.order_by("-total_turmas", "nome")

        total_count = qs_mat.count()
        mats_rows = list(qs_mat[:limite])
        items_out = [
            {
                "id": str(m.id),
                "codigo_materia": m.codigo_materia,
                "nome": m.nome,
                "creditos": m.creditos,
                "total_turmas": m.total_turmas,
                "nivel_de_ensino": m.nivel_de_ensino,
                "departamento": (
                    {"codigo": m.departamento.codigo, "nome": m.departamento.nome}
                    if m.departamento
                    else None
                ),
                "destaque": None,
            }
            for m in mats_rows
        ]
        sug_tab = None
        if termo_q and mats_rows:
            top_m = mats_rows[0]
            if (
                top_m.codigo_materia.lower().startswith(termo_q.lower())
                and len(top_m.codigo_materia) > len(termo_q)
            ):
                sug_tab = termo_q + top_m.codigo_materia[len(termo_q):]
            elif (
                top_m.nome.lower().startswith(termo_q.lower())
                and len(top_m.nome) > len(termo_q)
            ):
                sug_tab = termo_q + top_m.nome[len(termo_q):]
        return items_out, total_count, sug_tab

    def _buscar_docentes_postgres(
        termo_q: str, depto_id: str | None, limite: int
    ) -> tuple[list[dict], int, str | None]:
        qs_prof = Professor.objects.select_related("departamento")
        if depto_id:
            qs_prof = qs_prof.filter(departamento_id=depto_id)
        if termo_q:
            qs_prof = (
                qs_prof.filter(nome_completo__icontains=termo_q)
                .annotate(
                    prioridade_match=Case(
                        When(nome_completo__istartswith=termo_q, then=Value(0)),
                        default=Value(1),
                        output_field=IntegerField(),
                    )
                )
                .order_by("prioridade_match", "nome_completo")
            )
        else:
            qs_prof = qs_prof.order_by("nome_completo")

        total_count = qs_prof.count()
        profs_rows = list(qs_prof[:limite])
        items_out = [
            {
                "id": str(p.id),
                "nome_completo": p.nome_completo,
                "slug": p.slug,
                "url_foto": p.url_foto,
                "titulo_academico": p.titulo_academico,
                "departamento": (
                    {
                        "id": str(p.departamento_id),
                        "codigo": p.departamento.codigo,
                        "nome": p.departamento.nome,
                    }
                    if p.departamento
                    else None
                ),
                "destaque": None,
            }
            for p in profs_rows
        ]
        sug_tab = None
        if termo_q and profs_rows:
            top_p = profs_rows[0]
            if (
                top_p.nome_completo.lower().startswith(termo_q.lower())
                and len(top_p.nome_completo) > len(termo_q)
            ):
                sug_tab = termo_q + top_p.nome_completo[len(termo_q):]
        return items_out, total_count, sug_tab

    if tipo == "todos":
        res_mat = buscar_autocomplete_meili(
            termo=termo_limpo, tipo="disciplinas", departamento_id=dept_str, limit=3
        )
        res_prof = buscar_autocomplete_meili(
            termo=termo_limpo, tipo="docentes", departamento_id=dept_str, limit=2
        )

        disciplinas = [_map_materia(h) for h in (res_mat["hits"] if res_mat else [])]
        docentes = [_map_professor(h) for h in (res_prof["hits"] if res_prof else [])]
        sugestao = (res_mat or {}).get("sugestao_tab") or (res_prof or {}).get("sugestao_tab")
        total_disc = res_mat["total_estimado"] if res_mat else 0
        total_doc = res_prof["total_estimado"] if res_prof else 0

        # Fallback instantâneo para PostgreSQL quando Meilisearch estiver desativado/indisponível
        if res_mat is None:
            disciplinas, total_disc, sug_mat = _buscar_disciplinas_postgres(
                termo_limpo, dept_str, 3
            )
            sugestao = sugestao or sug_mat

        if res_prof is None:
            docentes, total_doc, sug_prof = _buscar_docentes_postgres(
                termo_limpo, dept_str, 2
            )
            sugestao = sugestao or sug_prof

        # Se a busca encontrou matérias mas poucos docentes pelo nome, busca docentes que dão essas matérias
        if disciplinas and len(docentes) < 2:
            materia_ids = [d["id"] for d in disciplinas if d.get("id")]
            existentes = {p["id"] for p in docentes}
            profs_relacionados = (
                Professor.objects.select_related("departamento")
                .filter(
                    Q(turmas__materia_id__in=materia_ids)
                    | Q(turmas_docentes__materia_id__in=materia_ids)
                )
                .distinct()[:4]
            )
            for p in profs_relacionados:
                pid = str(p.id)
                if pid in existentes:
                    continue
                existentes.add(pid)
                docentes.append(
                    {
                        "id": pid,
                        "nome_completo": p.nome_completo,
                        "slug": p.slug,
                        "url_foto": p.url_foto,
                        "titulo_academico": p.titulo_academico,
                        "departamento": (
                            {
                                "id": str(p.departamento_id),
                                "codigo": p.departamento.codigo,
                                "nome": p.departamento.nome,
                            }
                            if p.departamento
                            else None
                        ),
                        "destaque": None,
                    }
                )
                if len(docentes) >= 2:
                    break

        total_doc = max(total_doc, len(docentes))
        return {
            "items": [],
            "disciplinas": disciplinas[:3],
            "docentes": docentes[:2],
            "total_estimado": total_disc + total_doc,
            "total_disciplinas": total_disc,
            "total_docentes": total_doc,
            "tempo_ms": (res_mat or {}).get("tempo_ms", 0),
            "sugestao_tab": sugestao,
            "fonte": "meilisearch" if (res_mat or res_prof) else "postgres",
        }

    resultado_meili = buscar_autocomplete_meili(
        termo=termo_limpo,
        tipo=tipo,
        departamento_id=dept_str,
        limit=limit_seguro,
    )

    if resultado_meili is not None:
        items = (
            [_map_professor(h) for h in resultado_meili["hits"]]
            if tipo == "docentes"
            else [_map_materia(h) for h in resultado_meili["hits"]]
        )
        return {
            "items": items,
            "total_estimado": resultado_meili["total_estimado"],
            "tempo_ms": resultado_meili["tempo_ms"],
            "sugestao_tab": resultado_meili["sugestao_tab"],
            "fonte": "meilisearch",
        }

    # Fallback para PostgreSQL se o Meilisearch não responder
    if tipo == "docentes":
        items, total_est, sugestao = _buscar_docentes_postgres(
            termo_limpo, dept_str, limit_seguro
        )
        return {
            "items": items,
            "total_estimado": total_est,
            "tempo_ms": 0,
            "sugestao_tab": sugestao,
            "fonte": "postgres",
        }

    items, total_est, sugestao = _buscar_disciplinas_postgres(
        termo_limpo, dept_str, limit_seguro
    )
    return {
        "items": items,
        "total_estimado": total_est,
        "tempo_ms": 0,
        "sugestao_tab": sugestao,
        "fonte": "postgres",
    }


@router.get(
    "/departamentos",
    response=list[DepartamentoOpcaoOut],
    summary="Listar departamentos que têm matérias",
)
def listar_departamentos(request):
    """Lista os departamentos com matérias, em ordem alfabética, para filtros."""
    return fetch_departamentos()


@router.get(
    "/materia/busca",
    response=PaginatedResponse[MateriaBuscaOut],
    summary="Buscar matérias por termo (mínimo de 3 caracteres) e/ou departamento",
)
def buscar_materias(
    request,
    termo: str | None = None,
    departamento: UUID | None = None,
    page: int = 1,
    page_size: int = 20,
):
    """Busca matérias por código ou nome, ignorando acentos e caixa, com filtro opcional por departamento."""
    return fetch_materias_busca(
        termo=termo, departamento=departamento, page=page, page_size=page_size
    )


@router.get(
    "/materia/{codigo}",
    response=MateriaDetalheOut,
    summary="Detalhes completos da matéria pelo código",
)
def get_materia(request, codigo: str, nivel: str | None = None):
    """Retorna todos os dados da matéria, incluindo pré-requisitos com nome e turmas."""
    return fetch_materia_detalhe(codigo, nivel)


@router.get(
    "/professores",
    response=PaginatedResponse[ProfessorListItemOut],
    summary="Listar professores com filtros e paginação",
)
@router.get(
    "/professores/",
    response=PaginatedResponse[ProfessorListItemOut],
    include_in_schema=False,
)
@router.get(
    "/professors",
    response=PaginatedResponse[ProfessorListItemOut],
    include_in_schema=False,
)
@router.get(
    "/professors/",
    response=PaginatedResponse[ProfessorListItemOut],
    include_in_schema=False,
)
def list_professores(
    request,
    page: int = 1,
    page_size: int = 20,
    nome: Optional[str] = None,
    departamento: Optional[str] = None,
    busca: Optional[str] = None,
    search: Optional[str] = None,
):
    return fetch_professores_list(
        page=page,
        page_size=page_size,
        nome=nome,
        departamento=departamento,
        busca=busca,
        search=search,
    )


@router.get(
    "/professores/{identifier}",
    response=ProfessorProfileOut,
    summary="Perfil detalhado do professor por ID ou slug",
)
@router.get(
    "/professores/{identifier}/",
    response=ProfessorProfileOut,
    include_in_schema=False,
)
@router.get(
    "/professors/{identifier}",
    response=ProfessorProfileOut,
    include_in_schema=False,
)
@router.get(
    "/professors/{identifier}/",
    response=ProfessorProfileOut,
    include_in_schema=False,
)
def get_professor_profile(request, identifier: str):
    return fetch_professor_profile(identifier)
