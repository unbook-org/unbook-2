"""Inventário de conteúdo para QA sem dependência do executável Git."""

import hashlib
import hmac
import json
import os
from pathlib import Path
from typing import TypedDict

PASTA_EVIDENCIAS = "data-pipeline/src/extractors/refactor-scraper/entrega/"
ARQUIVOS_EVIDENCIA = tuple(
    PASTA_EVIDENCIAS + f"workspace-ciclo-38-{etapa}.json"
    for etapa in ("antes", "depois", "resultado")
)
# Escopo anterior, usado somente pela checagem rápida da suíte. Não comprova
# preservação integral; essa auditoria é solicitada com --workspace-integral.
DIRETORIOS_EXCLUIDOS = frozenset({
    ".git", ".aws", ".codex", ".venv-equipes-testes", ".venv", "venv",
    "env", "ENV", "node_modules", "__pycache__", ".pytest_cache", ".tmp",
    ".expo", "dist", "web-build", ".metro-cache", ".cache", "htmlcov",
})
CAMINHOS_EXCLUIDOS = frozenset({
    "data-pipeline/data", "backend/media", "backend/staticfiles",
})
SUFIXOS_EXCLUIDOS = frozenset({
    ".pyc", ".pyo", ".log", ".sqlite3", ".db", ".pem", ".key",
})


class ImpressaoArquivo(TypedDict):
    """Metadados de integridade; nunca contém o conteúdo do arquivo."""

    tamanho: int
    sha256: str


Inventario = dict[str, ImpressaoArquivo]


def _falhar_ao_listar(erro: OSError) -> None:
    raise erro


def _excluido_do_codigo(relativo: Path) -> bool:
    nome = relativo.name
    return (
        nome in DIRETORIOS_EXCLUIDOS
        or relativo.as_posix() in CAMINHOS_EXCLUIDOS
        or nome.startswith(".pytest-tmp")
        or nome.endswith(".egg-info")
        or nome == "fb_cookies.json"
        or (nome.startswith(".env") and nome != ".env.example")
        or relativo.suffix in SUFIXOS_EXCLUIDOS
    )


def inventariar(raiz: Path, *, integral: bool = True) -> Inventario:
    """Compara todos os arquivos, salvo as três saídas desta própria medição.

    Dados locais, segredos, dependências e caches também são lidos. O inventário
    fica em memória; use ``resumir_inventario`` para persistir apenas agregados.
    Erros de acesso e links interrompem a medição, sem reduzir seu escopo.
    ``integral=False`` mantém apenas a checagem rápida anterior de código.
    """
    inventario: Inventario = {}
    for pasta, diretorios, arquivos in os.walk(raiz, onerror=_falhar_ao_listar):
        diretorio = Path(pasta)
        diretorios[:] = [
            nome for nome in sorted(diretorios)
            if integral or not _excluido_do_codigo(
                (diretorio / nome).relative_to(raiz)
            )
        ]
        for nome in [*diretorios, *arquivos]:
            caminho = diretorio / nome
            if not integral and _excluido_do_codigo(caminho.relative_to(raiz)):
                continue
            if caminho.is_symlink() or caminho.is_junction():
                raise ValueError(f"Link fora do escopo verificável: {caminho}")
        for nome in sorted(arquivos):
            caminho = diretorio / nome
            relativo = caminho.relative_to(raiz)
            if not integral and _excluido_do_codigo(relativo):
                continue
            if relativo.as_posix() in ARQUIVOS_EVIDENCIA:
                continue
            with caminho.open("rb") as arquivo:
                resumo = hashlib.file_digest(arquivo, "sha256").hexdigest()
                tamanho = os.fstat(arquivo.fileno()).st_size
            inventario[relativo.as_posix()] = {"tamanho": tamanho, "sha256": resumo}
    return dict(sorted(inventario.items()))


def resumir_inventario(inventario: Inventario, chave: bytes) -> dict[str, int | str]:
    """Agrega integridade sem expor caminhos ou hashes individuais de segredos.

    A chave aleatória é exclusiva da sessão de teste e nunca é persistida.
    Dois resumos só são comparáveis quando calculados com a mesma chave.
    """
    manifesto = json.dumps(
        inventario, sort_keys=True, ensure_ascii=False, separators=(",", ":")
    ).encode("utf-8")
    return {
        "arquivos": len(inventario),
        "bytes": sum(arquivo["tamanho"] for arquivo in inventario.values()),
        "hmac_sha256_manifesto": hmac.digest(chave, manifesto, "sha256").hex(),
    }


def comparar_inventarios(antes: Inventario, depois: Inventario) -> dict[str, list[str]]:
    """Lista inclusões, exclusões e mudanças de conteúdo entre dois retratos."""
    return {
        "criados": sorted(depois.keys() - antes.keys()),
        "removidos": sorted(antes.keys() - depois.keys()),
        "alterados": sorted(
            nome for nome in antes.keys() & depois.keys()
            if antes[nome] != depois[nome]
        ),
    }
