"""Temporário: só prepara a .venv-equipes-testes. Não entra em commit."""

from pathlib import Path

from setuptools import setup


def _requisitos(caminho: str) -> list[str]:
    linhas = Path(caminho).read_text(encoding="utf-8-sig").splitlines()
    return [linha.strip() for linha in linhas if linha.strip() and not linha.startswith("#")]


setup(
    name="unbook-venv-testes",
    version="0",
    packages=[],
    py_modules=[],
    extras_require={
        "test": _requisitos("data-pipeline/requirements.txt")
        + _requisitos("backend/requirements.txt")
    },
)
