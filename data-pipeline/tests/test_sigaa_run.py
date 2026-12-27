from pathlib import Path

import pytest

from src.extractors.sigaa import run as sigaa_run
from src.extractors.sigaa.scrapy_app import settings


def test_somente_turmas_devolve_arquivo_de_turmas(monkeypatch):
    """Defeito 2: SIGAA_CLASSES_PROCESSED_FILE era usado sem import."""
    monkeypatch.setattr(
        "src.extractors.sigaa.seed.get_classes.scrape_sigaa_classes", lambda **_: None
    )
    monkeypatch.setattr(sigaa_run, "run_classes_cleaner", lambda: None)

    destino = sigaa_run.run_sigaa_pipeline(scrape=False, scrape_classes=True)

    assert destino.name == "sigaa_turmas.json"


def test_seed_que_nao_e_criada_para_apos_uma_tentativa(monkeypatch, tmp_path: Path):
    tentativas = []

    def gerar_sem_sucesso():
        tentativas.append(1)
        if len(tentativas) > 1:
            pytest.fail("o SIGAA tentou gerar a seed mais de uma vez")
        return False

    monkeypatch.setattr(sigaa_run, "generate_seed_professores", gerar_sem_sucesso)
    monkeypatch.chdir(tmp_path)

    with pytest.raises(RuntimeError, match="seed"):
        sigaa_run.run_sigaa_pipeline(scrape=True)


@pytest.mark.parametrize("limite", [None, 1, 100])
def test_scrapy_respeita_o_servidor(limite):
    configuracao = sigaa_run.montar_settings(limite)

    assert configuracao["ROBOTSTXT_OBEY"] is True
    assert configuracao["CONCURRENT_REQUESTS_PER_DOMAIN"] <= 2
    assert configuracao["CONCURRENT_REQUESTS"] <= 2
    assert configuracao["AUTOTHROTTLE_ENABLED"] is True
    assert configuracao["RETRY_TIMES"] == 2
    assert {429, 503} <= set(configuracao["RETRY_HTTP_CODES"])
    assert settings.ROBOTSTXT_OBEY is True
    assert settings.CONCURRENT_REQUESTS_PER_DOMAIN <= 2
    assert settings.AUTOTHROTTLE_ENABLED is True
