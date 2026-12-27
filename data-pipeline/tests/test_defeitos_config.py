"""Defeitos 6 e 7: configuração do Scrapy e modelo do Gemini."""

import re
import runpy
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]


def test_scrapy_respeita_robots_e_limita_concorrencia():
    config = runpy.run_path(
        str(RAIZ / "data-pipeline/src/extractors/sigaa/scrapy_app/settings.py")
    )

    assert config["ROBOTSTXT_OBEY"] is True
    assert 1 <= config["CONCURRENT_REQUESTS"] <= 2
    assert 1 <= config["CONCURRENT_REQUESTS_PER_DOMAIN"] <= 2
    assert config["AUTOTHROTTLE_ENABLED"] is True
    assert config["DOWNLOAD_DELAY"] > 0
    assert 429 in config["RETRY_HTTP_CODES"]


def test_modelo_gemini_vem_do_ambiente():
    comando = (
        RAIZ / "backend/apps/catalog/management/commands/enrich_materias_ai.py"
    ).read_text(encoding="utf-8")
    dependencias = (RAIZ / "backend/requirements.txt").read_text(encoding="utf-8")

    assert not re.search(r"gemini-\d", comando)
    assert 'os.environ.get("GEMINI_MODEL")' in comando
    assert "model=modelo" in comando
    assert "google-genai" in dependencias
