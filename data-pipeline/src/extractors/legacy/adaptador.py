"""Leva o CSV do formulário UnBook 1.0 ao contrato de mensagens da fila de revisão."""

from collections import Counter
from collections.abc import Iterator
from pathlib import Path
from uuid import UUID

from src.contratos.mensagens import MensagemColetada
from src.extractors.base import BaseExtractor
from src.extractors.legacy.parser import ler_avaliacoes
from src.privacidade.pseudonimos import id_externo_derivado


class AdaptadorLegacy(BaseExtractor):
    """Converte o CSV em mensagens. O resultado contém dado pessoal."""

    def __init__(self, arquivo: Path, fonte_id: UUID) -> None:
        self.arquivo = arquivo
        self.fonte_id = fonte_id

    def extract(self, limit: int | None = None) -> list[MensagemColetada]:
        return list(self.coletar(limit))

    def coletar(self, limite: int | None = None) -> Iterator[MensagemColetada]:
        vistas: Counter[str] = Counter()
        avaliacoes = [a for a in ler_avaliacoes(self.arquivo) if a is not None]
        for a in avaliacoes[:limite]:
            materia = a["course_code"] or a["course_name"]
            # O formulário não tem ID: a identidade é o conteúdo (editar gera outra mensagem).
            identidade = "\x1f".join(
                (a["comment"], materia, a["professor_name"], a["semester"] or "")
            )
            id_externo = id_externo_derivado(None, None, identidade, vistas[identidade])
            vistas[identidade] += 1
            nota = a["rating"]
            yield MensagemColetada(
                fonte_id=self.fonte_id,
                id_externo=id_externo,
                texto=a["comment"],
                materia_informada=materia,
                professor_informado=a["professor_name"],
                semestre_informado=a["semester"],
                metadados={
                    "campus": a["campus"],
                    "modalidade": a["modality"],
                    "didatica_0_10": nota["didactics"],
                    "dificuldade": nota["difficulty"],
                    "recomendaria": nota["recommended"],
                    "resultado": a["outcome"],
                },
            )
