"""Regressões fictícias da evidência de preservação, sem depender de Git."""

import os
from pathlib import Path

import pytest

from tests.workspace import (
    ARQUIVOS_EVIDENCIA,
    comparar_inventarios,
    inventariar,
    resumir_inventario,
)


def test_inventario_e_deterministico_e_nao_grava_conteudo(tmp_path: Path):
    (tmp_path / "codigo.py").write_bytes(b"conteudo ficticio")

    inventario = inventariar(tmp_path)

    assert inventario == inventariar(tmp_path)
    assert list(inventario) == ["codigo.py"]
    assert inventario["codigo.py"]["tamanho"] == 17
    assert len(inventario["codigo.py"]["sha256"]) == 64
    assert "conteudo ficticio" not in str(inventario)


def test_comparacao_detecta_alteracao_de_mesmo_tamanho_criacao_e_remocao(
    tmp_path: Path,
):
    alterado = tmp_path / "alterado.py"
    removido = tmp_path / "removido.py"
    alterado.write_bytes(b"antes")
    removido.write_bytes(b"remover")
    antes = inventariar(tmp_path)
    alterado.write_bytes(b"outro")
    removido.unlink()
    (tmp_path / "novo.py").write_bytes(b"novo")

    assert comparar_inventarios(antes, inventariar(tmp_path)) == {
        "criados": ["novo.py"],
        "removidos": ["removido.py"],
        "alterados": ["alterado.py"],
    }


def test_comparacao_sem_mudancas(tmp_path: Path):
    (tmp_path / "codigo.py").write_bytes(b"ficticio")
    antes = inventariar(tmp_path)

    assert comparar_inventarios(antes, inventariar(tmp_path)) == {
        "criados": [], "removidos": [], "alterados": [],
    }


@pytest.mark.parametrize(
    "caminho",
    [
        ".git/objects/objeto",
        ".aws/config",
        ".codex/config.toml",
        "node_modules/pacote/index.js",
        ".venv-equipes-testes/Lib/pacote.py",
        ".venv/Lib/pacote.py",
        "venv/Lib/pacote.py",
        "env/Lib/pacote.py",
        "ENV/Lib/pacote.py",
        "__pycache__/codigo.pyc",
        ".pytest_cache/estado",
        ".expo/estado",
        "dist/index.js",
        "web-build/index.js",
        ".metro-cache/estado",
        ".cache/estado",
        "htmlcov/index.html",
        "pacote.egg-info/PKG-INFO",
        "data-pipeline/tests/.tmp/caso/entrada.txt",
        "data-pipeline/tests/.pytest-tmp/caso/entrada.txt",
        "data-pipeline/data/raw/social/mensagem.json",
        "backend/media/arquivo.bin",
        "backend/staticfiles/arquivo.css",
        "backend/.env",
        "backend/.env.local",
        "data-pipeline/fb_cookies.json",
        "backend/teste-ficticio.sqlite3",
        "backend/teste-ficticio.db",
        "teste.log",
        "teste.pyo",
        "teste.pem",
        "teste.key",
        "data-pipeline/src/extractors/refactor-scraper/entrega/"
        "workspace-ciclo-36-resultado.json",
        "data-pipeline/src/extractors/refactor-scraper/entrega/"
        "workspace-ciclo-37-resultado.json",
    ],
)
def test_inventario_inclui_escopo_antes_excluido(
    tmp_path: Path, caminho: str,
):
    arquivo = tmp_path / caminho
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    arquivo.write_bytes(b"ficticio")

    assert list(inventariar(tmp_path)) == [caminho]


def test_inventario_preserva_exemplos_e_fontes_de_teste(tmp_path: Path):
    caminhos = ["backend/.env.example", "data-pipeline/tests/fixture.csv"]
    for caminho in caminhos:
        arquivo = tmp_path / caminho
        arquivo.parent.mkdir(parents=True, exist_ok=True)
        arquivo.write_bytes(b"ficticio")

    assert list(inventariar(tmp_path)) == caminhos


def test_inventario_nao_ignora_erro_de_leitura(tmp_path: Path, monkeypatch):
    arquivo = tmp_path / "codigo.py"
    arquivo.write_bytes(b"ficticio")
    abrir_original = Path.open

    def abrir(caminho: Path, *args, **kwargs):
        if caminho == arquivo:
            raise PermissionError("leitura negada na fixture")
        return abrir_original(caminho, *args, **kwargs)

    monkeypatch.setattr(Path, "open", abrir)

    with pytest.raises(PermissionError, match="leitura negada na fixture"):
        inventariar(tmp_path)


def test_inventario_so_exclui_as_tres_saidas_exatas_da_medicao(tmp_path: Path):
    for relativo in ARQUIVOS_EVIDENCIA:
        arquivo = tmp_path / relativo
        arquivo.parent.mkdir(parents=True, exist_ok=True)
        arquivo.write_bytes(b"evidencia ficticia")
    outra_pasta = tmp_path / Path(ARQUIVOS_EVIDENCIA[0]).name
    outra_pasta.write_bytes(b"outro arquivo")

    assert list(inventariar(tmp_path)) == [outra_pasta.name]


def test_resumo_nao_expoe_caminhos_conteudos_ou_hashes_individuais(tmp_path: Path):
    (tmp_path / ".env").write_bytes(b"segredo ficticio")
    inventario = inventariar(tmp_path)
    chave = b"chave aleatoria ficticia da sessao"

    resumo = resumir_inventario(inventario, chave)

    assert resumo["arquivos"] == 1
    assert resumo["bytes"] == 16
    assert len(resumo["hmac_sha256_manifesto"]) == 64
    assert ".env" not in str(resumo)
    assert "segredo ficticio" not in str(resumo)
    assert inventario[".env"]["sha256"] not in str(resumo)
    assert chave.decode() not in str(resumo)
    assert resumo == resumir_inventario(inventario, chave)
    assert resumo != resumir_inventario(inventario, b"outra chave ficticia")


def test_resumo_detecta_mudanca_de_mesmo_tamanho_em_segredo(tmp_path: Path):
    arquivo = tmp_path / ".env"
    arquivo.write_bytes(b"antes")
    chave = b"chave ficticia"
    antes = resumir_inventario(inventariar(tmp_path), chave)
    arquivo.write_bytes(b"outro")

    depois = resumir_inventario(inventariar(tmp_path), chave)

    assert antes["arquivos"] == depois["arquivos"]
    assert antes["bytes"] == depois["bytes"]
    assert antes["hmac_sha256_manifesto"] != depois["hmac_sha256_manifesto"]


@pytest.mark.parametrize("diretorio", [False, True])
def test_inventario_recusa_links_sem_omitir_subarvore(
    tmp_path: Path, monkeypatch, diretorio: bool,
):
    link = tmp_path / "link-ficticio"
    if diretorio:
        link.mkdir()
    else:
        link.write_bytes(b"ficticio")
    verificar_original = Path.is_symlink
    monkeypatch.setattr(
        Path, "is_symlink",
        lambda caminho: caminho == link or verificar_original(caminho),
    )

    with pytest.raises(ValueError, match="Link fora do escopo"):
        inventariar(tmp_path)


def test_inventario_integral_nao_ignora_erro_ao_listar_diretorio(
    tmp_path: Path, monkeypatch,
):
    pasta = tmp_path / ".venv-equipes-testes" / "pytest-tmp"
    pasta.mkdir(parents=True)
    listar_original = os.scandir

    def listar(caminho):
        if Path(caminho) == pasta:
            raise PermissionError("acesso negado na fixture")
        return listar_original(caminho)

    monkeypatch.setattr(os, "scandir", listar)

    with pytest.raises(PermissionError, match="acesso negado na fixture"):
        inventariar(tmp_path, integral=True)


def test_checagem_rapida_nao_substitui_inventario_integral(tmp_path: Path):
    (tmp_path / ".env").write_bytes(b"segredo ficticio")

    assert inventariar(tmp_path, integral=False) == {}
    assert list(inventariar(tmp_path, integral=True)) == [".env"]
