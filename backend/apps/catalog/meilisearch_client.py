"""
Cliente leve para Meilisearch (sem dependências externas) para busca instantânea,
tolerante a erros de digitação e autocomplete com Tab no catálogo da UnB.
"""

from __future__ import annotations

import json
import os
import unicodedata
import urllib.error
import urllib.request
from typing import Any

MEILI_URL = os.getenv("MEILISEARCH_URL", "http://meilisearch:7700").strip().rstrip("/")
MEILI_KEY = os.getenv("MEILISEARCH_MASTER_KEY", "unbook_meili_master_key_local")


def _meili_habilitado() -> bool:
    return bool(MEILI_URL) and MEILI_URL.lower() not in ("disabled", "none", "off")

UNB_SYNONYMS: dict[str, list[str]] = {
    "c1": ["calculo 1"],
    "calculo 1": ["c1"],
    "c2": ["calculo 2"],
    "calculo 2": ["c2"],
    "c3": ["calculo 3"],
    "calculo 3": ["c3"],
    "f1": ["fisica 1"],
    "fisica 1": ["f1"],
    "f2": ["fisica 2"],
    "fisica 2": ["f2"],
    "apc": ["algoritmos e programacao de computadores"],
    "ed": ["estruturas de dados"],
    "eda": ["estruturas de dados e algoritmos"],
    "ial": ["introducao a algebra linear"],
    "fso": ["fundamentos de sistemas operacionais"],
    "oo": ["orientacao a objetos"],
    "bd": ["bancos de dados"],
    "mds": ["metodos de desenvolvimento de software"],
    "gama": ["fga"],
    "fga": ["gama"],
    "ceilandia": ["fce"],
    "fce": ["ceilandia"],
    "planaltina": ["fup"],
    "fup": ["planaltina"],
}


def _meili_request(
    method: str,
    path: str,
    payload: Any | None = None,
    timeout: float = 2.5,
) -> dict[str, Any]:
    url = f"{MEILI_URL}{path}"
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {
        "Authorization": f"Bearer {MEILI_KEY}",
        "Content-Type": "application/json",
    }
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


def configure_indexes() -> None:
    """Cria/configura os índices `materias` e `professores` no Meilisearch."""
    for uid in ("materias", "professores"):
        try:
            _meili_request("POST", "/indexes", {"uid": uid, "primaryKey": "id"}, timeout=5.0)
        except urllib.error.HTTPError:
            pass

    _meili_request(
        "PATCH",
        "/indexes/materias/settings",
        {
            "searchableAttributes": [
                "codigo_materia",
                "nome",
                "departamento_codigo",
                "departamento_nome",
            ],
            "filterableAttributes": [
                "departamento_id",
                "departamento_codigo",
                "nivel_de_ensino",
                "creditos",
            ],
            "sortableAttributes": ["total_turmas", "creditos", "codigo_materia"],
            "synonyms": UNB_SYNONYMS,
            "typoTolerance": {
                "enabled": True,
                "minWordSizeForTypos": {"oneTypo": 4, "twoTypos": 8},
            },
        },
        timeout=5.0,
    )

    _meili_request(
        "PATCH",
        "/indexes/professores/settings",
        {
            "searchableAttributes": [
                "nome_completo",
                "departamento_codigo",
                "departamento_nome",
            ],
            "filterableAttributes": ["departamento_id", "departamento_codigo"],
            "typoTolerance": {
                "enabled": True,
                "minWordSizeForTypos": {"oneTypo": 4, "twoTypos": 8},
            },
        },
        timeout=5.0,
    )


def index_documents_batch(index_uid: str, docs: list[dict[str, Any]]) -> dict[str, Any]:
    return _meili_request(
        "POST",
        f"/indexes/{index_uid}/documents?primaryKey=id",
        docs,
        timeout=15.0,
    )


def _norm(texto: str) -> str:
    sem_acento = "".join(
        ch for ch in unicodedata.normalize("NFD", texto) if unicodedata.category(ch) != "Mn"
    )
    return sem_acento.lower().strip()


def _formatar_titulo_bonito(texto: str) -> str:
    palavras_menores = {"de", "da", "do", "das", "dos", "e", "em", "a", "o", "para", "com", "na", "no"}
    romanos = {"i", "ii", "iii", "iv", "v", "vi"}
    partes = texto.strip().split()
    out: list[str] = []
    for idx, p in enumerate(partes):
        low = p.lower()
        if low in romanos:
            out.append(low.upper())
        elif idx > 0 and low in palavras_menores:
            out.append(low)
        else:
            out.append(low.capitalize())
    return " ".join(out)


def _calcular_sugestao_tab(termo_raw: str, candidatos: list[str]) -> str | None:
    """Retorna a melhor sugestão de autocompletar para a tecla Tab."""
    termo_norm = _norm(termo_raw)
    if len(termo_norm) < 2:
        return None

    # 1. Prioriza candidato que começa exatamente com o prefixo digitado
    for cand in candidatos:
        cand_bonito = _formatar_titulo_bonito(cand) if cand.isupper() else cand.strip()
        if _norm(cand_bonito).startswith(termo_norm) and _norm(cand_bonito) != termo_norm:
            # Preserva exatamente o prefixo digitado pelo usuário para o ghost-text alinhar
            return termo_raw + cand_bonito[len(termo_raw) :]

    # 2. Fallback: se houve erro de digitação ou sinônimo (ex: "c1" -> "Cálculo 1"), sugere o top 1
    if candidatos:
        top = candidatos[0]
        top_bonito = _formatar_titulo_bonito(top) if top.isupper() else top.strip()
        if _norm(top_bonito) != termo_norm:
            return top_bonito
    return None


def buscar_autocomplete_meili(
    *,
    termo: str,
    tipo: str = "disciplinas",
    departamento_id: str | None = None,
    limit: int = 5,
) -> dict[str, Any] | None:
    """
    Executa busca instantânea no Meilisearch e retorna hits + sugestao_tab.
    Retorna None caso o Meilisearch esteja indisponível (para fallback no Postgres).
    """
    if not _meili_habilitado():
        return None

    index_uid = "professores" if tipo == "docentes" else "materias"
    payload: dict[str, Any] = {
        "q": termo.strip(),
        "limit": limit,
        "attributesToHighlight": (
            ["nome_completo", "departamento_nome"]
            if index_uid == "professores"
            else ["codigo_materia", "nome", "departamento_nome"]
        ),
        "highlightPreTag": "[[",
        "highlightPostTag": "]]",
    }
    if departamento_id:
        payload["filter"] = f'departamento_id = "{departamento_id}"'

    try:
        res = _meili_request("POST", f"/indexes/{index_uid}/search", payload, timeout=1.5)
    except Exception:
        return None

    hits = res.get("hits", [])
    candidatos: list[str] = []
    if index_uid == "professores":
        candidatos = [h.get("nome_completo", "") for h in hits if h.get("nome_completo")]
    else:
        for h in hits:
            if h.get("codigo_materia") and _norm(h["codigo_materia"]).startswith(_norm(termo)):
                candidatos.append(h["codigo_materia"])
            if h.get("nome"):
                candidatos.append(h["nome"])

    sugestao_tab = _calcular_sugestao_tab(termo, candidatos)
    return {
        "hits": hits,
        "total_estimado": res.get("estimatedTotalHits", len(hits)),
        "tempo_ms": res.get("processingTimeMs", 0),
        "sugestao_tab": sugestao_tab,
        "fonte": "meilisearch",
    }
