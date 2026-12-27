"""Pseudônimos com escopo por fonte. É pseudonimização, não anonimização."""

import hashlib
import hmac
from datetime import datetime
from uuid import UUID

from src.privacidade.chaves import ChaveColeta


def _hmac(chave: ChaveColeta, uso: str, fonte_id: UUID, valor: str) -> str:
    dados = "\x1f".join((uso, "v1", str(fonte_id), valor)).encode()
    return hmac.new(chave.valor, dados, hashlib.sha256).hexdigest()


def hash_autor(autor_ref: str | None, fonte_id: UUID, chave: ChaveColeta) -> str | None:
    """Pseudônimo do autor; None quando a fonte não informa autor."""
    if not autor_ref or not autor_ref.strip():
        return None
    return _hmac(chave, "autor", fonte_id, autor_ref.strip().casefold())


def hash_mensagem(id_externo: str, fonte_id: UUID, chave: ChaveColeta) -> str:
    """Hash do ID externo, usado na deduplicação."""
    return _hmac(chave, "mensagem", fonte_id, id_externo)


def hash_conteudo(texto_limpo: str, fonte_id: UUID, chave: ChaveColeta) -> str:
    """Hash do texto limpo, para detectar edição."""
    return _hmac(chave, "conteudo", fonte_id, texto_limpo)


def id_externo_derivado(
    autor_ref: str | None, publicado_em: datetime | None, texto: str, ocorrencia: int
) -> str:
    """ID para fontes sem ID próprio. Só existe em memória; o que se grava é o HMAC dele."""
    data = publicado_em.isoformat() if publicado_em else ""
    dados = "\x1f".join((autor_ref or "", data, texto, str(ocorrencia))).encode()
    return "derivado-" + hashlib.sha256(dados).hexdigest()
