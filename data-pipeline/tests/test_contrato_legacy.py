"""Critério 18: a saída do parser legacy e o ReviewContract não podem divergir."""

from pathlib import Path

import pytest

from src.contratos.legacy import NotaLegacy, ReviewContract
from src.extractors.legacy.parser import parse_reviews
from tests.test_legacy_parser import _valid_row, _write_csv

DOCUMENTO = Path(__file__).resolve().parents[2] / "docs" / "pipeline" / "contracts.md"


@pytest.mark.parametrize(
    "respostas",
    [
        {},
        {
            "Recomendaria para outro aluno?": "Depende",
            "Como foi? (opcional)": "❌ Tranquei",
            "Semestre que cursou? 2024/2, etc": "",
            "Didática do professor em uma escala de 0 a 10?": "",
            "Nível de dificuldade da disciplina?": "",
            "Campus que cursou a disciplina?": "",
            "Disciplina (ou código)": "Química geral",
        },
    ],
)
def test_saida_do_parser_cumpre_o_contrato(tmp_path: Path, respostas):
    caminho = _write_csv(tmp_path / "avaliacoes.csv", [_valid_row(**respostas)])

    [registro] = parse_reviews(caminho)

    ReviewContract.model_validate(registro)
    assert set(registro) == set(ReviewContract.model_fields)
    assert set(registro["rating"]) == set(NotaLegacy.model_fields)


def test_documento_lista_todos_os_campos():
    documento = DOCUMENTO.read_text(encoding="utf-8")

    for campo in (*ReviewContract.model_fields, *NotaLegacy.model_fields):
        assert f"    {campo}: " in documento, campo
