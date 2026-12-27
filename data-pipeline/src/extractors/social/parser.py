"""Transforma os posts raspados em mensagens, sem gravar nada."""

import re
from collections import Counter
from datetime import datetime, timedelta
from typing import Any
from uuid import UUID

from src.contratos.mensagens import MensagemColetada, fonte_id_de
from src.privacidade.pseudonimos import id_externo_derivado

FONTE_ID = fonte_id_de("facebook", "grupo-unbook")

_DIAS_POR_UNIDADE = {
    "min": 1 / 1440,
    "h": 1 / 24,
    "hr": 1 / 24,
    "hora": 1 / 24,
    "d": 1,
    "dia": 1,
    "sem": 7,
    "semana": 7,
    "m": 30,
    "mês": 30,
    "mes": 30,
    "a": 365,
    "ano": 365,
}


def clean_reply_text(raw_text: str, reply_author: str) -> str:
    lines = [line.strip() for line in raw_text.split('\n') if line.strip()]
    junk_patterns = [
        r"^" + re.escape(reply_author) + r"$",
        r"^\d+\s*(sem|d|h|m|a|min|hrs)$",
        r"^Ver(?:\s+(?:mais|\d+))?\s+respostas?$",
        r"(?:…\s*)?Ver mais(?:\s+Editado)?$",
        r"^Editado$",
        r"^Responder$",
        r"^·$"
    ]
    clean_lines = [l for l in lines if not any(re.match(p, l, re.IGNORECASE) for p in junk_patterns)]
    return " ".join(clean_lines)


def data_aproximada(tempo: str, agora: datetime) -> datetime | None:
    """Converte "3 sem" em data aproximada; None se não der para saber."""
    achado = re.match(r"\s*(\d+)\s*([^\W\d_]+)", tempo)
    if not achado:
        return None
    unidade = achado.group(2).lower()
    dias = _DIAS_POR_UNIDADE.get(unidade) or _DIAS_POR_UNIDADE.get(re.sub(r"(es|s)$", "", unidade))
    return agora - timedelta(days=int(achado.group(1)) * dias) if dias else None


def data_exata(valor: str | None) -> datetime | None:
    """Lê data ISO 8601 com fuso; None se ausente, inválida ou sem fuso."""
    try:
        data = datetime.fromisoformat((valor or "").replace("Z", "+00:00"))
    except ValueError:
        return None
    return data if data.tzinfo else None


def _data_e_precisao(
    absoluta: str | None, relativa: str, agora: datetime
) -> tuple[datetime | None, str]:
    exata = data_exata(absoluta)
    if exata:
        return exata, "exata"
    aproximada = data_aproximada(relativa, agora)
    return aproximada, "aproximada" if aproximada else "desconhecida"


def _autor_e_tempo(meta: str) -> tuple[str | None, str]:
    achado = re.search(r"(?:Comentário|Resposta) de (.+?)(?: há (.+))?$", meta.strip())
    if not achado:
        return None, ""
    autor = re.split(r" (?:ao comentário|à resposta) de ", achado.group(1))[0].strip()
    return autor, (achado.group(2) or "").strip()


def para_mensagens(
    posts: list[dict[str, Any]], agora: datetime, fonte_id: UUID = FONTE_ID
) -> list[MensagemColetada]:
    """Só posts com resposta viram mensagens: a pergunta e cada resposta."""
    mensagens: list[MensagemColetada] = []
    vistos: Counter[tuple[str | None, str]] = Counter()

    def derivado(autor: str | None, texto: str) -> str:
        # Sem a data: ela é relativa à coleta e mudaria o ID a cada execução.
        vistos[(autor, texto)] += 1
        return id_externo_derivado(autor, None, texto, vistos[(autor, texto)])

    for post in posts:
        respostas = []
        for resposta in post.get("replies", []):
            autor, tempo = _autor_e_tempo(resposta.get("meta", ""))
            texto = clean_reply_text(resposta.get("raw_text", ""), autor or "")
            if len(texto) > 5:
                respostas.append((resposta, autor, tempo, texto))
        if not respostas:
            continue

        autor_post = post.get("author")
        autor_post = None if autor_post == "Anônimo" else autor_post
        pergunta = post.get("question", "")
        id_post = post.get("id") or derivado(autor_post, pergunta)
        publicado_em, precisao = _data_e_precisao(post.get("published_at"), "", agora)
        mensagens.append(
            MensagemColetada(
                fonte_id=fonte_id,
                id_externo=id_post,
                autor_ref=autor_post,
                texto=pergunta,
                link=post.get("url"),
                publicado_em=publicado_em,
                precisao_data=precisao,
            )
        )
        for resposta, autor, tempo, texto in respostas:
            publicado_em, precisao = _data_e_precisao(resposta.get("published_at"), tempo, agora)
            mensagens.append(
                MensagemColetada(
                    fonte_id=fonte_id,
                    id_externo=resposta.get("id") or derivado(autor, texto),
                    link=resposta.get("url"),
                    id_externo_pai=id_post,
                    autor_ref=autor,
                    texto=texto,
                    publicado_em=publicado_em,
                    precisao_data=precisao,
                )
            )
    return mensagens
