import asyncio
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock

import pytest

from src.extractors.social import scraper, volume


@pytest.fixture
def log_volume(monkeypatch, tmp_path: Path):
    monkeypatch.setattr(volume, "SOCIAL_VOLUME_FILE", tmp_path / "volume.json")
    log = MagicMock()
    monkeypatch.setattr(volume, "logger", log)
    return log


def test_volume_alerta_na_queda_e_mantem_a_referencia(log_volume):
    assert not volume.alertar_volume(10, 50)
    assert not volume.alertar_volume(5, 50)  # metade ainda é normal
    assert volume.alertar_volume(2, 50)
    assert volume.alertar_volume(2, 50)  # não vira a nova referência
    assert not volume.alertar_volume(2, 3)  # outra quantidade de rolagens
    assert log_volume.warning.call_count == 2


def test_volume_zero_alerta_sem_referencia(log_volume):
    assert volume.alertar_volume(0, 50)
    assert not volume.SOCIAL_VOLUME_FILE.exists()


def test_referencia_corrompida_e_recriada(log_volume):
    volume.SOCIAL_VOLUME_FILE.write_text("[1", encoding="utf-8")

    assert not volume.alertar_volume(4, 50)
    assert not volume.alertar_volume(4, 50)
    log_volume.warning.assert_called_once()


def test_falha_de_seletor_gera_alerta_sem_texto_do_post(log_volume, monkeypatch, tmp_path: Path):
    cookies = tmp_path / "cookies.json"
    cookies.write_text("[]", encoding="utf-8")
    monkeypatch.setattr(scraper, "SOCIAL_COOKIES_FILE", cookies)
    log = MagicMock()
    monkeypatch.setattr(scraper, "logger", log)

    post = AsyncMock()
    post.get_attribute.return_value = "1"
    post.evaluate.side_effect = RuntimeError("texto pessoal ficticio")
    page = AsyncMock()
    page.locator = MagicMock()
    page.locator.return_value.all = AsyncMock(return_value=[post])
    playwright = AsyncMock()
    browser = playwright.chromium.launch.return_value
    browser.new_context.return_value.new_page.return_value = page
    gerente = MagicMock()
    gerente.return_value.__aenter__.return_value = playwright
    monkeypatch.setattr(scraper, "async_playwright", gerente)

    assert asyncio.run(scraper.scrape_facebook(scrolls=2)) == []

    avisos = [chamada.args[0] for chamada in log.warning.call_args_list]
    assert avisos == ["ALERTA: falha de seletor em 1 posts: ['RuntimeError']"]
    log_volume.warning.assert_called_once()  # zero posts também alerta
