"""Converte mensagens coletadas na única forma que pode ser gravada."""

import re
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass

from src.contratos.mensagens import MensagemColetada, MensagemLimpa
from src.privacidade.catalogo_nomes import CatalogoNomes
from src.privacidade.chaves import ChaveColeta
from src.privacidade.limpeza import limpar_texto, mascarar_contatos
from src.privacidade.pseudonimos import hash_autor, hash_conteudo, hash_mensagem


@dataclass(frozen=True)
class ResultadoLote:
    """Mensagens limpas, contagem de descartes por motivo e os IDs descartados."""

    mensagens: list[MensagemLimpa]
    descartes: Counter[str]
    ids_descartados: list[str]


def _semestre(valor: str | None) -> str | None:
    achado = re.fullmatch(r"\s*(20\d{2})\s*[./]\s*([12])\s*", valor or "")
    return f"{achado.group(1)}.{achado.group(2)}" if achado else None


def _opcional(valor: str | None) -> str | None:
    return mascarar_contatos(valor) if valor else None


def preparar_mensagens(
    mensagens: Iterable[MensagemColetada], chave: ChaveColeta, catalogo: CatalogoNomes
) -> ResultadoLote:
    """Remove dados pessoais, pseudonimiza e descarta o que não pode ser guardado."""
    lote = list(mensagens)
    autores = frozenset(m.autor_ref for m in lote if m.autor_ref)
    limpas: list[MensagemLimpa] = []
    descartes: Counter[str] = Counter()
    ids_descartados: list[str] = []
    for m in lote:
        id_hash = hash_mensagem(m.id_externo, m.fonte_id, chave)
        resultado = limpar_texto(m.texto, autores, catalogo)
        motivo = None
        if resultado.dado_sensivel:
            motivo = "dado_sensivel"
        elif not resultado.texto.strip():
            motivo = "vazia"
        if motivo:
            descartes[motivo] += 1
            ids_descartados.append(id_hash)
            continue
        limpas.append(
            MensagemLimpa(
                fonte_id=m.fonte_id,
                id_externo_hash=id_hash,
                id_externo_pai_hash=(
                    hash_mensagem(m.id_externo_pai, m.fonte_id, chave)
                    if m.id_externo_pai
                    else None
                ),
                autor_hash=hash_autor(m.autor_ref, m.fonte_id, chave),
                texto_limpo=resultado.texto,
                conteudo_hash=hash_conteudo(resultado.texto, m.fonte_id, chave),
                publicado_em=m.publicado_em,
                precisao_data=m.precisao_data,
                materia_mencionada=_opcional(m.materia_informada),
                professor_mencionado=_opcional(m.professor_informado),
                semestre=_semestre(m.semestre_informado),
                metadados={
                    k: mascarar_contatos(v) if isinstance(v, str) else v
                    for k, v in m.metadados.items()
                },
                requer_atencao=resultado.requer_atencao,
            )
        )
    return ResultadoLote(limpas, descartes, ids_descartados)
