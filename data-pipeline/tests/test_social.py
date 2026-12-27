import json
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import AsyncMock

import pytest
from sqlalchemy import create_engine

from src.coleta.fontes import FonteNaoAutorizadaError
from src.extractors.social import parser as social_parser
from src.extractors.social import run as social_run
from src.loaders.coleta_loader import FONTES, MENSAGENS, METADATA, OPINIOES
from src.privacidade.chaves import ChaveAusenteError

CHAVE = "chave-ficticia-de-teste-com-32-bytes-ou-mais"

POSTS = [
    {
        "id": "111",
        "author": "Joana Ficticia Pereira",
        "question": "Alguém fez MAT0025? Me chama em joana@exemplo.com ou (61) 99999-1234",
        "replies": [
            {
                "id": "222",
                "meta": "Comentário de Carlos Inventado há 3 sem",
                "raw_text": "Carlos Inventado\nJoana, fiz em 2024.1. CPF 123.456.789-09, "
                "matrícula 200012345, @carlos.x https://facebook.com/carlos.x\n3 sem",
            },
            {
                "meta": "Comentário de Bia Teste",
                "raw_text": "Bia Teste\nA prova é pesada mas justa",
            },
        ],
    }
]

PROIBIDOS = [
    "Joana",
    "Carlos",
    "Bia Teste",
    "exemplo.com",
    "99999-1234",
    "123.456.789-09",
    "200012345",
    "carlos.x",
    "facebook.com",
]


@pytest.fixture
def social(monkeypatch, tmp_path: Path):
    """Aponta os arquivos do social para a pasta temporária e isola o ambiente."""
    dump = tmp_path / "dump.json"
    saida = tmp_path / "parsed.json"
    monkeypatch.setattr(social_run, "SOCIAL_DUMP_DOM_FILE", dump)
    monkeypatch.setattr(social_run, "SOCIAL_PROCESSED_FILE", saida, raising=False)
    for nome in ("COLETA_HMAC_KEY", "COLETA_FACEBOOK_ATIVO", "ANONYMOUS_SALT"):
        monkeypatch.delenv(nome, raising=False)
    raspador = AsyncMock(return_value=POSTS)
    monkeypatch.setattr(social_run, "scrape_facebook", raspador)
    return dump, saida, raspador


def test_raspagem_ativada_executa_o_raspador(social, monkeypatch, tmp_path: Path):
    """Defeito 1: asyncio.run era chamado sem importar asyncio."""
    _, _, raspador = social
    monkeypatch.setenv("COLETA_FACEBOOK_ATIVO", "1")
    monkeypatch.setenv("COLETA_HMAC_KEY", CHAVE)

    mensagens = social_run.run_social_pipeline(scrape=True)

    raspador.assert_awaited_once()
    assert len(mensagens) == 3
    assert [arquivo.name for arquivo in tmp_path.iterdir()] == ["parsed.json"]


@pytest.mark.parametrize("raspar", [False, True])
def test_facebook_desligado_por_padrao(social, raspar):
    _, saida, raspador = social

    resultado = social_run.run_social_pipeline(scrape=raspar)

    assert resultado == []
    assert resultado.motivo == "fonte desativada"
    raspador.assert_not_called()
    assert not saida.exists()


def test_sem_chave_falha_antes_de_ler_a_entrada(social, tmp_path: Path):
    dump, saida, _ = social
    dump.write_text("isto não é JSON", encoding="utf-8")

    with pytest.raises(ChaveAusenteError):
        social_run.run_social_pipeline()

    assert not saida.exists()


def test_nenhum_dado_pessoal_na_saida(social, monkeypatch):
    dump, saida, _ = social
    dump.write_text(json.dumps(POSTS), encoding="utf-8")
    monkeypatch.setenv("COLETA_HMAC_KEY", CHAVE)

    social_run.run_social_pipeline()

    gravado = saida.read_text(encoding="utf-8")
    for proibido in PROIBIDOS:
        assert proibido not in gravado
    assert "MAT0025" in gravado
    assert "2024.1" in gravado


def test_id_externo_e_data_aproximada():
    agora = datetime(2026, 3, 1, tzinfo=timezone.utc)

    pergunta, resposta, sem_data = social_parser.para_mensagens(POSTS, agora)

    assert pergunta.id_externo == "111"
    assert resposta.id_externo == "222"
    assert resposta.id_externo_pai == "111"
    assert resposta.publicado_em == agora - timedelta(weeks=3)
    assert resposta.precisao_data == "aproximada"
    assert sem_data.id_externo
    assert sem_data.publicado_em is None
    assert sem_data.precisao_data == "desconhecida"


def test_id_derivado_nao_muda_entre_coletas():
    antes = social_parser.para_mensagens(POSTS, datetime(2026, 3, 1, tzinfo=timezone.utc))
    depois = social_parser.para_mensagens(POSTS, datetime(2026, 4, 1, tzinfo=timezone.utc))

    assert [m.id_externo for m in antes] == [m.id_externo for m in depois]


def test_link_e_data_absoluta_quando_a_fonte_fornece():
    primeira, segunda = POSTS[0]["replies"]
    post = {
        **POSTS[0],
        "url": "https://exemplo.invalid/posts/111",
        "published_at": "2025-09-10T12:00:00.000Z",
        "replies": [
            {
                **primeira,
                "url": "https://exemplo.invalid/posts/111?comment_id=222",
                "published_at": "2025-09-11T08:30:00-03:00",
            },
            {**segunda, "published_at": "2025-09-11T08:30:00"},
        ],
    }
    agora = datetime(2026, 3, 1, tzinfo=timezone.utc)

    pergunta, resposta, sem_fuso = social_parser.para_mensagens([post], agora)

    assert pergunta.link == "https://exemplo.invalid/posts/111"
    assert pergunta.publicado_em == datetime(2025, 9, 10, 12, tzinfo=timezone.utc)
    assert resposta.link.endswith("comment_id=222")
    assert resposta.publicado_em == datetime(2025, 9, 11, 11, 30, tzinfo=timezone.utc)
    assert pergunta.precisao_data == resposta.precisao_data == "exata"
    assert (sem_fuso.link, sem_fuso.publicado_em) == (None, None)
    assert sem_fuso.precisao_data == "desconhecida"


@pytest.fixture
def fila():
    motor = create_engine("sqlite://")
    METADATA.create_all(motor)
    yield motor
    motor.dispose()


def _fonte(engine, plataforma="facebook", ativa=True):
    fonte_id = uuid.uuid4()
    with engine.begin() as conn:
        conn.execute(
            FONTES.insert().values(
                id=fonte_id,
                plataforma=plataforma,
                identificador="ficticia",
                metodo="raspagem",
                autorizado_por="Responsavel Ficticio",
                autorizado_em=date(2026, 1, 1),
                autorizacao_referencia="ata-ficticia",
                retencao_texto_dias=90,
                retencao_derivados_dias=180,
                ativa=ativa,
                criada_em=datetime(2026, 1, 1, tzinfo=timezone.utc),
            )
        )
    return fonte_id


def test_social_vai_para_a_fila_em_revisao_sem_duplicar(social, fila, monkeypatch):
    dump, saida, _ = social
    post = {**POSTS[0], "url": "https://exemplo.invalid/posts/111"}
    dump.write_text(json.dumps([post]), encoding="utf-8")
    monkeypatch.setenv("COLETA_HMAC_KEY", CHAVE)
    fonte = _fonte(fila)

    social_run.run_social_pipeline(fila=fila, fonte_id=fonte)
    social_run.run_social_pipeline(fila=fila, fonte_id=fonte)

    with fila.connect() as conn:
        mensagens = conn.execute(MENSAGENS.select()).mappings().all()
        opinioes = conn.execute(OPINIOES.select()).mappings().all()
    assert len(mensagens) == len(opinioes) == 3
    assert {o["status_moderacao"] for o in opinioes} == {"em_revisao"}
    gravado = str([dict(m) for m in mensagens]) + saida.read_text(encoding="utf-8")
    for proibido in [*PROIBIDOS, "exemplo.invalid"]:
        assert proibido not in gravado


@pytest.mark.parametrize("campos", [{"ativa": False}, {"plataforma": "generico"}])
def test_social_sem_autorizacao_nao_raspa_nem_grava(social, fila, monkeypatch, campos):
    _, saida, raspador = social
    monkeypatch.setenv("COLETA_FACEBOOK_ATIVO", "1")
    monkeypatch.setenv("COLETA_HMAC_KEY", CHAVE)
    fonte = _fonte(fila, **campos)

    with pytest.raises(FonteNaoAutorizadaError):
        social_run.run_social_pipeline(scrape=True, fila=fila, fonte_id=fonte)

    raspador.assert_not_called()
    assert not saida.exists()


def test_scraper_sem_ocultacao_de_automacao():
    fonte = Path(social_run.__file__).with_name("scraper.py").read_text(encoding="utf-8")

    for proibido in ("AutomationControlled", "webdriver", "user_agent", "json.dump"):
        assert proibido not in fonte
