"""Medição de vazamento de nomes pessoais após a limpeza (critério S2).

Transforma o critério "zero vazamento" do anexo S2 em código mensurável. Esta medição não
libera dados reais: a trava continua em `src.coleta.fontes.exigir_somente_dados_ficticios`.
Para liberar dados reais, é preciso mudar o código, anexando um relatório em que
`exigir_avaliacao_aprovada` passe em um conjunto rotulado por pessoas.

O relatório traz só contagens e índices das amostras. Nunca traz texto nem nome, para
poder ir a log.
"""

import argparse
import json
import sys
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from pathlib import Path

from src.privacidade.catalogo_nomes import CatalogoNomes, palavras
from src.privacidade.limpeza import limpar_texto

MINIMO_DE_AMOSTRAS = 200


class AvaliacaoReprovadaError(RuntimeError):
    """O conjunto rotulado não comprova zero vazamento."""


@dataclass(frozen=True)
class AmostraRotulada:
    """Mensagem fictícia ou rotulada por pessoa, com os nomes que NÃO podem sobrar."""

    texto: str
    nomes_pessoais: tuple[str, ...]
    autores: frozenset[str] = field(default_factory=frozenset)


@dataclass(frozen=True)
class RelatorioVazamento:
    """Contagens e índices das amostras com vazamento, sem texto nem nome."""

    total: int
    vazamentos: tuple[int, ...]

    @property
    def zero_vazamento(self) -> bool:
        return not self.vazamentos


def _sobrou(nome: str, texto_limpo: str) -> bool:
    """O nome, inteiro ou parte com 3+ letras, aparece como palavra no texto limpo."""
    restantes = set(palavras(texto_limpo))
    partes = [parte for parte in palavras(nome) if len(parte) >= 3]
    return any(parte in restantes for parte in partes)


def medir_vazamento(
    amostras: Iterable[AmostraRotulada], catalogo: CatalogoNomes
) -> RelatorioVazamento:
    """Limpa cada amostra e registra o índice das que mantêm algum nome rotulado."""
    total = 0
    vazamentos: list[int] = []
    for indice, amostra in enumerate(amostras):
        total += 1
        limpo = limpar_texto(amostra.texto, amostra.autores, catalogo).texto
        if any(_sobrou(nome, limpo) for nome in amostra.nomes_pessoais):
            vazamentos.append(indice)
    return RelatorioVazamento(total, tuple(vazamentos))


def exigir_avaliacao_aprovada(
    relatorio: RelatorioVazamento, minimo: int = MINIMO_DE_AMOSTRAS
) -> None:
    """Falha se o conjunto for pequeno ou se houver qualquer vazamento."""
    if relatorio.total < minimo:
        raise AvaliacaoReprovadaError(
            f"Conjunto com {relatorio.total} amostras; o mínimo é {minimo}."
        )
    if not relatorio.zero_vazamento:
        raise AvaliacaoReprovadaError(
            f"{len(relatorio.vazamentos)} de {relatorio.total} amostras mantêm nome pessoal."
        )


def carregar_amostras(caminho: Path) -> list[AmostraRotulada]:
    """Lê JSONL com `texto`, `nomes_pessoais` e, se houver, `autores`."""
    amostras: list[AmostraRotulada] = []
    with caminho.open(encoding="utf-8") as arquivo:
        for numero, linha in enumerate(arquivo, start=1):
            if not linha.strip():
                continue
            dado = json.loads(linha)
            texto, nomes = dado.get("texto"), dado.get("nomes_pessoais")
            if not isinstance(texto, str) or not isinstance(nomes, list):
                raise ValueError(f"Linha {numero}: exige 'texto' e 'nomes_pessoais'.")
            amostras.append(
                AmostraRotulada(texto, tuple(nomes), frozenset(dado.get("autores", ())))
            )
    return amostras


def main(argv: Sequence[str] | None = None, catalogo: CatalogoNomes | None = None) -> int:
    """Mede o S2 num JSONL rotulado e imprime só contagens e índices.

    Uso: `python -m src.privacidade.avaliacao <conjunto.jsonl>` (a partir de `data-pipeline/`).
    Usa o SIGAA processado e `PRIVACIDADE_LISTA_NOMES`, como a coleta. Retorna 0 se o S2
    passar e 1 se reprovar. Não libera dados reais: o relatório aprovado é a evidência para
    a mudança de código na trava, que continua sendo decisão humana.
    """
    parser = argparse.ArgumentParser(description="Mede o critério S2 (zero vazamento).")
    parser.add_argument("conjunto", type=Path, help="JSONL rotulado, guardado fora do repositório")
    args = parser.parse_args(argv)

    amostras = carregar_amostras(args.conjunto)
    relatorio = medir_vazamento(amostras, catalogo or CatalogoNomes.dos_arquivos())
    print(f"amostras={relatorio.total} vazamentos={len(relatorio.vazamentos)}")
    if relatorio.vazamentos:
        print(f"indices_com_vazamento={list(relatorio.vazamentos)}")
    try:
        exigir_avaliacao_aprovada(relatorio)
    except AvaliacaoReprovadaError as erro:
        print(f"S2 REPROVADO: {erro}")
        return 1
    print("S2 APROVADO: anexar este resultado ao pedido de liberação de dados reais.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
