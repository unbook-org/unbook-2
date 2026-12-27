"""Arquivo -> autorização -> remoção de dados pessoais -> fila de revisão."""

from collections import Counter
from pathlib import Path
from uuid import UUID

from sqlalchemy.engine import Engine

from src.coleta.fontes import exigir_fonte_autorizada
from src.extractors.base import BaseExtractor
from src.extractors.generico.importador import ImportadorGenerico, Mapeamento
from src.extractors.legacy.adaptador import AdaptadorLegacy
from src.loaders.coleta_loader import carregar_lote
from src.privacidade.catalogo_nomes import CatalogoNomes
from src.privacidade.chaves import ChaveColeta
from src.privacidade.porta import preparar_mensagens


def importar_arquivo(
    engine: Engine,
    fonte_id: UUID,
    arquivo: Path,
    mapeamento: Mapeamento,
    chave: ChaveColeta,
    catalogo: CatalogoNomes,
) -> Counter[str]:
    """Importa um CSV ou JSON mapeado e apaga o arquivo."""
    extrator = ImportadorGenerico(arquivo, fonte_id, mapeamento)
    return _importar(engine, fonte_id, extrator, arquivo, chave, catalogo)


def importar_legacy(
    engine: Engine,
    fonte_id: UUID,
    arquivo: Path,
    chave: ChaveColeta,
    catalogo: CatalogoNomes,
) -> Counter[str]:
    """Importa o CSV do formulário UnBook 1.0 e apaga o arquivo."""
    extrator = AdaptadorLegacy(arquivo, fonte_id)
    return _importar(engine, fonte_id, extrator, arquivo, chave, catalogo)


def _importar(
    engine: Engine,
    fonte_id: UUID,
    extrator: BaseExtractor,
    arquivo: Path,
    chave: ChaveColeta,
    catalogo: CatalogoNomes,
) -> Counter[str]:
    """Carga numa transação só; a fonte é conferida antes de o arquivo ser aberto.

    O arquivo só é apagado depois do commit: em falha, ele fica para nova tentativa.
    """
    with engine.begin() as conn:
        fonte = exigir_fonte_autorizada(conn, fonte_id, chave)
        mensagens = extrator.extract()
        lote = preparar_mensagens(mensagens, chave, catalogo)
        contagens = carregar_lote(conn, fonte, lote.mensagens, lote.ids_descartados)
    try:
        arquivo.unlink()
    except OSError as erro:
        raise RuntimeError(
            f"Carga gravada, mas o arquivo não foi apagado; apague manualmente: {arquivo}"
        ) from erro
    contagens["lidas"] = len(mensagens)
    contagens.update(lote.descartes)
    return contagens
