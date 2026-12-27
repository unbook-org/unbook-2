import argparse
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.append(str(BASE_DIR))

from dotenv import load_dotenv

from src.utils.logger import get_logger

logger = get_logger("Orchestrator")


def _importar_para_fila(args: argparse.Namespace) -> None:
    """Importa um arquivo para a fila de revisão. Sai com código 1 em caso de falha."""
    from uuid import UUID

    from sqlalchemy import create_engine
    from sqlalchemy.exc import SQLAlchemyError

    from src.coleta.importacao import importar_arquivo, importar_legacy
    from src.extractors.generico.importador import Mapeamento
    from src.loaders.postgres_loader import get_db_connection
    from src.privacidade.catalogo_nomes import CatalogoNomes
    from src.privacidade.chaves import carregar_chave

    social_sem_rodar = None
    try:
        engine = create_engine(
            "postgresql+psycopg2://",
            creator=lambda: get_db_connection(),
            hide_parameters=True,
        )
        fonte_id, chave = UUID(args.fonte), carregar_chave()
        catalogo = CatalogoNomes.dos_arquivos()
        if args.source == "social":
            from src.extractors.social.run import run_social_pipeline

            resultado = run_social_pipeline(
                scrape=args.scrape_facebook and not args.skip_scrape,
                fila=engine,
                fonte_id=fonte_id,
            )
            social_sem_rodar, contagens = resultado.motivo, {"mensagens": len(resultado)}
        elif args.source == "legacy":
            contagens = importar_legacy(engine, fonte_id, args.arquivo, chave, catalogo)
        else:
            mapa = Mapeamento.model_validate_json(args.mapa.read_text(encoding="utf-8-sig"))
            contagens = importar_arquivo(engine, fonte_id, args.arquivo, mapa, chave, catalogo)
    except SQLAlchemyError as e:
        # A mensagem do banco pode repetir o texto da linha: registrar só o tipo.
        logger.error(f"❌ Falha no banco durante a importação: {type(e).__name__}")
        sys.exit(1)
    except (OSError, ValueError, RuntimeError) as e:
        logger.error(f"❌ Importação com falha: {e}")
        sys.exit(1)
    if social_sem_rodar:
        logger.error(f"❌ Social não rodou: {social_sem_rodar}")
        sys.exit(1)
    logger.info(f"✅ Importação concluída: {dict(contagens)}")


def main():
    parser = argparse.ArgumentParser(
        description="UnBook 2.0 - Data Ingestion, Extraction & Loading Pipeline",
        formatter_class=argparse.RawTextHelpFormatter,
    )
    parser.add_argument(
        "--ide",
        action="store_true",
        help="Abre a interface web (Scraper IDE) para executar e inspecionar os scrappers",
    )
    parser.add_argument(
        "--source",
        choices=["sigaa", "social", "legacy", "generico", "db", "all"],
        default="all",
        help="Fonte de dados a processar (sigaa, social, legacy, generico, db ou all)",
    )
    parser.add_argument("--arquivo", type=Path, help="generico: .csv ou .json; legacy: .csv. Apagado após a carga")
    parser.add_argument("--fonte", help="generico/legacy/social: ID da fonte cadastrada em coleta_fontes")
    parser.add_argument("--mapa", type=Path, help="generico: JSON com o mapeamento de colunas")
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Limite de registros processados para testes rápidos.",
    )
    parser.add_argument(
        "--scrape-facebook",
        action="store_true",
        help="Força nova raspagem no Facebook via Playwright",
    )
    parser.add_argument(
        "--scrape-sigaa",
        action="store_true",
        help="Força execução da Spider Scrapy para enriquecer docentes do SIGAA",
    )
    parser.add_argument(
        "--scrape-classes",
        action="store_true",
        help="Força raspagem Selenium de turmas abertas de todos os departamentos no SIGAA",
    )
    parser.add_argument(
        "--limit-depts",
        type=int,
        default=None,
        help="Limite de departamentos a consultar na raspagem de turmas do SIGAA (para testes)",
    )
    parser.add_argument(
        "--skip-scrape",
        action="store_true",
        help="Pula requisições de rede e executa higienização, normalização e carga",
    )
    parser.add_argument(
        "--load-db",
        action="store_true",
        help="Popula os dados processados no banco de dados (PostgreSQL/SQLite)",
    )
    parser.add_argument(
        "--target",
        choices=["auto", "local", "supabase"],
        default=None,
        help="Alvo do banco de dados (local, supabase ou auto; sobrescreve DB_TARGET do .env)",
    )

    args = parser.parse_args()
    # COLETA_HMAC_KEY pode vir do .env; variáveis já definidas no ambiente têm prioridade.
    load_dotenv(BASE_DIR / ".env")
    load_dotenv(BASE_DIR.parent / ".env")

    if args.target:
        os.environ["DB_TARGET"] = args.target

    if args.ide:
        from ide import start_ide
        start_ide()
        return

    if args.source == "generico":
        if not (args.arquivo and args.fonte and args.mapa):
            parser.error("--source generico exige --arquivo, --fonte e --mapa")
        _importar_para_fila(args)
        return

    # Sem --fonte, o social só gera o JSON limpo.
    if args.source == "social" and args.fonte:
        _importar_para_fila(args)
        return

    # Sem --fonte, o legacy continua só gerando o JSON processado.
    if args.source == "legacy" and (args.fonte or args.arquivo):
        if not (args.arquivo and args.fonte):
            parser.error("--source legacy com fila de revisão exige --arquivo e --fonte")
        _importar_para_fila(args)
        return

    logger.info("=========================================")
    logger.info(" INICIANDO UNBOOK 2.0 DATA PIPELINE    ")
    logger.info("=========================================")

    # 1. Pipeline SIGAA
    if args.source in ["sigaa", "all"]:
        logger.info("🎓 [SQUAD SIGAA] Inicializando módulo de extração oficial...")

        if args.limit:
            logger.warning(f"MODO DE TESTE ATIVADO: A extração será limitada a {args.limit} registros.")

        try:
            from src.extractors.sigaa.run import run_sigaa_pipeline

            # Executa spider se requisitado explicitamente ou se não for skip-scrape
            should_scrape = args.scrape_sigaa and not args.skip_scrape
            should_scrape_classes = args.scrape_classes and not args.skip_scrape
            out_sigaa = run_sigaa_pipeline(
                limit=args.limit,
                scrape=should_scrape,
                scrape_classes=should_scrape_classes,
                limit_depts=args.limit_depts,
            )
            logger.info(f"✅ SIGAA finalizado com sucesso! Dados unificados em {out_sigaa.name}")
        except Exception as e:
            logger.error(f"❌ Falha crítica no módulo SIGAA: {e}")

    # 2. Pipeline Social (Facebook Feed)
    if args.source in ["social", "all"]:
        logger.info("💬 [SQUAD SOCIAL] Inicializando processamento de relatos...")
        try:
            from src.extractors.social.run import run_social_pipeline

            should_scrape = args.scrape_facebook and not args.skip_scrape
            out_social = run_social_pipeline(scrape=should_scrape, limit=args.limit)
            logger.info(f"✅ Social processado com sucesso! {len(out_social)} mensagens limpas.")
        except Exception as e:
            logger.error(f"❌ Falha no módulo Social: {e}")

    # 3. Pipeline Legacy (formulário / UnBook 1.0)
    if args.source in ["legacy", "all"]:
        logger.info("📦 [SQUAD LEGACY] Processando avaliações históricas...")
        try:
            from src.extractors.legacy.run import run_legacy_pipeline

            out_legacy = run_legacy_pipeline(limit=args.limit)
            logger.info(f"✅ Legacy finalizado! {len(out_legacy)} avaliações válidas.")
        except Exception as e:
            logger.error(f"❌ Falha no módulo Legacy: {e}")

    # 4. Ingestão no Banco de Dados (PostgreSQL / SQLite)
    if args.source == "db" or args.load_db:
        logger.info("🚚 [LOADER] Ingestão de dados no banco central...")
        try:
            from src.loaders.postgres_loader import run_loader

            stats = run_loader(limit=args.limit)
            logger.info(f"✅ Banco populado com sucesso: {stats}")
        except Exception as e:
            logger.error(f"❌ Falha crítica na carga do banco: {e}")

    logger.info("🏁 Pipeline global concluído!")


if __name__ == "__main__":
    main()
