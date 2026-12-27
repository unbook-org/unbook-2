"""Importador de CSV e JSON com mapeamento de colunas."""

import csv
import json
from collections import Counter
from collections.abc import Iterator
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from src.contratos.mensagens import MensagemColetada
from src.extractors.base import BaseExtractor
from src.privacidade.pseudonimos import id_externo_derivado

Metadado = Literal[
    "campus", "modalidade", "didatica_0_10", "dificuldade", "recomendaria", "resultado"
]


class Mapeamento(BaseModel):
    """Nome da coluna de origem de cada campo."""

    model_config = ConfigDict(extra="forbid")

    texto: str
    id_externo: str | None = None
    autor: str | None = None
    publicado_em: str | None = None
    materia: str | None = None
    professor: str | None = None
    semestre: str | None = None
    metadados: dict[Metadado, str] = Field(default_factory=dict)

    def colunas(self) -> set[str]:
        """Todas as colunas que o mapeamento exige do arquivo."""
        simples = self.model_dump(exclude={"metadados"}, exclude_none=True).values()
        return {*simples, *self.metadados.values()}


def _ler(arquivo: Path, colunas: set[str]) -> list[dict[str, Any]]:
    sufixo = arquivo.suffix.lower()
    if sufixo == ".csv":
        with open(arquivo, newline="", encoding="utf-8-sig") as origem:
            leitor = csv.DictReader(origem)
            linhas = list(leitor)
            presentes = set(leitor.fieldnames or [])
    elif sufixo == ".json":
        linhas = json.loads(arquivo.read_text(encoding="utf-8-sig"))
        if not isinstance(linhas, list) or not all(isinstance(item, dict) for item in linhas):
            raise ValueError("O JSON precisa ser uma lista de objetos.")
        presentes = {chave for item in linhas for chave in item}
    else:
        raise ValueError("Formato não aceito: use .csv ou .json.")
    # Coluna de autor com nome errado deixaria o autor sem máscara: parar aqui.
    if ausentes := colunas - presentes:
        raise ValueError(f"Colunas mapeadas ausentes no arquivo: {sorted(ausentes)}")
    return linhas


def _data(valor: str | None) -> tuple[datetime | None, str]:
    """Data ISO 8601. Sem fuso, assume UTC e marca como aproximada."""
    try:
        data = datetime.fromisoformat(valor or "")
    except ValueError:
        return None, "desconhecida"
    if data.tzinfo is None:
        return data.replace(tzinfo=timezone.utc), "aproximada"
    return data.astimezone(timezone.utc), "exata"


class ImportadorGenerico(BaseExtractor):
    """Converte um arquivo em mensagens. O resultado contém dado pessoal."""

    def __init__(self, arquivo: Path, fonte_id: UUID, mapeamento: Mapeamento) -> None:
        self.arquivo = arquivo
        self.fonte_id = fonte_id
        self.mapeamento = mapeamento

    def extract(self, limit: int | None = None) -> list[MensagemColetada]:
        return list(self.coletar(limit))

    def coletar(self, limite: int | None = None) -> Iterator[MensagemColetada]:
        mapa = self.mapeamento
        vistas: Counter[tuple] = Counter()
        for linha in _ler(self.arquivo, mapa.colunas())[:limite]:

            def valor(coluna: str | None) -> str | None:
                bruto = linha.get(coluna) if coluna else None
                return None if bruto is None else str(bruto).strip() or None

            texto = valor(mapa.texto) or ""
            autor = valor(mapa.autor)
            publicado_em, precisao = _data(valor(mapa.publicado_em))
            id_externo = valor(mapa.id_externo)
            if id_externo is None:
                identidade = (autor, publicado_em, texto)
                id_externo = id_externo_derivado(*identidade, vistas[identidade])
                vistas[identidade] += 1
            yield MensagemColetada(
                fonte_id=self.fonte_id,
                id_externo=id_externo,
                autor_ref=autor,
                texto=texto,
                publicado_em=publicado_em,
                precisao_data=precisao,
                materia_informada=valor(mapa.materia),
                professor_informado=valor(mapa.professor),
                semestre_informado=valor(mapa.semestre),
                metadados={chave: valor(col) for chave, col in mapa.metadados.items()},
            )
