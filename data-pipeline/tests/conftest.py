import json
import secrets
import shutil
import sys
import uuid
from collections.abc import Iterator
from datetime import datetime, timezone
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def pytest_addoption(parser: pytest.Parser) -> None:
    """Habilita a auditoria integral sem impedir testes unitários isolados."""
    parser.addoption(
        "--workspace-integral", action="store_true", default=False,
        help="Compara todos os arquivos, incluindo dados, segredos e dependências",
    )


def _gravar_evidencia(caminho: Path, conteudo: dict) -> None:
    caminho.write_text(
        json.dumps(conteudo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    assert json.loads(caminho.read_text(encoding="utf-8")) == conteudo


@pytest.fixture(scope="session", autouse=True)
def _preservar_conteudo_do_workspace(request: pytest.FixtureRequest) -> Iterator[None]:
    """Compara conteúdo antes/depois da suíte e deixa evidência sem exigir Git."""
    # Só nesta sessão: não alterar os caches que também serão comparados.
    cache_anterior = sys.dont_write_bytecode
    sys.dont_write_bytecode = True
    request.addfinalizer(lambda: setattr(sys, "dont_write_bytecode", cache_anterior))

    from tests.workspace import (
        ARQUIVOS_EVIDENCIA,
        CAMINHOS_EXCLUIDOS,
        DIRETORIOS_EXCLUIDOS,
        SUFIXOS_EXCLUIDOS,
        comparar_inventarios,
        inventariar,
        resumir_inventario,
    )

    raiz = ROOT.parent
    saida_antes, saida_depois, saida_resultado = (
        raiz / caminho for caminho in ARQUIVOS_EVIDENCIA
    )
    chave_da_sessao = secrets.token_bytes(32)
    integral = request.config.getoption("--workspace-integral")
    inicio = datetime.now(timezone.utc).isoformat()
    antes = inventariar(raiz, integral=integral)
    resumo_antes = resumir_inventario(antes, chave_da_sessao)
    _gravar_evidencia(saida_antes, resumo_antes)
    yield
    depois = inventariar(raiz, integral=integral)
    diferencas = comparar_inventarios(antes, depois)
    resumo_depois = resumir_inventario(depois, chave_da_sessao)
    contagens = {tipo: len(caminhos) for tipo, caminhos in diferencas.items()}
    resultado = {
        "inicio": inicio,
        "fim": datetime.now(timezone.utc).isoformat(),
        "argumentos_pytest": list(request.config.invocation_params.args),
        "arquivos_antes": len(antes),
        "arquivos_depois": len(depois),
        "diferencas_contagens": contagens,
        "preservado": not any(contagens.values()) and resumo_antes == resumo_depois,
        "integral": integral,
        "escopo": (
            "Todos os arquivos regulares do workspace, inclusive os antes excluídos"
            if integral else "Somente código; preservação integral NÃO VERIFICADA"
        ),
        "exclusoes": {
            "saidas_da_medicao": list(ARQUIVOS_EVIDENCIA),
            "diretorios": [] if integral else sorted(DIRETORIOS_EXCLUIDOS),
            "caminhos": [] if integral else sorted(CAMINHOS_EXCLUIDOS),
            "sufixos": [] if integral else sorted(SUFIXOS_EXCLUIDOS),
            "outros": [] if integral else [
                ".pytest-tmp*", "*.egg-info", "fb_cookies.json",
                ".env* (exceto .env.example)",
            ],
        },
        "validacao_saidas": "JSON relido e comparado após cada gravação",
        "privacidade": "Somente agregados; chave aleatória da sessão não persistida",
    }
    _gravar_evidencia(saida_depois, resumo_depois)
    _gravar_evidencia(saida_resultado, resultado)
    assert resultado["preservado"], f"Workspace alterado durante os testes: {contagens}"


@pytest.fixture(autouse=True)
def _dados_ficticios(monkeypatch):
    """Toda fixture da suíte é fictícia; o teste da trava remove a variável."""
    monkeypatch.setenv("COLETA_DADOS_FICTICIOS", "true")


@pytest.fixture
def tmp_path():
    """Temporário dentro do workspace, um por teste.

    O tmp_path do pytest cria pastas com modo 0o700, que no Windows (Python 3.13+)
    restringe o acesso ao usuário criador, e reaproveita o --basetemp entre execuções.
    Outra conta (sandbox) recebia PermissionError. Aqui a pasta herda a permissão do pai.
    """
    pasta = ROOT / "tests" / ".tmp" / uuid.uuid4().hex
    pasta.mkdir(parents=True)
    yield pasta
    shutil.rmtree(pasta, ignore_errors=True)
