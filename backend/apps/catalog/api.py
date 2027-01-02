from math import ceil
from typing import Optional
from uuid import UUID

from django.core.cache import cache
from django.db import connection
from django.db.models import Case, Count, IntegerField, Q, Value, When
from django.http import HttpResponse
from ninja import Router

from apps.catalog.cache_utils import get_entity_cache_version, make_catalog_cache_key
from apps.catalog.meilisearch_client import buscar_autocomplete_meili
from apps.catalog.schemas import (
    CursoResumoOut,
    DepartamentoOpcaoOut,
    FluxogramaCursoOut,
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
    listar_cursos as fetch_cursos,
    listar_departamentos as fetch_departamentos,
    obter_fluxograma_curso as fetch_fluxograma_curso,
)
from apps.core.pagination import PaginatedResponse

router = Router()
catalog_router = router


@router.get("/health")
def health_check(request, response: HttpResponse, deep: bool = False):
    """Confirma que o módulo de catálogo está no ar (use ?deep=true para checar o banco)."""
    if not deep:
        return {"status": "ok", "module": "catalog"}
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return {"status": "ok", "module": "catalog", "db": "ok"}
    except Exception:
        response.status_code = 503
        return {"status": "error", "module": "catalog", "db": "unavailable"}


def _aplicar_filtro_nivel_materia(qs, nivel: str | None, prefixo: str = ""):
    if not nivel:
        return qs
    n = nivel.strip().lower()
    campo_nivel = f"{prefixo}nivel_de_ensino"
    campo_nome = f"{prefixo}nome"
    if n == "monitoria":
        return qs.filter(
            Q(**{f"{campo_nivel}__icontains": "monitoria"})
            | Q(**{f"{campo_nome}__icontains": "monitoria"})
        )
    if n == "graduacao":
        return qs.filter(
            Q(**{f"{campo_nivel}__icontains": "gradua"})
            | Q(**{f"{campo_nivel}__isnull": True})
            | Q(**{campo_nivel: ""})
        ).exclude(**{f"{campo_nome}__icontains": "monitoria"})
    if n == "stricto-sensu":
        return qs.filter(**{f"{campo_nivel}__icontains": "stricto"})
    if n == "lato-sensu-especializacao":
        return qs.filter(**{f"{campo_nivel}__icontains": "especializa"})
    if n == "lato-sensu-residencia":
        return qs.filter(**{f"{campo_nivel}__icontains": "resid"})
    if n == "formacao-complementar":
        return qs.filter(**{f"{campo_nivel}__icontains": "complementar"})
    return qs


def _aplicar_filtro_carga_horaria(qs, carga_horaria: str | None, prefixo: str = ""):
    if not carga_horaria:
        return qs
    val = carga_horaria.strip()
    campo_ch = f"{prefixo}carga_horaria"
    if val == "120+":
        return qs.filter(**{f"{campo_ch}__gte": 120})
    if val.isdigit():
        return qs.filter(**{campo_ch: int(val)})
    return qs


def _serializar_professor_resumo_dict(p) -> dict:
    return {
        "nome_completo": p.nome_completo,
        "slug": p.slug,
        "url_foto": p.url_foto,
    }


def _serializar_turma_busca(t) -> dict:
    profs_objs = list(t.professores.all())
    if t.professor and all(p.id != t.professor.id for p in profs_objs):
        profs_objs.insert(0, t.professor)
    profs_out = [_serializar_professor_resumo_dict(p) for p in profs_objs]
    prof_principal = (
        _serializar_professor_resumo_dict(t.professor)
        if t.professor
        else (profs_out[0] if profs_out else None)
    )
    return {
        "id": str(t.id),
        "codigo_turma": t.codigo_turma,
        "semestre": t.semestre,
        "horario_bruto": t.horario_bruto,
        "local_sala": t.local_sala,
        "vagas_ofertadas": t.vagas_ofertadas,
        "vagas_ocupadas": t.vagas_ocupadas,
        "materia": {
            "id": str(t.materia.id),
            "codigo_materia": t.materia.codigo_materia,
            "nome": t.materia.nome,
            "creditos": t.materia.creditos,
            "carga_horaria": t.materia.carga_horaria,
            "nivel_de_ensino": t.materia.nivel_de_ensino,
            "departamento": (
                {
                    "codigo": t.materia.departamento.codigo,
                    "nome": t.materia.departamento.nome,
                }
                if t.materia.departamento
                else None
            ),
        },
        "professor": prof_principal,
        "professores": profs_out,
    }


def _construir_qs_disciplinas(
    termo_q: str,
    depto_id: str | None,
    nivel: str | None = None,
    carga_horaria: str | None = None,
):
    from catalog.models import Materia

    qs_mat = Materia.objects.select_related("departamento").annotate(
        total_turmas=Count("turmas", distinct=True)
    )
    if depto_id:
        qs_mat = qs_mat.filter(departamento_id=depto_id)
    qs_mat = _aplicar_filtro_nivel_materia(qs_mat, nivel)
    qs_mat = _aplicar_filtro_carga_horaria(qs_mat, carga_horaria)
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
    return qs_mat


def _construir_qs_turmas(
    termo_q: str,
    depto_id: str | None,
    nivel: str | None = None,
    carga_horaria: str | None = None,
    semestre: str | None = None,
):
    from catalog.models import Turma

    qs_turma = Turma.objects.select_related(
        "materia", "materia__departamento", "professor"
    ).prefetch_related("professores")
    if depto_id:
        qs_turma = qs_turma.filter(materia__departamento_id=depto_id)
    qs_turma = _aplicar_filtro_nivel_materia(qs_turma, nivel, prefixo="materia__")
    qs_turma = _aplicar_filtro_carga_horaria(qs_turma, carga_horaria, prefixo="materia__")
    if semestre:
        qs_turma = qs_turma.filter(semestre=semestre.strip())
    if termo_q:
        qs_turma = qs_turma.filter(
            Q(materia__codigo_materia__icontains=termo_q)
            | Q(materia__nome__icontains=termo_q)
            | Q(codigo_turma__icontains=termo_q)
            | Q(horario_bruto__icontains=termo_q)
            | Q(local_sala__icontains=termo_q)
            | Q(professor__nome_completo__icontains=termo_q)
            | Q(professores__nome_completo__icontains=termo_q)
        ).distinct()
    return qs_turma.order_by("-semestre", "materia__codigo_materia", "codigo_turma")


@router.get(
    "/autocomplete",
    summary="Busca instantânea via Meilisearch com sugestão para autocompletar por Tab",
)
def autocomplete_catalogo(
    request,
    response: HttpResponse,
    termo: str = "",
    tipo: str = "disciplinas",
    departamento: UUID | None = None,
    nivel: str | None = None,
    carga_horaria: str | None = None,
    limit: int = 5,
):
    """
    Busca instantânea (<30ms) no Meilisearch com tolerância a erros de digitação,
    sinônimos da UnB (c1, apc, f1, ed...) e sugestão de autocompletar para Tab.
    Suporta tipo='todos' (disciplinas + turmas + docentes), 'disciplinas', 'turmas' ou 'docentes'.
    """
    from catalog.models import Professor

    termo_limpo = termo.strip()
    limit_seguro = max(1, min(limit, 10))
    dept_str = str(departamento) if departamento else None
    nivel_limpo = nivel.strip() if nivel and nivel.strip() else None
    ch_limpa = carga_horaria.strip() if carga_horaria and carga_horaria.strip() else None
    tem_filtro_pg = bool(nivel_limpo or ch_limpa)

    cache_key = make_catalog_cache_key(
        "autocomplete",
        termo_limpo,
        tipo,
        dept_str or "",
        nivel_limpo or "",
        ch_limpa or "",
        str(limit_seguro),
    )
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    def _map_materia(h: dict) -> dict:
        return {
            "id": h.get("id"),
            "codigo_materia": h.get("codigo_materia", ""),
            "nome": h.get("nome", ""),
            "creditos": h.get("creditos"),
            "carga_horaria": h.get("carga_horaria"),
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

    if not termo_limpo and departamento is None and not tem_filtro_pg:
        return {
            "items": [],
            "disciplinas": [],
            "turmas": [],
            "docentes": [],
            "total_estimado": 0,
            "total_disciplinas": 0,
            "total_turmas": 0,
            "total_docentes": 0,
            "tempo_ms": 0,
            "sugestao_tab": None,
            "fonte": "meilisearch",
        }

    def _buscar_disciplinas_postgres(
        termo_q: str,
        depto_id: str | None,
        limite: int,
        nivel_f: str | None = None,
        ch_f: str | None = None,
        offset: int = 0,
        incluir_ementa: bool = False,
    ) -> tuple[list[dict], int, str | None]:
        qs_mat = _construir_qs_disciplinas(termo_q, depto_id, nivel_f, ch_f)
        total_count = qs_mat.count()
        mats_rows = list(qs_mat[offset : offset + limite])
        items_out = [
            {
                "id": str(m.id),
                "codigo_materia": m.codigo_materia,
                "nome": m.nome,
                "creditos": m.creditos,
                "carga_horaria": m.carga_horaria,
                "total_turmas": m.total_turmas,
                "nivel_de_ensino": m.nivel_de_ensino,
                "departamento": (
                    {"codigo": m.departamento.codigo, "nome": m.departamento.nome}
                    if m.departamento
                    else None
                ),
                **({"ementa": (m.ementa or "").strip()[:240] or None} if incluir_ementa else {}),
                "destaque": None,
            }
            for m in mats_rows
        ]
        sug_tab = None
        if termo_q and mats_rows and offset == 0:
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

    def _buscar_turmas_postgres(
        termo_q: str,
        depto_id: str | None,
        limite: int,
        nivel_f: str | None = None,
        ch_f: str | None = None,
        semestre_f: str | None = None,
        offset: int = 0,
    ) -> tuple[list[dict], int, str | None]:
        qs_turma = _construir_qs_turmas(termo_q, depto_id, nivel_f, ch_f, semestre_f)
        total_count = qs_turma.count()
        turmas_rows = list(qs_turma[offset : offset + limite])
        items_out = [_serializar_turma_busca(t) for t in turmas_rows]
        sug_tab = None
        if termo_q and turmas_rows and offset == 0:
            top_m = turmas_rows[0].materia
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
        termo_q: str, depto_id: str | None, limite: int, offset: int = 0
    ) -> tuple[list[dict], int, str | None]:
        qs_prof = Professor.objects.select_related("departamento").annotate(
            total_turmas=Count("turmas", distinct=True)
        )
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
        profs_rows = list(qs_prof[offset : offset + limite])
        items_out = [
            {
                "id": str(p.id),
                "nome_completo": p.nome_completo,
                "slug": p.slug,
                "email_institucional": p.email_institucional,
                "url_foto": p.url_foto,
                "titulo_academico": p.titulo_academico,
                "total_turmas": p.total_turmas,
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
        if termo_q and profs_rows and offset == 0:
            top_p = profs_rows[0]
            if (
                top_p.nome_completo.lower().startswith(termo_q.lower())
                and len(top_p.nome_completo) > len(termo_q)
            ):
                sug_tab = termo_q + top_p.nome_completo[len(termo_q):]
        return items_out, total_count, sug_tab

    if tipo == "turmas":
        turmas_items, total_turmas, sug_turma = _buscar_turmas_postgres(
            termo_limpo, dept_str, limit_seguro, nivel_limpo, ch_limpa
        )
        return {
            "items": turmas_items,
            "total_estimado": total_turmas,
            "tempo_ms": 0,
            "sugestao_tab": sug_turma,
            "fonte": "postgres",
        }

    if tipo == "todos":
        res_mat = (
            None
            if tem_filtro_pg
            else buscar_autocomplete_meili(
                termo=termo_limpo, tipo="disciplinas", departamento_id=dept_str, limit=3
            )
        )
        res_prof = buscar_autocomplete_meili(
            termo=termo_limpo, tipo="docentes", departamento_id=dept_str, limit=2
        )

        disciplinas = [_map_materia(h) for h in (res_mat["hits"] if res_mat else [])]
        docentes = [_map_professor(h) for h in (res_prof["hits"] if res_prof else [])]
        sugestao = (res_mat or {}).get("sugestao_tab") or (res_prof or {}).get("sugestao_tab")
        total_disc = res_mat["total_estimado"] if res_mat else 0
        total_doc = res_prof["total_estimado"] if res_prof else 0

        if res_mat is None:
            disciplinas, total_disc, sug_mat = _buscar_disciplinas_postgres(
                termo_limpo, dept_str, 3, nivel_limpo, ch_limpa
            )
            sugestao = sugestao or sug_mat

        turmas_todos, total_turmas, sug_turma = _buscar_turmas_postgres(
            termo_limpo, dept_str, 4, nivel_limpo, ch_limpa
        )
        sugestao = sugestao or sug_turma

        if res_prof is None:
            docentes, total_doc, sug_prof = _buscar_docentes_postgres(
                termo_limpo, dept_str, 2
            )
            sugestao = sugestao or sug_prof

        # Detecta intenção principal da busca unificada
        termo_norm_q = termo_limpo.lower()
        mat_match_forte = any(
            d.get("codigo_materia", "").lower().startswith(termo_norm_q)
            or d.get("nome", "").lower().startswith(termo_norm_q)
            for d in disciplinas
            if termo_norm_q
        )
        prof_match_forte = any(
            termo_norm_q in p.get("nome_completo", "").lower()
            for p in docentes
            if termo_norm_q
        )

        if total_doc > 0 and (total_disc == 0 or (prof_match_forte and not mat_match_forte)):
            intencao = "docente"
        elif total_disc > 0:
            intencao = "disciplina"
        elif total_turmas > 0:
            intencao = "turma"
        else:
            intencao = "geral"

        # Enriquecimento cruzado conforme a intenção detectada
        if intencao == "docente" and docentes:
            prof_ids = [p["id"] for p in docentes[:4] if p.get("id")]
            qs_turmas_prof = _construir_qs_turmas(
                "", dept_str, nivel_limpo, ch_limpa
            ).filter(
                Q(professor_id__in=prof_ids) | Q(professores__id__in=prof_ids)
            ).distinct()
            turmas_prof_total = qs_turmas_prof.count()
            existentes_t = {t["id"] for t in turmas_todos}
            for t_obj in qs_turmas_prof[:4]:
                t_ser = _serializar_turma_busca(t_obj)
                if t_ser["id"] not in existentes_t:
                    existentes_t.add(t_ser["id"])
                    turmas_todos.append(t_ser)
            total_turmas = max(total_turmas, turmas_prof_total, len(turmas_todos))

            if len(disciplinas) < 3:
                qs_mats_prof = _construir_qs_disciplinas(
                    "", dept_str, nivel_limpo, ch_limpa
                ).filter(
                    Q(turmas__professor_id__in=prof_ids)
                    | Q(turmas__professores__id__in=prof_ids)
                ).distinct()
                mats_prof_total = qs_mats_prof.count()
                existentes_m = {d.get("id") for d in disciplinas}
                for m_obj in qs_mats_prof[:3]:
                    mid = str(m_obj.id)
                    if mid not in existentes_m:
                        existentes_m.add(mid)
                        disciplinas.append(
                            {
                                "id": mid,
                                "codigo_materia": m_obj.codigo_materia,
                                "nome": m_obj.nome,
                                "creditos": m_obj.creditos,
                                "carga_horaria": m_obj.carga_horaria,
                                "total_turmas": m_obj.total_turmas,
                                "nivel_de_ensino": m_obj.nivel_de_ensino,
                                "departamento": (
                                    {
                                        "codigo": m_obj.departamento.codigo,
                                        "nome": m_obj.departamento.nome,
                                    }
                                    if m_obj.departamento
                                    else None
                                ),
                                "destaque": None,
                            }
                        )
                        if len(disciplinas) >= 3:
                            break
                total_disc = max(total_disc, mats_prof_total, len(disciplinas))

        elif intencao == "disciplina" and disciplinas:
            materia_ids = [d["id"] for d in disciplinas[:4] if d.get("id")]
            if materia_ids and len(turmas_todos) < 3:
                qs_turmas_mat = _construir_qs_turmas(
                    "", dept_str, nivel_limpo, ch_limpa
                ).filter(materia_id__in=materia_ids)
                turmas_mat_total = qs_turmas_mat.count()
                existentes_t = {t["id"] for t in turmas_todos}
                for t_obj in qs_turmas_mat[:4]:
                    t_ser = _serializar_turma_busca(t_obj)
                    if t_ser["id"] not in existentes_t:
                        existentes_t.add(t_ser["id"])
                        turmas_todos.append(t_ser)
                total_turmas = max(total_turmas, turmas_mat_total, len(turmas_todos))

            if len(docentes) < 2 and materia_ids:
                existentes_p = {p["id"] for p in docentes}
                profs_relacionados = (
                    Professor.objects.select_related("departamento")
                    .annotate(total_turmas=Count("turmas", distinct=True))
                    .filter(
                        Q(turmas__materia_id__in=materia_ids)
                        | Q(turmas_docentes__materia_id__in=materia_ids)
                    )
                    .distinct()[:4]
                )
                for p in profs_relacionados:
                    pid = str(p.id)
                    if pid in existentes_p:
                        continue
                    existentes_p.add(pid)
                    docentes.append(
                        {
                            "id": pid,
                            "nome_completo": p.nome_completo,
                            "slug": p.slug,
                            "email_institucional": p.email_institucional,
                            "url_foto": p.url_foto,
                            "titulo_academico": p.titulo_academico,
                            "total_turmas": p.total_turmas,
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

        elif intencao == "turma" and turmas_todos:
            materia_ids = [t["materia"]["id"] for t in turmas_todos if t.get("materia", {}).get("id")]
            if not disciplinas and materia_ids:
                qs_mats_t = _construir_qs_disciplinas(
                    "", dept_str, nivel_limpo, ch_limpa
                ).filter(id__in=materia_ids)
                for m_obj in qs_mats_t[:3]:
                    disciplinas.append(
                        {
                            "id": str(m_obj.id),
                            "codigo_materia": m_obj.codigo_materia,
                            "nome": m_obj.nome,
                            "creditos": m_obj.creditos,
                            "carga_horaria": m_obj.carga_horaria,
                            "total_turmas": m_obj.total_turmas,
                            "nivel_de_ensino": m_obj.nivel_de_ensino,
                            "departamento": (
                                {
                                    "codigo": m_obj.departamento.codigo,
                                    "nome": m_obj.departamento.nome,
                                }
                                if m_obj.departamento
                                else None
                            ),
                            "destaque": None,
                        }
                    )
                total_disc = max(total_disc, len(disciplinas))

        total_doc = max(total_doc, len(docentes))
        max_turmas_out = 4 if intencao == "docente" else 3
        payload = {
            "items": [],
            "disciplinas": disciplinas[:3],
            "turmas": turmas_todos[:max_turmas_out],
            "docentes": docentes[:2],
            "total_estimado": total_disc + total_turmas + total_doc,
            "total_disciplinas": total_disc,
            "total_turmas": total_turmas,
            "total_docentes": total_doc,
            "intencao": intencao,
            "tempo_ms": (res_mat or {}).get("tempo_ms", 0),
            "sugestao_tab": sugestao,
            "fonte": "meilisearch" if (res_mat or res_prof) else "postgres",
        }
        cache.set(cache_key, payload, timeout=600)
        return payload

    resultado_meili = (
        None
        if (tipo != "docentes" and tem_filtro_pg)
        else buscar_autocomplete_meili(
            termo=termo_limpo,
            tipo=tipo,
            departamento_id=dept_str,
            limit=limit_seguro,
        )
    )

    if resultado_meili is not None:
        items = (
            [_map_professor(h) for h in resultado_meili["hits"]]
            if tipo == "docentes"
            else [_map_materia(h) for h in resultado_meili["hits"]]
        )
        payload = {
            "items": items,
            "total_estimado": resultado_meili["total_estimado"],
            "tempo_ms": resultado_meili["tempo_ms"],
            "sugestao_tab": resultado_meili["sugestao_tab"],
            "fonte": "meilisearch",
        }
        cache.set(cache_key, payload, timeout=600)
        return payload

    # Fallback para PostgreSQL se o Meilisearch não responder
    if tipo == "docentes":
        items, total_est, sugestao = _buscar_docentes_postgres(
            termo_limpo, dept_str, limit_seguro
        )
        payload = {
            "items": items,
            "total_estimado": total_est,
            "tempo_ms": 0,
            "sugestao_tab": sugestao,
            "fonte": "postgres",
        }
        cache.set(cache_key, payload, timeout=600)
        return payload

    items, total_est, sugestao = _buscar_disciplinas_postgres(
        termo_limpo, dept_str, limit_seguro, nivel_limpo, ch_limpa
    )
    payload = {
        "items": items,
        "total_estimado": total_est,
        "tempo_ms": 0,
        "sugestao_tab": sugestao,
        "fonte": "postgres",
    }
    cache.set(cache_key, payload, timeout=600)
    return payload


@router.get(
    "/busca-geral",
    summary="Busca geral completa (disciplinas, turmas, docentes e panorama do termo)",
)
def busca_geral_catalogo(
    request,
    response: HttpResponse,
    termo: str = "",
    tipo: str = "todos",
    departamento: UUID | None = None,
    nivel: str | None = None,
    carga_horaria: str | None = None,
    page: int = 1,
    page_size: int = 12,
):
    from catalog.models import Professor

    termo_limpo = termo.strip()
    busca_cache_key = make_catalog_cache_key(
        "busca_geral",
        termo_limpo,
        tipo,
        str(departamento) if departamento else "",
        nivel or "",
        carga_horaria or "",
        str(page),
        str(page_size),
    )
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    cached_busca = cache.get(busca_cache_key)
    if cached_busca is not None:
        return cached_busca
    tipo_limpo = tipo.strip().lower()
    if tipo_limpo not in ("todos", "disciplinas", "turmas", "docentes"):
        tipo_limpo = "todos"
    dept_str = str(departamento) if departamento else None
    nivel_limpo = nivel.strip() if nivel and nivel.strip() else None
    ch_limpa = carga_horaria.strip() if carga_horaria and carga_horaria.strip() else None
    page_segura = max(1, page)
    page_size_seguro = max(1, min(page_size, 30))
    offset = (page_segura - 1) * page_size_seguro

    qs_mat_base = _construir_qs_disciplinas(termo_limpo, dept_str, nivel_limpo, ch_limpa)
    qs_turma_base = _construir_qs_turmas(termo_limpo, dept_str, nivel_limpo, ch_limpa)

    qs_prof_base = Professor.objects.select_related("departamento").annotate(
        total_turmas=Count("turmas", distinct=True)
    )
    if dept_str:
        qs_prof_base = qs_prof_base.filter(departamento_id=dept_str)
    if termo_limpo:
        qs_prof_base = (
            qs_prof_base.filter(nome_completo__icontains=termo_limpo)
            .annotate(
                prioridade_match=Case(
                    When(nome_completo__istartswith=termo_limpo, then=Value(0)),
                    default=Value(1),
                    output_field=IntegerField(),
                )
            )
            .order_by("prioridade_match", "nome_completo")
        )
    else:
        qs_prof_base = qs_prof_base.order_by("nome_completo")

    total_disciplinas = qs_mat_base.count()
    total_turmas = qs_turma_base.count()
    total_docentes = qs_prof_base.count()

    if tipo_limpo == "todos":
        mats_rows = list(qs_mat_base[:6])
        turmas_rows = list(qs_turma_base[:6])
        profs_rows = list(qs_prof_base[:4])
        total_meta = total_disciplinas + total_turmas + total_docentes
    elif tipo_limpo == "disciplinas":
        mats_rows = list(qs_mat_base[offset : offset + page_size_seguro])
        turmas_rows = []
        profs_rows = []
        total_meta = total_disciplinas
    elif tipo_limpo == "turmas":
        mats_rows = []
        turmas_rows = list(qs_turma_base[offset : offset + page_size_seguro])
        profs_rows = []
        total_meta = total_turmas
    else:
        mats_rows = []
        turmas_rows = []
        profs_rows = list(qs_prof_base[offset : offset + page_size_seguro])
        total_meta = total_docentes

    def _serializar_materia_geral(m) -> dict:
        return {
            "id": str(m.id),
            "codigo_materia": m.codigo_materia,
            "nome": m.nome,
            "creditos": m.creditos,
            "carga_horaria": m.carga_horaria,
            "total_turmas": m.total_turmas,
            "nivel_de_ensino": m.nivel_de_ensino,
            "ementa": (m.ementa or "").strip()[:300] or None,
            "departamento": (
                {"codigo": m.departamento.codigo, "nome": m.departamento.nome}
                if m.departamento
                else None
            ),
            "destaque": None,
        }

    def _serializar_prof_geral(p) -> dict:
        return {
            "id": str(p.id),
            "nome_completo": p.nome_completo,
            "slug": p.slug,
            "email_institucional": p.email_institucional,
            "url_foto": p.url_foto,
            "titulo_academico": p.titulo_academico,
            "total_turmas": p.total_turmas,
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

    # Detecta intenção e enriquece entidades relacionadas na aba geral ("todos")
    termo_norm_g = termo_limpo.lower()
    mat_match_forte_g = any(
        m.codigo_materia.lower().startswith(termo_norm_g)
        or m.nome.lower().startswith(termo_norm_g)
        for m in mats_rows
        if termo_norm_g
    )
    prof_match_forte_g = any(
        termo_norm_g in p.nome_completo.lower()
        for p in profs_rows
        if termo_norm_g
    )

    if total_docentes > 0 and (total_disciplinas == 0 or (prof_match_forte_g and not mat_match_forte_g)):
        intencao_geral = "docente"
    elif total_disciplinas > 0:
        intencao_geral = "disciplina"
    elif total_turmas > 0:
        intencao_geral = "turma"
    else:
        intencao_geral = "geral"

    if tipo_limpo == "todos":
        if intencao_geral == "docente" and profs_rows:
            prof_ids = [p.id for p in profs_rows[:4]]
            qs_turmas_prof_g = _construir_qs_turmas(
                "", dept_str, nivel_limpo, ch_limpa
            ).filter(
                Q(professor_id__in=prof_ids) | Q(professores__id__in=prof_ids)
            ).distinct()
            total_turmas_prof_g = qs_turmas_prof_g.count()
            ids_t_existentes = {t.id for t in turmas_rows}
            for t_obj in qs_turmas_prof_g[:8]:
                if t_obj.id not in ids_t_existentes:
                    ids_t_existentes.add(t_obj.id)
                    turmas_rows.append(t_obj)
            turmas_rows = turmas_rows[:8]
            total_turmas = max(total_turmas, total_turmas_prof_g, len(turmas_rows))

            if len(mats_rows) < 6:
                qs_mats_prof_g = _construir_qs_disciplinas(
                    "", dept_str, nivel_limpo, ch_limpa
                ).filter(
                    Q(turmas__professor_id__in=prof_ids)
                    | Q(turmas__professores__id__in=prof_ids)
                ).distinct()
                total_mats_prof_g = qs_mats_prof_g.count()
                ids_m_existentes = {m.id for m in mats_rows}
                for m_obj in qs_mats_prof_g[:6]:
                    if m_obj.id not in ids_m_existentes:
                        ids_m_existentes.add(m_obj.id)
                        mats_rows.append(m_obj)
                        if len(mats_rows) >= 6:
                            break
                total_disciplinas = max(total_disciplinas, total_mats_prof_g, len(mats_rows))

        elif intencao_geral == "disciplina" and mats_rows:
            materia_ids = [m.id for m in mats_rows[:4]]
            if len(turmas_rows) < 6:
                qs_turmas_mat_g = _construir_qs_turmas(
                    "", dept_str, nivel_limpo, ch_limpa
                ).filter(materia_id__in=materia_ids)
                total_turmas_mat_g = qs_turmas_mat_g.count()
                ids_t_existentes = {t.id for t in turmas_rows}
                for t_obj in qs_turmas_mat_g[:6]:
                    if t_obj.id not in ids_t_existentes:
                        ids_t_existentes.add(t_obj.id)
                        turmas_rows.append(t_obj)
                turmas_rows = turmas_rows[:6]
                total_turmas = max(total_turmas, total_turmas_mat_g, len(turmas_rows))

            if len(profs_rows) < 4:
                ids_p_existentes = {p.id for p in profs_rows}
                profs_rel = (
                    Professor.objects.select_related("departamento")
                    .annotate(total_turmas=Count("turmas", distinct=True))
                    .filter(
                        Q(turmas__materia_id__in=materia_ids)
                        | Q(turmas_docentes__materia_id__in=materia_ids)
                    )
                    .distinct()[:4]
                )
                for p_obj in profs_rel:
                    if p_obj.id not in ids_p_existentes:
                        ids_p_existentes.add(p_obj.id)
                        profs_rows.append(p_obj)
                        if len(profs_rows) >= 4:
                            break
                total_docentes = max(total_docentes, len(profs_rows))

        elif intencao_geral == "turma" and turmas_rows:
            materia_ids = list({t.materia_id for t in turmas_rows if t.materia_id})
            if not mats_rows and materia_ids:
                mats_rows = list(
                    _construir_qs_disciplinas("", dept_str, nivel_limpo, ch_limpa).filter(
                        id__in=materia_ids
                    )[:6]
                )
                total_disciplinas = max(total_disciplinas, len(mats_rows))
            if not profs_rows and materia_ids:
                profs_rows = list(
                    Professor.objects.select_related("departamento")
                    .annotate(total_turmas=Count("turmas", distinct=True))
                    .filter(
                        Q(turmas__materia_id__in=materia_ids)
                        | Q(turmas_docentes__materia_id__in=materia_ids)
                    )
                    .distinct()[:4]
                )
                total_docentes = max(total_docentes, len(profs_rows))

    departamentos_agg = list(
        qs_mat_base.filter(departamento__isnull=False)
        .values("departamento_id", "departamento__codigo", "departamento__nome")
        .annotate(quantidade=Count("id"))
        .order_by("-quantidade")[:5]
    )
    departamentos_relacionados = [
        {
            "id": str(row["departamento_id"]),
            "codigo": row["departamento__codigo"],
            "nome": row["departamento__nome"],
            "quantidade": row["quantidade"],
        }
        for row in departamentos_agg
    ]
    if not departamentos_relacionados and profs_rows:
        contagem_depto: dict[str, dict] = {}
        for p_obj in profs_rows:
            if p_obj.departamento_id and p_obj.departamento:
                did = str(p_obj.departamento_id)
                if did not in contagem_depto:
                    contagem_depto[did] = {
                        "id": did,
                        "codigo": p_obj.departamento.codigo,
                        "nome": p_obj.departamento.nome,
                        "quantidade": 0,
                    }
                contagem_depto[did]["quantidade"] += 1
        departamentos_relacionados = sorted(
            contagem_depto.values(), key=lambda x: -x["quantidade"]
        )[:5]

    niveis_encontrados = list(
        qs_mat_base.exclude(nivel_de_ensino__isnull=True)
        .exclude(nivel_de_ensino="")
        .values_list("nivel_de_ensino", flat=True)
        .distinct()[:8]
    )
    cargas_horarias = sorted(
        ch
        for ch in qs_mat_base.values_list("carga_horaria", flat=True).distinct()
        if isinstance(ch, int) and ch > 0
    )[:8]
    semestres_encontrados = sorted(
        (
            s
            for s in qs_turma_base.values_list("semestre", flat=True).distinct()
            if s
        ),
        reverse=True,
    )[:6]

    destaque_obj = mats_rows[0] if (tipo_limpo == "todos" and mats_rows) else qs_mat_base.first()
    destaque_materia = _serializar_materia_geral(destaque_obj) if destaque_obj else None
    destaque_professor = _serializar_prof_geral(profs_rows[0]) if profs_rows else None

    total_pages = max(1, ceil(total_meta / page_size_seguro)) if tipo_limpo != "todos" else 1

    payload = {
        "termo": termo_limpo,
        "tipo": tipo_limpo,
        "intencao": intencao_geral,
        "disciplinas": [_serializar_materia_geral(m) for m in mats_rows],
        "turmas": [_serializar_turma_busca(t) for t in turmas_rows],
        "docentes": [_serializar_prof_geral(p) for p in profs_rows],
        "resumo": {
            "total_geral": total_disciplinas + total_turmas + total_docentes,
            "total_disciplinas": total_disciplinas,
            "total_turmas": total_turmas,
            "total_docentes": total_docentes,
            "intencao": intencao_geral,
            "departamentos_relacionados": departamentos_relacionados,
            "niveis_encontrados": niveis_encontrados,
            "cargas_horarias": cargas_horarias,
            "semestres_encontrados": semestres_encontrados,
            "destaque_materia": destaque_materia,
            "destaque_professor": destaque_professor,
        },
        "meta": {
            "page": page_segura if tipo_limpo != "todos" else 1,
            "page_size": page_size_seguro,
            "total_items": total_meta,
            "total_pages": total_pages,
        },
    }
    cache.set(busca_cache_key, payload, timeout=600)
    return payload


@router.get(
    "/departamentos",
    response=list[DepartamentoOpcaoOut],
    summary="Listar departamentos que têm matérias",
)
def listar_departamentos(request, response: HttpResponse):
    """Lista os departamentos com matérias, em ordem alfabética, para filtros."""
    cache_key = make_catalog_cache_key("departamentos")
    cached = cache.get(cache_key)
    response["Cache-Control"] = "public, max-age=3600, stale-while-revalidate=600"
    if cached is not None:
        return cached
    data = [
        d.model_dump() if hasattr(d, "model_dump") else d
        for d in fetch_departamentos()
    ]
    cache.set(cache_key, data, timeout=21600)
    return data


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
def get_materia(request, response: HttpResponse, codigo: str, nivel: str | None = None):
    """Retorna todos os dados da matéria, incluindo pré-requisitos com nome e turmas."""
    cache_key = make_catalog_cache_key(
        "materia",
        f"mv{get_entity_cache_version('materia', codigo)}",
        codigo,
        nivel or "",
    )
    cached = cache.get(cache_key)
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    if cached is not None:
        return cached
    result = fetch_materia_detalhe(codigo, nivel)
    payload = result.model_dump() if hasattr(result, "model_dump") else result
    cache.set(cache_key, payload, timeout=1800)
    return payload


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
    response: HttpResponse,
    page: int = 1,
    page_size: int = 20,
    nome: Optional[str] = None,
    departamento: Optional[str] = None,
    busca: Optional[str] = None,
    search: Optional[str] = None,
):
    cache_key = make_catalog_cache_key(
        "professores",
        str(page),
        str(page_size),
        nome or "",
        departamento or "",
        busca or "",
        search or "",
    )
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    result = fetch_professores_list(
        page=page,
        page_size=page_size,
        nome=nome,
        departamento=departamento,
        busca=busca,
        search=search,
    )
    payload = result.model_dump() if hasattr(result, "model_dump") else result
    cache.set(cache_key, payload, timeout=600)
    return payload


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
def get_professor_profile(request, response: HttpResponse, identifier: str):
    prof_ver = get_entity_cache_version("professor", identifier)
    cache_key = make_catalog_cache_key("professor_profile", f"pv{prof_ver}", identifier)
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    result = fetch_professor_profile(identifier)
    payload = result.model_dump() if hasattr(result, "model_dump") else result
    cache.set(cache_key, payload, timeout=1800)
    return payload


@router.get(
    "/cursos",
    response=list[CursoResumoOut],
    summary="Lista cursos de graduação com matriz curricular ativa",
)
@router.get("/cursos/", response=list[CursoResumoOut], include_in_schema=False)
def list_cursos(
    request,
    response: HttpResponse,
    q: Optional[str] = None,
    campus: Optional[str] = None,
    grau: Optional[str] = None,
    turno: Optional[str] = None,
):
    cache_key = make_catalog_cache_key(
        "cursos",
        q or "",
        campus or "",
        grau or "",
        turno or "",
    )
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    cursos = fetch_cursos(q=q, campus=campus, grau=grau, turno=turno)
    payload = [c.model_dump() for c in cursos]
    cache.set(cache_key, payload, timeout=600)
    return payload


@router.get(
    "/cursos/fluxograma",
    response=FluxogramaCursoOut,
    summary="Retorna o fluxograma curricular de um curso por código, ID ou nome",
)
@router.get(
    "/cursos/fluxograma/",
    response=FluxogramaCursoOut,
    include_in_schema=False,
)
def get_fluxograma_curso_query(
    request,
    response: HttpResponse,
    codigo: Optional[str] = None,
    id: Optional[UUID] = None,
    nome: Optional[str] = None,
):
    cache_key = make_catalog_cache_key(
        "fluxograma",
        str(id or ""),
        codigo or "",
        nome or "",
    )
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    fluxograma = fetch_fluxograma_curso(curso_id=id, codigo=codigo, nome=nome)
    payload = fluxograma.model_dump()
    cache.set(cache_key, payload, timeout=600)
    return payload


@router.get(
    "/cursos/{curso_id}/fluxograma",
    response=FluxogramaCursoOut,
    summary="Retorna o fluxograma curricular de um curso pelo UUID",
)
@router.get(
    "/cursos/{curso_id}/fluxograma/",
    response=FluxogramaCursoOut,
    include_in_schema=False,
)
def get_fluxograma_curso_by_id(request, response: HttpResponse, curso_id: UUID):
    cache_key = make_catalog_cache_key("fluxograma_id", str(curso_id))
    response["Cache-Control"] = "public, max-age=300, stale-while-revalidate=120"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    fluxograma = fetch_fluxograma_curso(curso_id=curso_id)
    payload = fluxograma.model_dump()
    cache.set(cache_key, payload, timeout=600)
    return payload
