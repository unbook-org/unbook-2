"""Chave HMAC própria do pipeline."""

import hashlib
import hmac
import os
from dataclasses import dataclass, field

VARIAVEL = "COLETA_HMAC_KEY"
TAMANHO_MINIMO = 32


class ChaveAusenteError(RuntimeError):
    """A chave HMAC falta ou não pode ser usada."""


@dataclass(frozen=True)
class ChaveColeta:
    """Chave carregada do ambiente. O valor não aparece no repr."""

    valor: bytes = field(repr=False)


def carregar_chave() -> ChaveColeta:
    """Lê COLETA_HMAC_KEY. Não há valor padrão."""
    valor = os.environ.get(VARIAVEL, "")
    if len(valor.encode()) < TAMANHO_MINIMO:
        raise ChaveAusenteError(
            f"{VARIAVEL} ausente ou com menos de {TAMANHO_MINIMO} bytes. "
            'Gere uma com: python -c "import secrets; print(secrets.token_hex(32))"'
        )
    if valor == os.environ.get("ANONYMOUS_SALT"):
        raise ChaveAusenteError(f"{VARIAVEL} não pode ser igual a ANONYMOUS_SALT.")
    return ChaveColeta(valor.encode())


def impressao_da_chave(chave: ChaveColeta) -> str:
    """Identifica a chave sem revelá-la, para detectar troca entre cargas."""
    return hmac.new(chave.valor, b"impressao:v1", hashlib.sha256).hexdigest()[:16]
