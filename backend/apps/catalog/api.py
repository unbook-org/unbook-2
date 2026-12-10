from typing import Optional
from uuid import UUID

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
    from catalog.models import Professor

    termo_limpo = termo.strip()
    limit_seguro = max(1, min(limit, 10))
    dept_str = str(departamento) if departamento else None

    def _map_materia(h: dict) -> dict:
        return {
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

    if tipo == "todos":
        res_mat = buscar_autocomplete_meili(
            termo=termo_limpo, tipo="disciplinas", departamento_id=dept_str, limit=3
        )
        res_prof = buscar_autocomplete_meili(
            termo=termo_limpo, tipo="docentes", departamento_id=dept_str, limit=2
        )

        disciplinas = [_map_materia(h) for h in (res_mat["hits"] if res_mat else [])]
        docentes = [_map_professor(h) for h in (res_prof["hits"] if res_prof else [])]

        # Se a busca encontrou matérias mas poucos docentes pelo nome, busca docentes que dão essas matérias
        if disciplinas and len(docentes) < 2:
            codigos = [d["codigo_materia"] for d in disciplinas if d.get("codigo_materia")]
            existentes = {p["id"] for p in docentes}
            profs_relacionados = (
                Professor.objects.select_related("departamento")
                .filter(turmas__materia__codigo_materia__in=codigos)
                .distinct()[: 4]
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

        total_disc = res_mat["total_estimado"] if res_mat else len(disciplinas)
        total_doc = max(res_prof["total_estimado"] if res_prof else 0, len(docentes))
        sugestao = (res_mat or {}).get("sugestao_tab") or (res_prof or {}).get("sugestao_tab")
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
        pag = fetch_professores_list(
            page=1, page_size=limit_seguro, busca=termo_limpo or None, departamento=dept_str
        )
        return {
            "items": pag["items"],
            "total_estimado": pag["meta"]["total_items"],
            "tempo_ms": 0,
            "sugestao_tab": None,
            "fonte": "postgres",
        }

    pag = fetch_materias_busca(
        termo=termo_limpo or None, departamento=departamento, page=1, page_size=limit_seguro
    )
    return {
        "items": pag["items"],
        "total_estimado": pag["meta"]["total_items"],
        "tempo_ms": 0,
        "sugestao_tab": None,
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
    return fetch_materia_detalhe(codigo)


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
