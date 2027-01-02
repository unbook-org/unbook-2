from collections.abc import Iterable
import logging
import math
import re
from typing import Any, Dict, Optional
import unicodedata
from uuid import UUID
import uuid

from catalog.models import CursoGraduacao, Departamento, Materia, MatrizCurricular, Professor, Turma
from django.db.models import Avg, Case, Count, IntegerField, Q, QuerySet, Value, When
from django.db.models.functions import Lower
from review.models import Avaliacao, ResumoIADocente

from apps.catalog.schemas import (
    CampusOut,
    CursoResumoOut,
    DepartamentoOpcaoOut,
    DepartamentoOut,
    DepartamentoResumoOut,
    DepartamentoSimpleOut,
    FluxogramaCursoOut,
    FluxogramaMateriaOut,
    FluxogramaSemestreOut,
    MateriaBuscaOut,
    MateriaDetalheOut,
    MateriaSimpleOut,
    PanoramaAvaliacoesOut,
    ProfessorListItemOut,
    ProfessorProfileOut,
    ProfessorResumoOut,
    RequisitoOut,
    ResumoDidaticaOut,
    ResumoIADocenteOut,
    TurmaOut,
)
from apps.core.db import SemAcento
from apps.core.exceptions import NotFoundException, UnBookException
from apps.core.pagination import PageMeta, paginar_consulta

TAMANHO_MINIMO_BUSCA = 3

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Serviços de Matérias e Departamentos
# ---------------------------------------------------------------------------


def _coletar_codigos(arvore: Any) -> list[str]:
    """Percorre a árvore de requisitos (E/OU) e devolve os códigos das folhas."""
    if isinstance(arvore, list):
        return [codigo for item in arvore for codigo in _coletar_codigos(item)]
    if not isinstance(arvore, dict):
        return []
    if arvore.get("codigo"):
        return [arvore["codigo"]]
    return _coletar_codigos(arvore.get("condicao"))


def extrair_codigos_requisito(arvore: Any) -> list[str]:
    """Lista os códigos da árvore de requisitos sem repetição, na ordem em que aparecem."""
    return list(dict.fromkeys(_coletar_codigos(arvore)))


def _buscar_nomes_por_codigo(
    codigos: Iterable[str], nivel_preferido: str | None = None
) -> dict[str, str]:
    """Busca no banco, em uma única consulta, o nome de cada código de matéria."""
    codigos_unicos = set(codigos)
    if not codigos_unicos:
        return {}

    alvo_slug = _normalizar_nivel_slug(nivel_preferido) if nivel_preferido else ""
    candidatos: dict[str, list[tuple[str, str | None]]] = {}
    for codigo, nome, nivel in Materia.objects.filter(
        codigo_materia__in=codigos_unicos
    ).values_list("codigo_materia", "nome", "nivel_de_ensino"):
        candidatos.setdefault(codigo, []).append((nome, nivel))

    resultado: dict[str, str] = {}
    for codigo, opcoes in candidatos.items():
        escolhido = None
        if alvo_slug:
            for nome, nivel in opcoes:
                if _normalizar_nivel_slug(nivel) == alvo_slug:
                    escolhido = nome
                    break
        if escolhido is None:
            for nome, nivel in opcoes:
                if _normalizar_nivel_slug(nivel) == "graduacao":
                    escolhido = nome
                    break
        resultado[codigo] = escolhido if escolhido is not None else opcoes[0][0]
    return resultado


def _avisar_requisitos_nao_cadastrados(
    materia: Materia, codigos: list[str], nomes_por_codigo: dict[str, str]
) -> None:
    """Registra aviso quando a matéria aponta para requisitos que não existem no banco."""
    nao_cadastrados = sorted(set(codigos) - nomes_por_codigo.keys())
    if nao_cadastrados:
        logger.warning(
            "Matéria %s referencia requisitos não cadastrados: %s",
            materia.codigo_materia,
            ", ".join(nao_cadastrados),
        )


def _montar_requisitos(
    codigos: list[str], nomes_por_codigo: dict[str, str]
) -> list[RequisitoOut]:
    """Converte códigos em itens de resposta com código e nome (None se não cadastrado)."""
    return [
        RequisitoOut(codigo=codigo, nome=nomes_por_codigo.get(codigo))
        for codigo in codigos
    ]


def _serializar_departamento(materia: Materia) -> DepartamentoResumoOut | None:
    """Monta o resumo do departamento da matéria, ou None quando ela não tem departamento."""
    if materia.departamento_id is None:
        return None
    return DepartamentoResumoOut(
        codigo=materia.departamento.codigo,
        nome=materia.departamento.nome,
    )


def _serializar_professor_resumo(prof: Professor) -> ProfessorResumoOut:
    return ProfessorResumoOut(
        nome_completo=prof.nome_completo,
        slug=prof.slug,
        url_foto=prof.url_foto,
    )


def _serializar_turma(turma: Turma) -> TurmaOut:
    """Monta os dados de uma turma para resposta da API."""
    professores_objs = list(turma.professores.all())
    if turma.professor and all(p.id != turma.professor.id for p in professores_objs):
        professores_objs.insert(0, turma.professor)

    professores_out = [_serializar_professor_resumo(p) for p in professores_objs]
    professor = (
        _serializar_professor_resumo(turma.professor)
        if turma.professor
        else (professores_out[0] if professores_out else None)
    )
    return TurmaOut(
        id=turma.id,
        codigo_turma=turma.codigo_turma,
        semestre=turma.semestre,
        horario_bruto=turma.horario_bruto,
        local_sala=turma.local_sala,
        vagas_ofertadas=turma.vagas_ofertadas,
        vagas_ocupadas=turma.vagas_ocupadas,
        professor=professor,
        professores=professores_out,
    )


def _normalizar_nivel_slug(nivel: str | None) -> str:
    """Converte o nível (ex.: 'LATO SENSU - ESPECIALIZAÇÃO') para slug comparável."""
    if not nivel:
        return ""
    sem_acento = "".join(
        ch for ch in unicodedata.normalize("NFD", nivel) if unicodedata.category(ch) != "Mn"
    )
    return re.sub(r"[^a-z0-9]+", "-", sem_acento.lower()).strip("-")


def _buscar_materia_por_codigo(codigo: str, nivel: str | None = None) -> Materia:
    codigo_normalizado = codigo.strip().upper()
    candidatas = list(
        Materia.objects.select_related("departamento").filter(codigo_materia=codigo_normalizado)
    )
    if not candidatas:
        raise NotFoundException(f"Matéria {codigo_normalizado} não encontrada.")

    if nivel and nivel.strip():
        alvo = _normalizar_nivel_slug(nivel)
        for materia in candidatas:
            if _normalizar_nivel_slug(materia.nivel_de_ensino) == alvo:
                return materia
        if alvo == "graduacao":
            for materia in candidatas:
                if not _normalizar_nivel_slug(materia.nivel_de_ensino):
                    return materia
        if len(candidatas) == 1:
            return candidatas[0]
        raise NotFoundException(f"Matéria {codigo_normalizado} ({nivel}) não encontrada.")

    for materia in candidatas:
        if _normalizar_nivel_slug(materia.nivel_de_ensino) == "graduacao":
            return materia
    for materia in candidatas:
        if not _normalizar_nivel_slug(materia.nivel_de_ensino):
            return materia
    return candidatas[0]


def get_materia_por_codigo(codigo: str, nivel: str | None = None) -> MateriaDetalheOut:
    """Retorna todos os dados da matéria, com requisitos em lista (código e nome) e em árvore."""
    materia = _buscar_materia_por_codigo(codigo, nivel)
    pre_requisitos = extrair_codigos_requisito(materia.pre_requisito)
    co_requisitos = extrair_codigos_requisito(materia.co_requisito)
    equivalencias = extrair_codigos_requisito(materia.equivalencia)

    # Inclui outras matérias com o mesmo nome e código diferente (duplicidades do SIGAA)
    qs_duplicadas = Materia.objects.filter(nome__iexact=materia.nome).exclude(
        codigo_materia=materia.codigo_materia
    )
    if materia.nivel_de_ensino:
        qs_duplicadas = qs_duplicadas.filter(nivel_de_ensino=materia.nivel_de_ensino)
    duplicadas_mesmo_nome = list(qs_duplicadas.values_list("codigo_materia", "nome"))
    equivalencias_set = set(equivalencias)
    for cod_dup, _ in duplicadas_mesmo_nome:
        if cod_dup not in equivalencias_set:
            equivalencias.append(cod_dup)
            equivalencias_set.add(cod_dup)

    todos_requisitos = pre_requisitos + co_requisitos + equivalencias
    nomes_por_codigo = _buscar_nomes_por_codigo(
        todos_requisitos, nivel_preferido=materia.nivel_de_ensino
    )
    for cod_dup, nome_dup in duplicadas_mesmo_nome:
        nomes_por_codigo.setdefault(cod_dup, nome_dup)
    _avisar_requisitos_nao_cadastrados(materia, todos_requisitos, nomes_por_codigo)

    turmas = (
        materia.turmas.select_related("professor")
        .prefetch_related("professores")
        .order_by("-semestre", "codigo_turma")
    )

    from apps.review.services import obter_panorama_materia

    panorama = obter_panorama_materia(materia.id)

    return MateriaDetalheOut(
        id=materia.id,
        codigo_materia=materia.codigo_materia,
        nome=materia.nome,
        slug=materia.slug,
        ementa=materia.ementa,
        resumo_ia=materia.resumo_ia,
        creditos=materia.creditos,
        carga_horaria=materia.carga_horaria,
        nivel_de_ensino=materia.nivel_de_ensino,
        departamento=_serializar_departamento(materia),
        pre_requisitos=_montar_requisitos(pre_requisitos, nomes_por_codigo),
        co_requisitos=_montar_requisitos(co_requisitos, nomes_por_codigo),
        equivalencias=_montar_requisitos(equivalencias, nomes_por_codigo),
        pre_requisito_arvore=materia.pre_requisito,
        co_requisito_arvore=materia.co_requisito,
        equivalencia_arvore=materia.equivalencia,
        turmas=[_serializar_turma(turma) for turma in turmas],
        panorama_avaliacoes=PanoramaAvaliacoesOut(
            total_avaliacoes=panorama.total_avaliacoes,
            didatico_percentual=panorama.didatico_percentual,
            dificuldade_label=panorama.dificuldade_label,
            moleza_percentual=panorama.moleza_percentual,
        ),
    )


def listar_departamentos() -> list[DepartamentoOpcaoOut]:
    """Lista os departamentos que têm matérias, em ordem alfabética, com o total de cada um."""
    departamentos = (
        Departamento.objects.annotate(total_materias=Count("materias"))
        .filter(total_materias__gt=0)
        .order_by("nome")
    )
    return [
        DepartamentoOpcaoOut(
            id=departamento.id,
            codigo=departamento.codigo,
            nome=departamento.nome,
            total_materias=departamento.total_materias,
        )
        for departamento in departamentos
    ]


def _validar_criterios_busca(termo: str | None, departamento: UUID | None) -> str:
    """Exige termo com o tamanho mínimo ou um departamento; lança 400 caso contrário."""
    termo_limpo = (termo or "").strip()
    if termo_limpo and len(termo_limpo) < TAMANHO_MINIMO_BUSCA:
        raise UnBookException(
            f"Informe pelo menos {TAMANHO_MINIMO_BUSCA} caracteres para buscar matérias.",
            status_code=400,
        )
    if not termo_limpo and departamento is None:
        raise UnBookException(
            "Informe um termo de busca ou escolha um departamento.",
            status_code=400,
        )
    return termo_limpo


def _filtrar_por_termo(consulta: QuerySet, termo: str) -> QuerySet:
    """Filtra matérias cujo código ou nome contém o termo, ignorando acentos e caixa."""
    termo_normalizado = Lower(SemAcento(Value(termo)))
    return consulta.annotate(
        codigo_normalizado=Lower("codigo_materia"),
        nome_normalizado=Lower(SemAcento("nome")),
    ).filter(
        Q(codigo_normalizado__contains=termo_normalizado)
        | Q(nome_normalizado__contains=termo_normalizado)
    )


def _filtrar_por_departamento(consulta: QuerySet, departamento: UUID) -> QuerySet:
    """Mantém só as matérias do departamento informado (pelo id, pois há códigos repetidos)."""
    return consulta.filter(departamento_id=departamento)


def _ordenar_por_relevancia(consulta: QuerySet, termo: str) -> QuerySet:
    """Ordena: código que começa com o termo, depois nome que começa com ele, depois o resto."""
    termo_normalizado = Lower(SemAcento(Value(termo)))
    return consulta.annotate(
        relevancia=Case(
            When(codigo_normalizado__startswith=termo_normalizado, then=Value(0)),
            When(nome_normalizado__startswith=termo_normalizado, then=Value(1)),
            default=Value(2),
            output_field=IntegerField(),
        )
    ).order_by("relevancia", "nome", "codigo_materia")


def _registrar_busca(termo: str, departamento: UUID | None, meta: PageMeta) -> None:
    """Registra no log os critérios da busca e quantos resultados ela trouxe."""
    criterios = f"termo={termo!r}"
    if departamento is not None:
        criterios += f" departamento={departamento}"
    if meta.total_items == 0:
        logger.info("Busca de matérias %s: nenhum resultado", criterios)
        return
    logger.info(
        "Busca de matérias %s: %d %s (página %d de %d)",
        criterios,
        meta.total_items,
        "resultado" if meta.total_items == 1 else "resultados",
        meta.page,
        meta.total_pages,
    )


def buscar_materias(
    termo: str | None = None,
    departamento: UUID | None = None,
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    """Busca matérias por termo e/ou departamento e devolve a página pedida com os metadados."""
    termo_limpo = _validar_criterios_busca(termo, departamento)
    consulta = Materia.objects.select_related("departamento")
    if departamento is not None:
        consulta = _filtrar_por_departamento(consulta, departamento)
    if termo_limpo:
        consulta = _ordenar_por_relevancia(
            _filtrar_por_termo(consulta, termo_limpo), termo_limpo
        )
    else:
        consulta = consulta.order_by("nome", "codigo_materia")
    materias_pagina, meta = paginar_consulta(consulta, page, page_size)
    _registrar_busca(termo_limpo, departamento, meta)

    return {
        "items": [
            MateriaBuscaOut(
                codigo_materia=materia.codigo_materia,
                nome=materia.nome,
                departamento=_serializar_departamento(materia),
            )
            for materia in materias_pagina
        ],
        "meta": meta,
    }


# ---------------------------------------------------------------------------
# Serviços de Professores (Docentes)
# ---------------------------------------------------------------------------


def list_professores(
    page: int = 1,
    page_size: int = 20,
    nome: Optional[str] = None,
    departamento: Optional[str] = None,
    busca: Optional[str] = None,
    search: Optional[str] = None,
) -> Dict[str, Any]:
    """Lista professores com filtros por nome/departamento e suporte a paginação."""
    page = max(1, page)
    page_size = max(1, min(100, page_size))

    qs = (
        Professor.objects.select_related("departamento")
        .annotate(
            total_turmas=Count("turmas", distinct=True),
            total_avaliacoes=Count(
                "avaliacoes",
                filter=Q(
                    avaliacoes__status_moderacao=Avaliacao.StatusModeracao.PUBLICADA
                ),
                distinct=True,
            ),
            media_didatica=Avg(
                "avaliacoes__nota_didatica",
                filter=Q(
                    avaliacoes__status_moderacao=Avaliacao.StatusModeracao.PUBLICADA
                ),
            ),
        )
        .order_by("nome_completo")
    )

    if nome and nome.strip():
        qs = qs.filter(nome_completo__icontains=nome.strip())

    if departamento and departamento.strip():
        dep = departamento.strip()
        qs = qs.filter(
            Q(departamento__codigo__icontains=dep)
            | Q(departamento__nome__icontains=dep)
        )

    term = busca or search
    if term and term.strip():
        t = term.strip()
        qs = qs.filter(
            Q(nome_completo__icontains=t)
            | Q(departamento__codigo__icontains=t)
            | Q(departamento__nome__icontains=t)
            | Q(siape__icontains=t)
        )

    total_items = qs.count()
    total_pages = math.ceil(total_items / page_size) if total_items > 0 else 0
    offset = (page - 1) * page_size
    items_page = qs[offset : offset + page_size]

    items = []
    for p in items_page:
        dep_out = None
        if p.departamento:
            dep_out = DepartamentoSimpleOut(
                id=p.departamento.id,
                codigo=p.departamento.codigo,
                nome=p.departamento.nome,
            )
        media = (
            round(float(p.media_didatica), 2) if p.media_didatica is not None else None
        )
        items.append(
            ProfessorListItemOut(
                id=p.id,
                nome_completo=p.nome_completo,
                slug=p.slug,
                siape=p.siape,
                email_institucional=p.email_institucional,
                url_foto=p.url_foto,
                titulo_academico=p.titulo_academico,
                url_lattes=p.url_lattes,
                localizacao_gabinete=p.localizacao_gabinete,
                departamento=dep_out,
                total_turmas=p.total_turmas or 0,
                media_didatica=media,
                total_avaliacoes=p.total_avaliacoes or 0,
            )
        )

    logger.info(
        "Listagem de professores: %d resultados (página %d de %d)",
        total_items,
        page,
        total_pages,
    )

    return {
        "items": items,
        "meta": PageMeta(
            page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
    }


def get_professor_by_identifier(identifier: str) -> Professor:
    """Busca professor por UUID ou slug (com fallback para siape)."""
    professor = None
    try:
        val = uuid.UUID(identifier)
        professor = (
            Professor.objects.select_related("departamento__campus")
            .filter(id=val)
            .first()
        )
    except (ValueError, AttributeError):
        pass

    if not professor:
        professor = (
            Professor.objects.select_related("departamento__campus")
            .filter(slug=identifier)
            .first()
        )

    if not professor:
        professor = (
            Professor.objects.select_related("departamento__campus")
            .filter(siape=identifier)
            .first()
        )

    if not professor:
        raise NotFoundException("Professor não encontrado.")

    return professor


def get_professor_profile(identifier: str) -> ProfessorProfileOut:
    """Retorna dados cadastrais, turmas vinculadas e resumo de didática do professor."""
    professor = get_professor_by_identifier(identifier)

    # Turmas e Matérias vinculadas (como docente principal ou co-docente)
    turmas_qs = list(
        Turma.objects.filter(Q(professor=professor) | Q(professores=professor))
        .select_related("materia")
        .distinct()
        .order_by("-semestre", "codigo_turma")
    )

    materias_por_id: dict[Any, Materia] = {}
    pre_codigos_por_materia: dict[Any, list[str]] = {}
    todos_pre_codigos: list[str] = []
    for t in turmas_qs:
        m = t.materia
        if m.id not in materias_por_id:
            materias_por_id[m.id] = m
            pre_cods = extrair_codigos_requisito(m.pre_requisito)
            pre_codigos_por_materia[m.id] = pre_cods
            todos_pre_codigos.extend(pre_cods)

    nomes_pre = (
        _buscar_nomes_por_codigo(list(dict.fromkeys(todos_pre_codigos)))
        if todos_pre_codigos
        else {}
    )

    materia_out_por_id: dict[Any, MateriaSimpleOut] = {}
    for m_id, m in materias_por_id.items():
        pre_cods = pre_codigos_por_materia[m_id]
        materia_out_por_id[m_id] = MateriaSimpleOut(
            id=m.id,
            codigo_materia=m.codigo_materia,
            nome=m.nome,
            slug=m.slug,
            creditos=m.creditos,
            carga_horaria=m.carga_horaria,
            nivel_de_ensino=m.nivel_de_ensino,
            pre_requisitos=_montar_requisitos(pre_cods, nomes_pre),
            pre_requisito_arvore=m.pre_requisito,
        )

    turmas_data = []
    seen_materias = set()
    materias_data = []

    for t in turmas_qs:
        m_out = materia_out_por_id[t.materia.id]
        turmas_data.append(
            TurmaOut(
                id=t.id,
                codigo_turma=t.codigo_turma,
                semestre=t.semestre,
                horario_bruto=t.horario_bruto,
                local_sala=t.local_sala,
                vagas_ofertadas=t.vagas_ofertadas,
                vagas_ocupadas=t.vagas_ocupadas,
                materia=m_out,
            )
        )
        if t.materia.id not in seen_materias:
            seen_materias.add(t.materia.id)
            materias_data.append(m_out)

    # Resumo de Didática & Avaliações
    avaliacoes_qs = Avaliacao.objects.filter(
        professor=professor,
        status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
    )
    stats = avaliacoes_qs.aggregate(
        total=Count("id"),
        media_didatica=Avg("nota_didatica"),
        media_dificuldade=Avg("nota_dificuldade"),
        total_cobra_presenca=Count(Case(When(cobra_presenca=True, then=1))),
        total_avaliacao_justa=Count(Case(When(avaliacao_justa=True, then=1))),
    )

    total_avaliacoes = stats["total"] or 0
    media_didatica = (
        round(float(stats["media_didatica"]), 2)
        if stats["media_didatica"] is not None
        else None
    )
    media_dificuldade = (
        round(float(stats["media_dificuldade"]), 2)
        if stats["media_dificuldade"] is not None
        else None
    )
    cobra_presenca_pct = (
        round((stats["total_cobra_presenca"] / total_avaliacoes) * 100, 1)
        if total_avaliacoes > 0
        else None
    )
    avaliacao_justa_pct = (
        round((stats["total_avaliacao_justa"] / total_avaliacoes) * 100, 1)
        if total_avaliacoes > 0
        else None
    )

    # Resumo IA Docente (se houver)
    resumo_ia_obj = ResumoIADocente.objects.filter(professor=professor).first()
    resumo_ia_data = None
    resumo_executivo = None
    badges = []
    selo_padge = None

    if resumo_ia_obj:
        resumo_executivo = resumo_ia_obj.resumo_executivo
        badges = resumo_ia_obj.badges or []
        selo_padge = resumo_ia_obj.selo_padge
        resumo_ia_data = ResumoIADocenteOut(
            id=resumo_ia_obj.id,
            resumo_executivo=resumo_ia_obj.resumo_executivo,
            badges=badges,
            selo_padge=selo_padge,
            atualizado_em=resumo_ia_obj.atualizado_em,
        )

    resumo_didatica_data = ResumoDidaticaOut(
        media_didatica=media_didatica,
        media_dificuldade=media_dificuldade,
        total_avaliacoes=total_avaliacoes,
        resumo_executivo=resumo_executivo,
        badges=badges,
        selo_padge=selo_padge,
        cobra_presenca_percentual=cobra_presenca_pct,
        avaliacao_justa_percentual=avaliacao_justa_pct,
    )

    # Departamento e Campus
    departamento_data = None
    if professor.departamento:
        campus_data = None
        if professor.departamento.campus:
            campus_data = CampusOut(
                id=professor.departamento.campus.id,
                sigla=professor.departamento.campus.sigla,
                nome=professor.departamento.campus.nome,
            )
        departamento_data = DepartamentoOut(
            id=professor.departamento.id,
            codigo=professor.departamento.codigo,
            nome=professor.departamento.nome,
            campus=campus_data,
        )

    logger.info("Consulta ao perfil do professor: %s", professor.slug)

    return ProfessorProfileOut(
        id=professor.id,
        nome_completo=professor.nome_completo,
        slug=professor.slug,
        siape=professor.siape,
        email_institucional=professor.email_institucional,
        url_foto=professor.url_foto,
        titulo_academico=professor.titulo_academico,
        url_lattes=professor.url_lattes,
        localizacao_gabinete=professor.localizacao_gabinete,
        departamento=departamento_data,
        materias=materias_data,
        turmas=turmas_data,
        resumo_didatica=resumo_didatica_data,
        resumo_ia=resumo_ia_data,
    )


# ---------------------------------------------------------------------------
# Serviços de Cursos de Graduação e Fluxograma Curricular
# ---------------------------------------------------------------------------


def _serializar_curso_resumo(
    curso: CursoGraduacao,
    total_obrigatorias: int = 0,
    total_optativas: int = 0,
) -> CursoResumoOut:
    depto = curso.departamento
    campus_sigla = depto.campus.sigla if (depto and depto.campus_id) else None
    return CursoResumoOut(
        id=curso.id,
        codigo=curso.codigo,
        nome=curso.nome,
        grau=curso.grau or "",
        turno=curso.turno or "",
        modalidade=curso.modalidade or "",
        periodo_entrada_vigor=curso.periodo_entrada_vigor or "",
        departamento=(
            DepartamentoResumoOut(codigo=depto.codigo, nome=depto.nome)
            if depto
            else None
        ),
        campus_sigla=campus_sigla,
        total_creditos_obrigatorios=curso.total_creditos_obrigatorios or 0,
        total_creditos_optativos=curso.total_creditos_optativos or 0,
        ch_total_minima=curso.ch_total_minima or 0,
        ch_obrigatoria=curso.ch_obrigatoria or 0,
        ch_optativa_minima=curso.ch_optativa_minima or 0,
        ch_complementar_minima=curso.ch_complementar_minima or 0,
        prazo_minimo=curso.prazo_minimo or 0,
        prazo_medio=curso.prazo_medio or 0,
        prazo_maximo=curso.prazo_maximo or 0,
        total_obrigatorias=total_obrigatorias,
        total_optativas=total_optativas,
    )


def _aplicar_filtro_campus_curso(qs: QuerySet[CursoGraduacao], campus: str) -> QuerySet[CursoGraduacao]:
    sigla = (campus or "").strip().upper()
    if not sigla or sigla == "TODOS":
        return qs
    if sigla in ("FGA", "FCTE"):
        return qs.filter(
            Q(departamento__campus__sigla__in=["FGA", "FCTE"])
            | Q(departamento__codigo__in=["FGA", "FCTE"])
        )
    if sigla in ("FCE", "FCTS"):
        return qs.filter(
            Q(departamento__campus__sigla__in=["FCE", "FCTS"])
            | Q(departamento__codigo__in=["FCE", "FCTS"])
        )
    if sigla in ("FUP", "FAL"):
        return qs.filter(
            Q(departamento__campus__sigla__in=["FUP", "FAL"])
            | Q(departamento__codigo__in=["FUP", "FAL"])
        )
    if sigla == "DARCY":
        return qs.filter(
            Q(departamento__campus__sigla__iexact="Darcy")
            | Q(departamento__campus__sigla__iexact="DARCY")
        ).exclude(departamento__codigo__in=["FGA", "FCTE", "FCE", "FCTS", "FUP", "FAL"])
    return qs.filter(departamento__campus__sigla__iexact=sigla)


def listar_cursos(
    q: str | None = None,
    campus: str | None = None,
    grau: str | None = None,
    turno: str | None = None,
) -> list[CursoResumoOut]:
    qs = (
        CursoGraduacao.objects.select_related("departamento", "departamento__campus")
        .annotate(
            total_obrigatorias=Count(
                "matriz_curricular",
                filter=Q(matriz_curricular__natureza=MatrizCurricular.NaturezaMateria.OBRIGATORIA),
            ),
            total_optativas=Count(
                "matriz_curricular",
                filter=Q(matriz_curricular__natureza=MatrizCurricular.NaturezaMateria.OPTATIVA),
            ),
        )
    )

    if campus:
        qs = _aplicar_filtro_campus_curso(qs, campus)
    if grau:
        qs = qs.filter(grau__icontains=grau.strip())
    if turno:
        qs = qs.filter(turno__icontains=turno.strip())

    termo = (q or "").strip()
    if termo:
        termo_norm = _normalizar_texto(termo)
        qs = qs.annotate(
            nome_sa=SemAcento("nome"),
            depto_nome_sa=SemAcento("departamento__nome"),
        ).filter(
            Q(nome_sa__icontains=termo_norm)
            | Q(codigo__icontains=termo)
            | Q(depto_nome_sa__icontains=termo_norm)
            | Q(departamento__codigo__icontains=termo)
        )

    qs = qs.order_by("nome", "codigo")
    return [
        _serializar_curso_resumo(
            curso,
            total_obrigatorias=curso.total_obrigatorias,
            total_optativas=curso.total_optativas,
        )
        for curso in qs
    ]


def _normalizar_texto(texto: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFKD", texto or "") if not unicodedata.combining(c)
    ).strip().lower()


def resolver_curso_graduacao(
    curso_id: UUID | None = None,
    codigo: str | None = None,
    nome: str | None = None,
) -> CursoGraduacao | None:
    qs = CursoGraduacao.objects.select_related("departamento", "departamento__campus")
    if curso_id is not None:
        return qs.filter(id=curso_id).first()

    if codigo and codigo.strip():
        curso = qs.filter(codigo__iexact=codigo.strip()).first()
        if curso is not None:
            return curso

    if nome and nome.strip():
        nome_limpo = nome.strip()
        curso = qs.filter(nome__iexact=nome_limpo).first()
        if curso is not None:
            return curso

        termo_norm = _normalizar_texto(nome_limpo)
        candidatos = list(
            qs.annotate(nome_sa=SemAcento("nome")).filter(nome_sa__icontains=termo_norm)
        )
        if candidatos:
            candidatos.sort(
                key=lambda c: (
                    0 if _normalizar_texto(c.nome).startswith(termo_norm) else 1,
                    0 if "bacharelado" in (c.grau or "").lower() else 1,
                    0 if "diurno" in (c.turno or "").lower() else 1,
                    len(c.nome),
                )
            )
            return candidatos[0]

    return None


def obter_fluxograma_curso(
    curso_id: UUID | None = None,
    codigo: str | None = None,
    nome: str | None = None,
) -> FluxogramaCursoOut:
    curso = resolver_curso_graduacao(curso_id=curso_id, codigo=codigo, nome=nome)
    if curso is None:
        raise NotFoundException("Curso de graduação não encontrado.")

    itens = list(
        MatrizCurricular.objects.filter(curso=curso)
        .select_related("materia", "materia__departamento")
        .order_by("semestre_ideal", "materia__codigo_materia")
    )

    todos_codigos_req: list[str] = []
    codigos_por_item: dict[UUID, tuple[list[str], list[str], list[str]]] = {}
    desbloqueia_map: dict[str, set[str]] = {}

    for item in itens:
        mat = item.materia
        cod_mat = mat.codigo_materia.upper()
        pre_cods = [c.upper() for c in extrair_codigos_requisito(mat.pre_requisito)]
        co_cods = [c.upper() for c in extrair_codigos_requisito(mat.co_requisito)]
        eq_cods = [c.upper() for c in extrair_codigos_requisito(mat.equivalencia)]
        codigos_por_item[item.id] = (pre_cods, co_cods, eq_cods)
        todos_codigos_req.extend(pre_cods)
        todos_codigos_req.extend(co_cods)
        todos_codigos_req.extend(eq_cods)
        for p in pre_cods:
            desbloqueia_map.setdefault(p, set()).add(cod_mat)

    nomes_brutos = _buscar_nomes_por_codigo(
        todos_codigos_req, nivel_preferido="GRADUAÇÃO"
    )
    nomes_por_codigo = {k.upper(): v for k, v in nomes_brutos.items()}

    # Para matérias presentes na própria matriz, garante o nome mesmo se houver divergência de case
    for item in itens:
        cod_mat = item.materia.codigo_materia.upper()
        if cod_mat not in nomes_por_codigo:
            nomes_por_codigo[cod_mat] = item.materia.nome

    semestres_dict: dict[int, list[FluxogramaMateriaOut]] = {}
    optativas: list[FluxogramaMateriaOut] = []
    total_obrig = 0
    total_opt = 0

    for item in itens:
        mat = item.materia
        cod_mat = mat.codigo_materia.upper()
        pre_cods, co_cods, eq_cods = codigos_por_item[item.id]
        dto = FluxogramaMateriaOut(
            id=mat.id,
            codigo_materia=cod_mat,
            nome=mat.nome,
            slug=mat.slug,
            creditos=mat.creditos or 0,
            carga_horaria=mat.carga_horaria or 0,
            nivel_de_ensino=mat.nivel_de_ensino,
            departamento_codigo=(
                mat.departamento.codigo if mat.departamento_id else None
            ),
            semestre_ideal=item.semestre_ideal,
            natureza=item.natureza,
            pre_requisitos=_montar_requisitos(pre_cods, nomes_por_codigo),
            co_requisitos=_montar_requisitos(co_cods, nomes_por_codigo),
            equivalencias=_montar_requisitos(eq_cods, nomes_por_codigo),
            pre_requisito_arvore=mat.pre_requisito,
            co_requisito_arvore=mat.co_requisito,
            desbloqueia=sorted(desbloqueia_map.get(cod_mat, set())),
        )
        if (
            item.natureza == MatrizCurricular.NaturezaMateria.OBRIGATORIA
            and item.semestre_ideal > 0
        ):
            total_obrig += 1
            semestres_dict.setdefault(item.semestre_ideal, []).append(dto)
        else:
            total_opt += 1
            optativas.append(dto)

    semestres = [
        FluxogramaSemestreOut(
            semestre=sem,
            total_creditos=sum(m.creditos for m in mats),
            total_ch=sum(m.carga_horaria for m in mats),
            materias=sorted(mats, key=lambda m: m.codigo_materia),
        )
        for sem, mats in sorted(semestres_dict.items())
    ]
    optativas.sort(key=lambda m: m.codigo_materia)

    return FluxogramaCursoOut(
        curso=_serializar_curso_resumo(
            curso,
            total_obrigatorias=total_obrig,
            total_optativas=total_opt,
        ),
        semestres=semestres,
        optativas=optativas,
    )
