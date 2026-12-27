"""Nomes do SIGAA, para distinguir professor e termo acadêmico de estudante."""

import json
import os
import re
import unicodedata
from collections.abc import Iterable
from pathlib import Path

from src.utils.paths import SIGAA_CLASSES_PROCESSED_FILE, SIGAA_PROCESSED_FILE


def normalizar(texto: str) -> str:
    """Minúsculas, sem acento e com espaços simples."""
    decomposto = unicodedata.normalize("NFKD", texto)
    sem_acento = "".join(c for c in decomposto if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", sem_acento).strip().casefold()


# Palavra de letras, fora de marcadores como [PESSOA].
PALAVRA_SOLTA = re.compile(r"(?<![\w\[])[A-Za-zÀ-ÖØ-öø-ÿ'’]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ]+)*(?![\w\]])")


def palavras(texto: str) -> list[str]:
    """Palavras normalizadas, na ordem do texto."""
    return [normalizar(achado.group()) for achado in PALAVRA_SOLTA.finditer(texto)]


# Lista externa e opcional de primeiros nomes (UTF-8, um por linha, "#" comenta).
# A fonte da lista é decisão do time; nenhum arquivo é versionado nem baixado aqui.
VARIAVEL_LISTA_NOMES = "PRIVACIDADE_LISTA_NOMES"


class ListaNomesInvalidaError(RuntimeError):
    """A variável aponta para uma lista ausente ou vazia. Não há recurso silencioso."""


def carregar_lista_nomes(caminho: Path | None = None) -> frozenset[str]:
    """Lê a lista de `PRIVACIDADE_LISTA_NOMES`. Sem variável, devolve vazio."""
    if caminho is None:
        valor = os.environ.get(VARIAVEL_LISTA_NOMES, "").strip()
        if not valor:
            return frozenset()
        caminho = Path(valor)
    if not caminho.is_file():
        # Só o nome da variável: o caminho pode revelar a máquina ou o usuário.
        raise ListaNomesInvalidaError(f"{VARIAVEL_LISTA_NOMES} não aponta para um arquivo.")
    nomes = frozenset(
        normalizar(linha)
        for linha in caminho.read_text(encoding="utf-8").splitlines()
        if linha.strip() and not linha.lstrip().startswith("#") and " " not in linha.strip()
    )
    if not nomes:
        raise ListaNomesInvalidaError(f"{VARIAVEL_LISTA_NOMES} aponta para uma lista vazia.")
    return nomes


class CatalogoNomes:
    """Nomes completos de professores, nomes de matérias e lista externa de nomes."""

    def __init__(
        self,
        professores: Iterable[str] = (),
        termos: Iterable[str] = (),
        nomes_de_pessoas: Iterable[str] = (),
    ) -> None:
        self.professores = {normalizar(nome) for nome in professores if nome}
        self.termos = {normalizar(termo) for termo in termos if termo}
        self.nomes_de_pessoas = frozenset(normalizar(n) for n in nomes_de_pessoas if n)
        self._partes_de_professor = {p for nome in self.professores for p in nome.split()}
        self._primeiros_nomes = {nome.split()[0] for nome in self.professores}
        # Sequências de palavras por palavra inicial, para achar nomes do catálogo no texto.
        self._sequencias: dict[str, set[tuple[str, ...]]] = {}
        for nome in self.professores | self.termos:
            sequencia = tuple(palavras(nome))
            if sequencia:
                self._sequencias.setdefault(sequencia[0], set()).add(sequencia)

    @classmethod
    def dos_arquivos(
        cls,
        professores: Path = SIGAA_PROCESSED_FILE,
        turmas: Path = SIGAA_CLASSES_PROCESSED_FILE,
    ) -> "CatalogoNomes":
        """Carrega o SIGAA processado e, se configurada, a lista externa de nomes.

        Sem os arquivos do SIGAA, essa parte fica vazia. Lista configurada e inválida falha.
        """

        def ler(caminho: Path, campo: str) -> list[str]:
            if not caminho.exists():
                return []
            registros = json.loads(caminho.read_text(encoding="utf-8"))
            return [r[campo] for r in registros if isinstance(r, dict) and r.get(campo)]

        return cls(
            professores=ler(professores, "nome") + ler(turmas, "docente"),
            termos=ler(turmas, "course_name"),
            nomes_de_pessoas=carregar_lista_nomes(),
        )

    def nome_de_pessoa(self, palavra: str) -> bool:
        """True se a palavra está na lista externa de primeiros nomes."""
        return normalizar(palavra) in self.nomes_de_pessoas

    def contem_professor(self, trecho: str) -> bool:
        """True só para o nome completo de um professor."""
        return normalizar(trecho) in self.professores

    def parte_de_professor(self, palavra: str) -> bool:
        """True se a palavra aparece em algum nome de professor."""
        return normalizar(palavra) in self._partes_de_professor

    def primeiro_nome_de_professor(self, palavra: str) -> bool:
        """True se a palavra é o primeiro nome de algum professor."""
        return normalizar(palavra) in self._primeiros_nomes

    def posicoes_do_catalogo(self, normais: list[str]) -> set[int]:
        """Índices das palavras que formam um nome completo ou matéria do catálogo."""
        posicoes: set[int] = set()
        for i, palavra in enumerate(normais):
            for sequencia in self._sequencias.get(palavra, ()):
                if tuple(normais[i : i + len(sequencia)]) == sequencia:
                    posicoes.update(range(i, i + len(sequencia)))
        return posicoes

    def contem_termo_academico(self, trecho: str) -> bool:
        """True se o trecho é (parte de) um nome de matéria."""
        alvo = f" {normalizar(trecho)} "
        return any(alvo in f" {termo} " for termo in self.termos)
