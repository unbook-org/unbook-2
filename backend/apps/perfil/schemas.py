from datetime import datetime
from uuid import UUID

from ninja import Schema


class RegisterIn(Schema):
    nome: str
    email: str
    senha: str
    curso_nome: str | None = ""
    curso_codigo: str | None = None
    semestre_ingresso: str | None = ""


class LoginIn(Schema):
    email: str
    senha: str


class AtualizarPerfilIn(Schema):
    apelido_anonimo: str | None = None
    curso_nome: str | None = None
    curso_codigo: str | None = None
    semestre_ingresso: str | None = None
    sticker_avatar: str | None = None
    exibir_curso_avaliacoes: bool | None = None
    perfil_privado: bool | None = None


class PerfilUsuarioOut(Schema):
    id: UUID
    email: str
    apelido_anonimo: str
    curso_nome: str
    curso_codigo: str | None = None
    sticker_avatar: str
    semestre_ingresso: str
    exibir_curso_avaliacoes: bool
    perfil_privado: bool
    unbookins: int
    ira_calculado: float
    creditos_integralizados: int
    materias_salvas_count: int
    avaliacoes_count: int
    atualizado_em: datetime


class AuthResponseOut(Schema):
    token: str
    usuario: PerfilUsuarioOut


class LogoutOut(Schema):
    ok: bool


class TransacaoTokenOut(Schema):
    id: UUID
    quantidade: int
    operacao: str
    descricao: str
    criada_em: datetime


class MinhaAvaliacaoOut(Schema):
    id: UUID
    materia_id: UUID
    turma_id: UUID | None = None
    codigo_materia: str
    materia_nome: str
    nivel_de_ensino: str | None = None
    professor_nome: str | None = None
    professor_slug: str | None = None
    semestre_cursado: str | None = None
    nota_didatica: int
    status_aprovacao: str
    emoji_vibe: str
    palavra_percepcao: str
    comentario: str | None = None
    criado_em: datetime


class AtividadePerfilOut(Schema):
    unbookins: int
    transacoes: list[TransacaoTokenOut]
    avaliacoes: list[MinhaAvaliacaoOut]


class ContextoAvaliacaoOut(Schema):
    id: UUID
    codigo_materia: str
    professor_slug: str | None = None
    turma_id: UUID | None = None
    status_aprovacao: str
    nota_didatica: int
    emoji_vibe: str
    semestre_cursado: str | None = None


class MateriaStatusAlunoOut(Schema):
    codigo_materia: str
    status: str
    mencao_obtida: str | None = None


class ContextoAcademicoOut(Schema):
    curso_nome: str
    curso_codigo: str | None = None
    avaliacoes: list[ContextoAvaliacaoOut]
    materias_status: list[MateriaStatusAlunoOut]
    naturezas_curso: dict[str, str]


class AtualizarMateriaStatusIn(Schema):
    codigo_materia: str
    status: str
    mencao_obtida: str | None = None


class AtualizarMateriaStatusOut(Schema):
    codigo_materia: str
    status: str | None = None
    mencao_obtida: str | None = None
