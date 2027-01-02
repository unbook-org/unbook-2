from datetime import datetime
from typing import Any, List, Optional
from uuid import UUID

from ninja import Schema


class CampusOut(Schema):
    id: UUID
    sigla: str
    nome: str


class DepartamentoOut(Schema):
    id: UUID
    codigo: str
    nome: str
    campus: Optional[CampusOut] = None


class DepartamentoSimpleOut(Schema):
    id: UUID
    codigo: str
    nome: str


class DepartamentoResumoOut(Schema):
    codigo: str
    nome: str


class DepartamentoOpcaoOut(Schema):
    id: UUID
    codigo: str
    nome: str
    total_materias: int


class RequisitoOut(Schema):
    codigo: str
    nome: str | None = None


class ProfessorResumoOut(Schema):
    nome_completo: str
    slug: str
    url_foto: Optional[str] = None


class ResumoIASchema(Schema):
    resumo_claro: str
    topicos_chave: List[str] = []
    o_que_esperar: Optional[str] = None
    dicas_preparo: Optional[str] = None

class MateriaSimpleOut(Schema):
    id: UUID
    codigo_materia: str
    nome: str
    slug: str
    creditos: int
    carga_horaria: int
    nivel_de_ensino: Optional[str] = None
    pre_requisitos: List[RequisitoOut] = []
    pre_requisito_arvore: Optional[Any] = None


class TurmaOut(Schema):
    id: UUID
    codigo_turma: str
    semestre: str
    horario_bruto: str
    local_sala: Optional[str] = None
    vagas_ofertadas: int
    vagas_ocupadas: int
    professor: Optional[ProfessorResumoOut] = None
    professores: list[ProfessorResumoOut] = []
    materia: Optional[MateriaSimpleOut] = None


class PanoramaAvaliacoesOut(Schema):
    total_avaliacoes: int = 0
    didatico_percentual: Optional[int] = None
    dificuldade_label: Optional[str] = None
    moleza_percentual: Optional[int] = None


class MateriaDetalheOut(Schema):
    id: UUID
    codigo_materia: str
    nome: str
    slug: str
    ementa: Optional[str] = None
    resumo_ia: Optional[ResumoIASchema] = None
    creditos: int
    carga_horaria: int
    nivel_de_ensino: str | None = None
    departamento: DepartamentoResumoOut | None = None
    pre_requisitos: list[RequisitoOut]
    co_requisitos: list[RequisitoOut]
    equivalencias: list[RequisitoOut]
    pre_requisito_arvore: dict[str, Any] | list[Any] | None = None
    co_requisito_arvore: dict[str, Any] | list[Any] | None = None
    equivalencia_arvore: dict[str, Any] | list[Any] | None = None
    turmas: list[TurmaOut] = []
    panorama_avaliacoes: Optional[PanoramaAvaliacoesOut] = None


class MateriaBuscaOut(Schema):
    codigo_materia: str
    nome: str
    departamento: DepartamentoResumoOut | None = None


class ResumoIADocenteOut(Schema):
    id: UUID
    resumo_executivo: str
    badges: List[str] = []
    selo_padge: Optional[str] = None
    atualizado_em: Optional[datetime] = None


class ResumoDidaticaOut(Schema):
    media_didatica: Optional[float] = None
    media_dificuldade: Optional[float] = None
    total_avaliacoes: int = 0
    resumo_executivo: Optional[str] = None
    badges: List[str] = []
    selo_padge: Optional[str] = None
    cobra_presenca_percentual: Optional[float] = None
    avaliacao_justa_percentual: Optional[float] = None


class ProfessorListItemOut(Schema):
    id: UUID
    nome_completo: str
    slug: str
    siape: Optional[str] = None
    email_institucional: Optional[str] = None
    url_foto: Optional[str] = None
    titulo_academico: Optional[str] = None
    url_lattes: Optional[str] = None
    localizacao_gabinete: Optional[str] = None
    departamento: Optional[DepartamentoSimpleOut] = None
    total_turmas: int = 0
    media_didatica: Optional[float] = None
    total_avaliacoes: int = 0


class ProfessorProfileOut(Schema):
    id: UUID
    nome_completo: str
    slug: str
    siape: Optional[str] = None
    email_institucional: Optional[str] = None
    url_foto: Optional[str] = None
    titulo_academico: Optional[str] = None
    url_lattes: Optional[str] = None
    localizacao_gabinete: Optional[str] = None
    departamento: Optional[DepartamentoOut] = None
    materias: List[MateriaSimpleOut] = []
    turmas: List[TurmaOut] = []
    resumo_didatica: ResumoDidaticaOut
    resumo_ia: Optional[ResumoIADocenteOut] = None


class CursoResumoOut(Schema):
    id: UUID
    codigo: str
    nome: str
    grau: str = ""
    turno: str = ""
    modalidade: str = ""
    periodo_entrada_vigor: str = ""
    departamento: Optional[DepartamentoResumoOut] = None
    campus_sigla: Optional[str] = None
    total_creditos_obrigatorios: int = 0
    total_creditos_optativos: int = 0
    ch_total_minima: int = 0
    ch_obrigatoria: int = 0
    ch_optativa_minima: int = 0
    ch_complementar_minima: int = 0
    prazo_minimo: int = 0
    prazo_medio: int = 0
    prazo_maximo: int = 0
    total_obrigatorias: int = 0
    total_optativas: int = 0


class FluxogramaMateriaOut(Schema):
    id: UUID
    codigo_materia: str
    nome: str
    slug: str
    creditos: int
    carga_horaria: int
    nivel_de_ensino: Optional[str] = None
    departamento_codigo: Optional[str] = None
    semestre_ideal: int
    natureza: str
    pre_requisitos: List[RequisitoOut] = []
    co_requisitos: List[RequisitoOut] = []
    equivalencias: List[RequisitoOut] = []
    pre_requisito_arvore: Optional[Any] = None
    co_requisito_arvore: Optional[Any] = None
    desbloqueia: List[str] = []


class FluxogramaSemestreOut(Schema):
    semestre: int
    total_creditos: int
    total_ch: int
    materias: List[FluxogramaMateriaOut] = []


class FluxogramaCursoOut(Schema):
    curso: CursoResumoOut
    semestres: List[FluxogramaSemestreOut] = []
    optativas: List[FluxogramaMateriaOut] = []
