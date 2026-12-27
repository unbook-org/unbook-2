"""Uma fonte só roda se estiver cadastrada, ativa e autorizada."""

import os
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.engine import Connection

from src.privacidade.chaves import ChaveColeta, impressao_da_chave

CAMPOS_EXIGIDOS = (
    "autorizado_por",
    "autorizado_em",
    "autorizacao_referencia",
    "retencao_texto_dias",
    "retencao_derivados_dias",
)


class FonteNaoAutorizadaError(RuntimeError):
    """A fonte não pode rodar; `faltando` lista o que corrigir no cadastro."""

    def __init__(self, faltando: list[str]) -> None:
        super().__init__(f"Fonte não autorizada. Falta: {', '.join(faltando)}.")
        self.faltando = faltando


VARIAVEL_FICTICIOS = "COLETA_DADOS_FICTICIOS"


class DadosReaisBloqueadosError(RuntimeError):
    """Dados reais estão proibidos até a avaliação de privacidade (anexo S2)."""


def exigir_somente_dados_ficticios() -> None:
    """Recusa a carga sem a declaração explícita de que os dados são fictícios.

    A limpeza de `limpeza.py` deixa passar nomes raros em minúsculas sem pista
    (`test_limite_conhecido_de_nome_sem_pista`). Até um reconhecedor de nomes medir
    zero vazamento no conjunto de avaliação, só dados fictícios podem ser gravados.
    Liberar dados reais exige mudar este código com a evidência da avaliação: não há
    variável de ambiente que libere.
    """
    if os.environ.get(VARIAVEL_FICTICIOS, "").strip().lower() != "true":
        raise DadosReaisBloqueadosError(
            f"Defina {VARIAVEL_FICTICIOS}=true para confirmar que os dados são fictícios. "
            "Dados reais estão bloqueados até a avaliação de privacidade (anexo S2)."
        )


class ChaveDivergenteError(RuntimeError):
    """A chave HMAC mudou desde a primeira carga da fonte."""


@dataclass(frozen=True)
class FonteAutorizada:
    """Fonte liberada para gravar."""

    id: UUID
    plataforma: str
    retencao_texto_dias: int
    retencao_derivados_dias: int


def exigir_fonte_autorizada(
    conn: Connection, fonte_id: UUID, chave: ChaveColeta
) -> FonteAutorizada:
    """Confere cadastro e chave. Na primeira carga, registra a impressão da chave."""
    exigir_somente_dados_ficticios()
    from src.loaders.coleta_loader import FONTES  # o loader importa FonteAutorizada daqui

    linha = conn.execute(FONTES.select().where(FONTES.c.id == fonte_id)).mappings().first()
    if linha is None:
        raise FonteNaoAutorizadaError(["cadastro"])
    faltando = [campo for campo in CAMPOS_EXIGIDOS if linha[campo] in (None, "")]
    if not linha["ativa"]:
        faltando.insert(0, "ativa")
    if faltando:
        raise FonteNaoAutorizadaError(faltando)

    impressao = impressao_da_chave(chave)
    if not linha["chave_impressao"]:
        conn.execute(
            FONTES.update().where(FONTES.c.id == fonte_id).values(chave_impressao=impressao)
        )
    elif linha["chave_impressao"] != impressao:
        raise ChaveDivergenteError(
            "COLETA_HMAC_KEY difere da usada na primeira carga desta fonte; "
            "a importação duplicaria tudo."
        )
    return FonteAutorizada(
        fonte_id,
        linha["plataforma"],
        linha["retencao_texto_dias"],
        linha["retencao_derivados_dias"],
    )
