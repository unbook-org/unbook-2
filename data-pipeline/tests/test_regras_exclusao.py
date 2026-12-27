"""Regressões offline do verificador das regras de exclusão versionadas."""

from pathlib import Path

import pytest

from tests.regras_exclusao import verificar_exclusao


def _regras(raiz: Path, relativo: str, texto: str) -> None:
    arquivo = raiz / relativo / ".gitignore"
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    arquivo.write_text(texto, encoding="utf-8")


@pytest.mark.parametrize("profundidade", [0, 1, 4])
def test_duplo_asterisco_e_excecao_gitkeep(tmp_path: Path, profundidade: int):
    _regras(tmp_path, "", "data/raw/**\n!data/raw/**/\n!data/raw/**/.gitkeep\n")
    pasta = "data/raw/" + "sub/" * profundidade

    assert verificar_exclusao(tmp_path, pasta + "mensagem.json")
    assert not verificar_exclusao(tmp_path, pasta + ".gitkeep")
    assert not verificar_exclusao(tmp_path, pasta.rstrip("/"), diretorio=True)


def test_pai_excluido_impede_reinclusao(tmp_path: Path):
    _regras(tmp_path, "", "data/\n!data/relato.json\n")
    _regras(tmp_path, "data", "!relato.json\n")

    assert verificar_exclusao(tmp_path, "data/relato.json")


def test_ordem_e_precedencia_do_arquivo_mais_proximo(tmp_path: Path):
    _regras(tmp_path, "", "*.json\n!permitido.json\n*.json\n")
    _regras(tmp_path, "filha", "!permitido.json\n")

    assert verificar_exclusao(tmp_path, "permitido.json")
    assert not verificar_exclusao(tmp_path, "filha/permitido.json")
    assert verificar_exclusao(tmp_path, "filha/outro.json")


def test_ancora_e_asterisco_simples_nao_cruzam_pastas(tmp_path: Path):
    _regras(tmp_path, "", "/segredo.json\nentrada/*.txt\n!entrada/*/\n")

    assert verificar_exclusao(tmp_path, "segredo.json")
    assert not verificar_exclusao(tmp_path, "outra/segredo.json")
    assert verificar_exclusao(tmp_path, "entrada/relato.txt")
    assert not verificar_exclusao(tmp_path, "entrada/sub/relato.txt")


def test_regra_de_diretorio_nao_exclui_arquivo_homonimo(tmp_path: Path):
    _regras(tmp_path, "", "entrada/\n")

    assert not verificar_exclusao(tmp_path, "entrada")
    assert verificar_exclusao(tmp_path, "entrada", diretorio=True)
    assert verificar_exclusao(tmp_path, "entrada/relato.json")


def test_regra_da_raiz_pode_impedir_excecao_do_pipeline(tmp_path: Path):
    _regras(tmp_path, "", "data-pipeline/data/raw/\n")
    _regras(tmp_path, "data-pipeline", "!data/raw/**/.gitkeep\n")

    assert verificar_exclusao(tmp_path, "data-pipeline/data/raw/.gitkeep")


@pytest.mark.parametrize("extensao, ignorado", [("pyc", True), ("pyo", True), ("py", False)])
def test_classe_de_caracteres_nao_exclui_fonte(
    tmp_path: Path, extensao: str, ignorado: bool,
):
    _regras(tmp_path, "", "*.py[cod]\n")

    assert verificar_exclusao(tmp_path, f"sub/modulo.{extensao}") is ignorado


@pytest.mark.parametrize(
    "regra", ["arquivo\\ nome", "arquivo ", "[[:alpha:]].txt", "ab**cd"]
)
def test_sintaxe_nao_suportada_falha_em_vez_de_aprovar(tmp_path: Path, regra: str):
    _regras(tmp_path, "", regra + "\n")

    with pytest.raises(ValueError, match="Regra não suportada"):
        verificar_exclusao(tmp_path, "relato.json")


@pytest.mark.parametrize("caminho", ["/fora", "../fora", "pasta/../fora", "pasta//arquivo"])
def test_recusa_caminho_fora_do_contrato(tmp_path: Path, caminho: str):
    with pytest.raises(ValueError, match="caminho relativo POSIX normalizado"):
        verificar_exclusao(tmp_path, caminho)
