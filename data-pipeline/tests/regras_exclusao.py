"""Verificação sem Git da sintaxe de .gitignore usada neste repositório.

Não substitui o Git para arquivos já rastreados, configurações globais ou
.git/info/exclude. Regras com escapes ou espaços finais são recusadas.
"""

from dataclasses import dataclass
from fnmatch import fnmatchcase
from pathlib import Path, PurePosixPath


@dataclass(frozen=True)
class _Regra:
    partes: tuple[str, ...]
    ancorada: bool
    diretorio: bool
    negar: bool


def _ler_regras(caminho: Path) -> list[_Regra]:
    if not caminho.exists():
        return []
    regras = []
    for numero, linha in enumerate(caminho.read_text(encoding="utf-8").splitlines(), 1):
        if not linha or linha.startswith("#"):
            continue
        if (
            "\\" in linha or linha != linha.rstrip()
            or any(marcador in linha for marcador in ("[[:", "[[.", "[[=", "[^"))
        ):
            raise ValueError(f"Regra não suportada: {caminho}:{numero}")
        negar = linha.startswith("!")
        padrao = linha[1:] if negar else linha
        diretorio = padrao.endswith("/")
        padrao = padrao.removesuffix("/")
        ancorada = "/" in padrao
        partes = tuple(padrao.removeprefix("/").split("/"))
        if not all(partes) or any("**" in parte and parte != "**" for parte in partes):
            raise ValueError(f"Regra não suportada: {caminho}:{numero}")
        regras.append(_Regra(partes, ancorada, diretorio, negar))
    return regras


def _corresponde(padrao: tuple[str, ...], partes: tuple[str, ...]) -> bool:
    if not padrao:
        return not partes
    if padrao[0] == "**":
        # Um ** final exige conteúdo abaixo do diretório anterior.
        if len(padrao) == 1:
            return bool(partes)
        return any(_corresponde(padrao[1:], partes[i:]) for i in range(len(partes) + 1))
    return bool(partes) and fnmatchcase(partes[0], padrao[0]) and _corresponde(
        padrao[1:], partes[1:]
    )


def verificar_exclusao(raiz: Path, relativo: str, *, diretorio: bool = False) -> bool:
    """Aplica regras versionadas por escopo, ordem e exclusão de diretórios pais.

    O caminho deve ser relativo, POSIX e normalizado. Todo .gitignore ancestral
    é lido, sem acessar o conteúdo dos arquivos verificados. Sintaxe fora do
    subconjunto suportado causa erro, nunca aprovação silenciosa.
    """
    caminho = PurePosixPath(relativo)
    if caminho.is_absolute() or ".." in caminho.parts or caminho.as_posix() != relativo:
        raise ValueError("Informe um caminho relativo POSIX normalizado")
    escopos: list[tuple[tuple[str, ...], list[_Regra]]] = []
    for indice in range(len(caminho.parts)):
        base = caminho.parts[:indice]
        escopos.append((base, _ler_regras(raiz.joinpath(*base, ".gitignore"))))
        partes = caminho.parts[:indice + 1]
        eh_diretorio = indice < len(caminho.parts) - 1 or diretorio
        ignorado = False
        for prefixo, regras in escopos:
            locais = partes[len(prefixo):]
            for regra in regras:
                if regra.diretorio and not eh_diretorio:
                    continue
                corresponde = (
                    _corresponde(regra.partes, locais) if regra.ancorada
                    else fnmatchcase(locais[-1], regra.partes[0])
                )
                if corresponde:
                    ignorado = not regra.negar
        if ignorado:
            # O Git não permite reincluir um arquivo cujo pai esteja excluído.
            return True
    return False
