"""Mensagem antes (só em memória) e depois da remoção de dados pessoais."""

from datetime import datetime
from typing import Literal
from uuid import NAMESPACE_URL, UUID, uuid5

from pydantic import BaseModel, ConfigDict, Field

NAMESPACE_COLETA = uuid5(NAMESPACE_URL, "unbook:coleta")

PrecisaoData = Literal["exata", "aproximada", "desconhecida"]
Metadados = dict[str, str | int | float | bool | None]


def fonte_id_de(plataforma: str, identificador: str) -> UUID:
    """ID determinístico da fonte, igual no pipeline e no Django."""
    return uuid5(NAMESPACE_COLETA, f"{plataforma}:{identificador}")


class MensagemColetada(BaseModel):
    """Mensagem como saiu da fonte. Contém dado pessoal: nunca gravar."""

    model_config = ConfigDict(hide_input_in_errors=True, extra="forbid")

    fonte_id: UUID
    id_externo: str = Field(repr=False)
    id_externo_pai: str | None = Field(default=None, repr=False)
    autor_ref: str | None = Field(default=None, repr=False)
    texto: str = Field(repr=False)
    # Fora de MensagemLimpa de propósito: o permalink leva a quem escreveu.
    link: str | None = Field(default=None, repr=False)
    publicado_em: datetime | None = None
    precisao_data: PrecisaoData = "desconhecida"
    materia_informada: str | None = Field(default=None, repr=False)
    professor_informado: str | None = Field(default=None, repr=False)
    semestre_informado: str | None = None
    metadados: Metadados = Field(default_factory=dict, repr=False)


class MensagemLimpa(BaseModel):
    """Única forma que pode ser gravada."""

    model_config = ConfigDict(hide_input_in_errors=True, extra="forbid")

    fonte_id: UUID
    id_externo_hash: str
    id_externo_pai_hash: str | None
    autor_hash: str | None
    texto_limpo: str
    conteudo_hash: str
    publicado_em: datetime | None
    precisao_data: PrecisaoData
    materia_mencionada: str | None
    professor_mencionado: str | None
    semestre: str | None
    metadados: Metadados
    requer_atencao: bool
