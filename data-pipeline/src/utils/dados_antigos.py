"""Localiza arquivos antigos com possível dado pessoal. Não apaga nem altera nada.

Uso, a partir de data-pipeline/: python -m src.utils.dados_antigos
"""

import csv
import json
from pathlib import Path

from src.utils.paths import DATA_DIR

_PADROES = (
    "raw/social/facebook_dump_dom.json",
    "processed/social_parsed.json",
    "processed/legacy_reviews.json",
    "raw/legacy/*.csv",
)


def _contar(caminho: Path) -> int | None:
    try:
        with open(caminho, encoding="utf-8-sig", newline="") as arquivo:
            if caminho.suffix == ".csv":
                return sum(1 for _ in csv.DictReader(arquivo))
            registros = json.load(arquivo)
    except (OSError, ValueError, csv.Error):
        return None
    if caminho.name == "social_parsed.json" and not any(
        "post_author" in r or "author" in r for r in registros
    ):
        return 0  # formato novo, já limpo
    return len(registros)


def localizar(data_dir: Path = DATA_DIR) -> list[tuple[Path, int, int | None]]:
    """(caminho, bytes, registros) de cada arquivo suspeito; registros None se ilegível."""
    achados = []
    for padrao in _PADROES:
        for caminho in sorted(data_dir.glob(padrao)):
            registros = _contar(caminho)
            if registros != 0:
                achados.append((caminho, caminho.stat().st_size, registros))
    return achados


def main() -> None:
    achados = localizar()
    for caminho, tamanho, registros in achados:
        print(f"{caminho}\t{tamanho} bytes\t{'ilegível' if registros is None else registros} registros")
    print(f"{len(achados)} arquivo(s) com possível dado pessoal. Nada foi apagado.")


if __name__ == "__main__":
    main()
