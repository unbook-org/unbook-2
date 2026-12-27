import asyncio
import json
import os
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.engine import Connection, Engine

from src.coleta.fontes import FonteAutorizada, FonteNaoAutorizadaError, exigir_fonte_autorizada
from src.extractors.base import BaseExtractor
from src.extractors.social.parser import FONTE_ID, para_mensagens
from src.extractors.social.scraper import scrape_facebook
from src.privacidade.catalogo_nomes import CatalogoNomes
from src.loaders.coleta_loader import carregar_lote
from src.privacidade.chaves import ChaveColeta, carregar_chave
from src.privacidade.porta import preparar_mensagens
from src.utils.logger import get_logger
from src.utils.paths import SOCIAL_DUMP_DOM_FILE, SOCIAL_PROCESSED_FILE

logger = get_logger("Social-Orch")


class ResultadoSocial(list):
    """Mensagens limpas; `motivo` explica por que a fonte não rodou."""

    def __init__(self, mensagens=(), motivo: str | None = None):
        super().__init__(mensagens)
        self.motivo = motivo


class SocialExtractor(BaseExtractor):
    """Extrator oficial da Squad Social."""

    def extract(self, limit: int | None = None):
        return run_social_pipeline(limit=limit)


def facebook_ativo() -> bool:
    """O scraper com cookies fica desligado até o time decidir."""
    return os.environ.get("COLETA_FACEBOOK_ATIVO", "").strip().lower() in {"1", "true", "sim"}


def _exigir_fonte_facebook(
    conn: Connection, fonte_id: UUID, chave: ChaveColeta
) -> FonteAutorizada:
    fonte = exigir_fonte_autorizada(conn, fonte_id, chave)
    if fonte.plataforma != "facebook":
        raise FonteNaoAutorizadaError(["plataforma facebook"])
    return fonte


def run_social_pipeline(
    scrape: bool = False,
    scrolls: int = 50,
    limit: int | None = None,
    fila: Engine | None = None,
    fonte_id: UUID = FONTE_ID,
):
    """
    Se scrape=True ou dump não existir, executa Playwright (só com a fonte ativada).
    Os dados pessoais são removidos em memória, antes de qualquer gravação.
    Com `fila`, a fonte precisa estar autorizada e o lote vai para `em_revisao`
    (`limit` só corta o retorno). Sem `fila`, só grava o JSON limpo.
    """
    precisa_raspar = scrape or not SOCIAL_DUMP_DOM_FILE.exists()
    if precisa_raspar and not facebook_ativo():
        logger.warning("Facebook: fonte desativada.")
        return ResultadoSocial(motivo="fonte desativada")

    chave = carregar_chave()
    if fila:
        with fila.begin() as conn:  # recusa antes de raspar ou ler o dump
            _exigir_fonte_facebook(conn, fonte_id, chave)
    if precisa_raspar:
        logger.info("Executando extração via Playwright...")
        posts = asyncio.run(scrape_facebook(scrolls=scrolls, headless=True))
        if posts is None:
            return ResultadoSocial(motivo="raspagem falhou")
    else:
        posts = json.loads(SOCIAL_DUMP_DOM_FILE.read_text(encoding="utf-8"))

    mensagens = para_mensagens(posts, datetime.now(timezone.utc), fonte_id)
    lote = preparar_mensagens(mensagens, chave, CatalogoNomes.dos_arquivos())
    limpas = [m.model_dump(mode="json") for m in lote.mensagens]

    SOCIAL_PROCESSED_FILE.parent.mkdir(parents=True, exist_ok=True)
    SOCIAL_PROCESSED_FILE.write_text(
        json.dumps(limpas, ensure_ascii=False, indent=4), encoding="utf-8"
    )
    logger.info(f"✅ {len(limpas)} mensagens limpas salvas; descartes: {dict(lote.descartes)}")
    if fila:
        with fila.begin() as conn:
            fonte = _exigir_fonte_facebook(conn, fonte_id, chave)
            contagens = carregar_lote(conn, fonte, lote.mensagens, lote.ids_descartados)
        logger.info(f"✅ Fila de revisão: {dict(contagens)}")
    return ResultadoSocial(limpas[:limit] if limit else limpas)
