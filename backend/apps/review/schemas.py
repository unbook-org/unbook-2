from uuid import UUID

from ninja import Schema


class CriarAvaliacaoIn(Schema):
    materia_id: UUID
    professor_slug: str | None = None
    turma_id: UUID | None = None
    resultado: str = "passei"
    emoji: str = "😎"
    provas_condizentes: bool | None = None
    material_online: bool | None = None
    chamada: str = "nao_sei"
    monitoria: bool | None = None
    palavra_percepcao: str | None = None
    comentario: str | None = None
    gif_id: str | None = None
    semestre: str | None = None
    nota: float = 4.0
    dificuldade: int | None = None
    apenas_comentario: bool = False


class CriarComentarioIn(Schema):
    materia_id: UUID
    professor_slug: str | None = None
    turma_id: UUID | None = None
    texto: str | None = None
    gif_id: str | None = None
    semestre: str | None = None


class EditarComentarioIn(Schema):
    texto: str | None = None
    gif_id: str | None = None


class CriarRespostaIn(Schema):
    texto: str | None = None
    gif_id: str | None = None
    mencionado_autor: str | None = None


class DenunciarComentarioIn(Schema):
    motivo: str
    detalhe: str | None = ""


class ReagirAvaliacaoIn(Schema):
    tipo: str


class IndicadorMetodologiaOut(Schema):
    id: str
    pergunta: str
    subtitulo: str
    sim: float
    nao: float
    desconsidera: float | None = None


class EstatisticasResultadoOut(Schema):
    passei: int
    tranquei: int
    reprovei: int


class DesfechoSemestreOut(Schema):
    semestre: str
    passei: int
    tranquei: int
    reprovei: int


class RespostaComentarioOut(Schema):
    id: UUID
    avaliacao_id: UUID
    autor: str
    curso: str
    mencionado_autor: str | None = None
    texto: str
    gif_id: str | None = None
    likes: int
    dislikes: int
    minha_reacao: str | None = None
    eh_meu: bool = False
    editado: bool = False
    denunciado_por_mim: bool = False
    timestamp: int


class AvaliacaoComentarioOut(Schema):
    id: UUID
    autor: str
    curso: str
    semestre: str
    nota: float
    palavra_chave: str | None = None
    texto: str
    gif_id: str | None = None
    likes: int
    dislikes: int
    minha_reacao: str | None = None
    eh_meu: bool = False
    editado: bool = False
    denunciado_por_mim: bool = False
    respostas: list[RespostaComentarioOut] = []
    timestamp: int


class ResumoTurmaAvaliacoesOut(Schema):
    total_avaliacoes: int
    emoji_principal: str
    emoji_contagens: dict[str, int]
    resultados: EstatisticasResultadoOut
    desfechos_por_semestre: list[DesfechoSemestreOut]
    indicadores: list[IndicadorMetodologiaOut]
    palavras_chave: list[str]
    comentarios: list[AvaliacaoComentarioOut]
    ja_avaliou: bool = False


class CriarAvaliacaoOut(Schema):
    id: UUID
    atualizada: bool
    unbookins_ganhos: int
    saldo_unbookins: int
    mensagem_recompensa: str
    resumo_turma: ResumoTurmaAvaliacoesOut


class ReacaoOut(Schema):
    likes: int
    dislikes: int
    minha_reacao: str | None = None


class DenunciaOut(Schema):
    ok: bool
    denunciado_por_mim: bool


class OkOut(Schema):
    ok: bool


class PanoramaMateriaOut(Schema):
    total_avaliacoes: int
    didatico_percentual: int | None = None
    dificuldade_label: str | None = None
    moleza_percentual: int | None = None
