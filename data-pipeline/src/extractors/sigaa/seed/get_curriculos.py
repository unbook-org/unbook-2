import argparse
import html
import json
import os
import re
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import requests

BASE_DIR = Path(__file__).resolve().parents[4]
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from src.utils.paths import SIGAA_CURRICULOS_FILE

LISTA_CURSOS_URL = "https://sigaa.unb.br/sigaa/public/curso/lista.jsf?nivel=G&aba=p-graduacao"
CURRICULO_URL_TEMPLATE = "https://sigaa.unb.br/sigaa/public/curso/curriculo.jsf?lc=pt_BR&id={curso_id}"
SIGAA_BASE_URL = "https://sigaa.unb.br"

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
}

PREPOSICOES_MINUSCULAS = {"da", "de", "do", "das", "dos", "e", "em", "para", "por", "com", "à", "a"}

_RE_TAGS = re.compile(r"<[^>]+>")
_RE_WS = re.compile(r"\s+")
_RE_ATTRS = re.compile(r'([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'=<>`]+))')
_RE_COMPONENTE = re.compile(r"^([A-Z0-9]{4,12})\s*-\s*(.+?)\s*-\s*(\d+)\s*h\b", re.IGNORECASE)
_RE_JSFCLJS = re.compile(r"jsfcljs\([^,]+,\s*(\{[^}]+\})", re.DOTALL)
_RE_JS_PAIR = re.compile(r"'([^']+)'\s*:\s*'([^']*)'")
_RE_INT = re.compile(r"(\d+)")
_RE_ANO_CRIACAO = re.compile(r"Criado\s+em\s+(\d{4})", re.IGNORECASE)
_RE_COD_CURRICULO = re.compile(r"Estrutura\s+Curricular\s+([^\s,]+)", re.IGNORECASE)
_RE_PERIODO = re.compile(r"(\d{4})\.(\d)")
_RE_TAB_START = re.compile(r'<div\s+[^>]*id="(optativas|complementares|semestre\d+)"[^>]*>', re.IGNORECASE)


def _strip_tags(fragment: str) -> str:
    if not fragment:
        return ""
    text = html.unescape(_RE_TAGS.sub(" ", fragment))
    return _RE_WS.sub(" ", text).strip()


def _parse_attrs(tag_attrs: str) -> dict[str, str]:
    attrs: dict[str, str] = {}
    for m in _RE_ATTRS.finditer(tag_attrs):
        key = m.group(1).lower()
        val = m.group(2) if m.group(2) is not None else (m.group(3) if m.group(3) is not None else m.group(4))
        attrs[key] = html.unescape(val or "")
    return attrs


def _parse_int(value: str) -> int:
    m = _RE_INT.search(value or "")
    return int(m.group(1)) if m else 0


def _title_case_pt(texto: str) -> str:
    palavras = _RE_WS.sub(" ", (texto or "").strip()).split(" ")
    resultado = []
    for idx, palavra in enumerate(palavras):
        if not palavra:
            continue
        low = palavra.lower()
        if idx > 0 and low in PREPOSICOES_MINUSCULAS:
            resultado.append(low)
        elif "/" in palavra:
            resultado.append("/".join(p.capitalize() if len(p) > 2 else p.upper() for p in palavra.split("/")))
        else:
            resultado.append(low.capitalize())
    return " ".join(resultado)


def _montar_nome_exibicao(curso: dict[str, Any], incluir_depto: bool = False) -> str:
    nome = _title_case_pt(curso.get("nome", ""))
    grau = _title_case_pt(curso.get("grau", ""))
    turno = _title_case_pt(curso.get("turno", ""))
    depto_sigla = (curso.get("departamento_sigla") or "").strip().upper()

    base = f"{nome} - {grau}" if grau else nome
    if turno:
        base = f"{base} ({turno})"
    if incluir_depto and depto_sigla:
        base = f"{base} [{depto_sigla}]"
    return base[:150]


def _extrair_tds(tr_html: str) -> list[str]:
    return re.findall(r"<td[^>]*>(.*?)</td>", tr_html, re.DOTALL | re.IGNORECASE)


def parse_lista_cursos_html(html_text: str) -> list[dict[str, Any]]:
    """Extrai cursos de graduação da tabela <table class='listagem'> do SIGAA."""
    m_tbl = re.search(
        r'<table\b[^>]*class="[^"]*\blistagem\b[^"]*"[^>]*>(.*?)</table>',
        html_text,
        re.DOTALL | re.IGNORECASE,
    )
    if not m_tbl:
        return []

    table_html = m_tbl.group(1)
    cursos: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    depto_bruto = ""
    depto_sigla = ""
    depto_nome = ""

    for attrs_raw, body in re.findall(r"<tr\b([^>]*)>(.*?)</tr>", table_html, re.DOTALL | re.IGNORECASE):
        attrs = _parse_attrs(attrs_raw)
        cls = attrs.get("class", "").lower()
        is_data_row = "linhapar" in cls or "linhaimpar" in cls

        if not is_data_row:
            if "<th" in body.lower():
                continue
            txt = _strip_tags(body)
            if " - " in txt:
                depto_bruto = txt
                sigla, nome_d = txt.split(" - ", 1)
                depto_sigla = sigla.strip().upper()
                depto_nome = nome_d.strip()
            continue

        tds_raw = _extrair_tds(body)
        if len(tds_raw) < 5:
            continue

        m_id = re.search(r"(?:portal|curriculo)\.jsf\?[^\"']*\bid=(\d+)", html.unescape(body), re.IGNORECASE)
        if not m_id:
            m_id = re.search(r"\bid=(\d+)", html.unescape(body), re.IGNORECASE)
        if not m_id:
            continue

        curso_id = m_id.group(1)
        if curso_id in seen_ids:
            continue
        seen_ids.add(curso_id)

        tds = [_strip_tags(td) for td in tds_raw]
        cursos.append(
            {
                "sigaa_curso_id": curso_id,
                "nome": tds[0],
                "grau": tds[1],
                "turno": tds[2],
                "sede": tds[3],
                "modalidade": tds[4],
                "coordenador": tds[6] if len(tds) > 6 else "",
                "departamento_bruto": depto_bruto,
                "departamento_sigla": depto_sigla,
                "departamento_nome": depto_nome,
            }
        )

    # Identifica homônimos entre departamentos/campi diferentes para desambiguação
    contagem_nomes = Counter(
        (c["nome"].upper(), c["grau"].upper(), c["turno"].upper()) for c in cursos
    )
    for c in cursos:
        chave = (c["nome"].upper(), c["grau"].upper(), c["turno"].upper())
        c["nome_exibicao"] = _montar_nome_exibicao(c, incluir_depto=contagem_nomes[chave] > 1)

    return cursos


def parse_curriculos_curso_html(html_text: str) -> tuple[str, dict[str, str], list[dict[str, Any]]]:
    """
    Analisa a página de currículos de um curso e retorna:
      (action_url, hidden_inputs, curriculos_ativos)
    """
    m_form = re.search(
        r'<form\b([^>]*\bid="formCurriculosCurso"[^>]*)>(.*?)</form>',
        html_text,
        re.DOTALL | re.IGNORECASE,
    )
    if not m_form:
        # Tenta caso id use aspas simples
        m_form = re.search(
            r"<form\b([^>]*\bid='formCurriculosCurso'[^>]*)>(.*?)</form>",
            html_text,
            re.DOTALL | re.IGNORECASE,
        )
    if not m_form:
        return "/sigaa/public/curso/curriculo.jsf", {}, []

    form_attrs = _parse_attrs(m_form.group(1))
    form_body = m_form.group(2)
    action = form_attrs.get("action") or "/sigaa/public/curso/curriculo.jsf"

    hidden_inputs: dict[str, str] = {}
    for inp_attrs_raw in re.findall(r"<input\b([^>]*)/?>", form_body, re.DOTALL | re.IGNORECASE):
        ia = _parse_attrs(inp_attrs_raw)
        name = ia.get("name")
        if not name:
            continue
        inp_type = ia.get("type", "text").lower()
        if inp_type in ("button", "submit", "reset", "image"):
            continue
        hidden_inputs[name] = ia.get("value", "")

    curriculos_ativos: list[dict[str, Any]] = []
    for tr_html in re.findall(r"<tr\b[^>]*>(.*?)</tr>", form_body, re.DOTALL | re.IGNORECASE):
        tds_raw = _extrair_tds(tr_html)
        if len(tds_raw) < 3:
            continue
        desc = _strip_tags(tds_raw[0])
        status = _strip_tags(tds_raw[1])
        if status.lower() != "ativa":
            continue

        post_params: dict[str, str] = {}
        for a_attrs_raw in re.findall(r"<a\b([^>]*)>", tr_html, re.DOTALL | re.IGNORECASE):
            aa = _parse_attrs(a_attrs_raw)
            title = aa.get("title", "").strip().lower()
            if title == "visualizar estrutura curricular":
                onclick = aa.get("onclick", "")
                m_js = _RE_JSFCLJS.search(onclick)
                if m_js:
                    post_params = dict(_RE_JS_PAIR.findall(m_js.group(1)))
                break

        if not post_params:
            continue

        m_cod = _RE_COD_CURRICULO.search(desc)
        m_ano = _RE_ANO_CRIACAO.search(desc)
        curriculos_ativos.append(
            {
                "descricao": desc,
                "codigo_curriculo": m_cod.group(1).strip() if m_cod else "",
                "ano_criacao": int(m_ano.group(1)) if m_ano else None,
                "sigaa_curriculo_id": post_params.get("id", ""),
                "post_params": post_params,
            }
        )

    return action, hidden_inputs, curriculos_ativos


def parse_componente_texto(texto: str) -> Optional[tuple[str, str, int]]:
    """Converte 'MAT0025 - CÁLCULO 1 - 90h' em ('MAT0025', 'CÁLCULO 1', 90)."""
    limpo = _RE_WS.sub(" ", (texto or "").strip())
    m = _RE_COMPONENTE.match(limpo)
    if not m:
        return None
    return m.group(1).upper(), m.group(2).strip(), int(m.group(3))


def _extrair_metadados_formulario(html_text: str) -> dict[str, Any]:
    meta: dict[str, Any] = {
        "codigo": "",
        "matriz_curricular": "",
        "periodo_entrada_vigor": "",
        "ch_total_minima": 0,
        "ch_obrigatoria": 0,
        "ch_optativa_minima": 0,
        "ch_complementar_minima": 0,
        "ch_max_eletivos": 0,
        "ch_max_periodo": 0,
        "ch_min_periodo": 0,
        "prazo_minimo": 0,
        "prazo_medio": 0,
        "prazo_maximo": 0,
    }

    m_tbl = re.search(
        r'<table\b[^>]*class="[^"]*\bformulario\b[^"]*"[^>]*>(.*?)</table>\s*</form>',
        html_text,
        re.DOTALL | re.IGNORECASE,
    )
    if not m_tbl:
        m_tbl = re.search(
            r'<table\b[^>]*class="[^"]*\bformulario\b[^"]*"[^>]*>(.*)',
            html_text,
            re.DOTALL | re.IGNORECASE,
        )
    scope = m_tbl.group(1) if m_tbl else html_text

    # Corta antes das abas de semestres para evitar poluição dos pares th/td
    idx_tabs = scope.lower().find('id="tabs-semestres"')
    if idx_tabs == -1:
        idx_tabs = scope.lower().find("id='tabs-semestres'")
    header_html = scope[:idx_tabs] if idx_tabs != -1 else scope

    # Extrai prazos da sub-tabela específica (desencoda entidades HTML como M&iacute;nimo / Conclus&#227;o)
    header_unescaped = html.unescape(header_html)
    m_prazo = re.search(
        r"Prazo\s+Para\s+Conclus[ãa]o.*?<table[^>]*>(.*?)</table>",
        header_unescaped,
        re.DOTALL | re.IGNORECASE,
    )
    prazo_scope = m_prazo.group(1) if m_prazo else header_unescaped
    for label, field in (
        ("mínimo", "prazo_minimo"),
        ("médio", "prazo_medio"),
        ("máximo", "prazo_maximo"),
    ):
        m_p = re.search(
            rf"<th[^>]*>\s*{label}\s*:?\s*</th>\s*<td[^>]*>(.*?)</td>",
            prazo_scope,
            re.DOTALL | re.IGNORECASE,
        )
        if m_p:
            meta[field] = _parse_int(_strip_tags(m_p.group(1)))

    # Extrai demais pares th/td do cabeçalho
    for th_raw, td_raw in re.findall(
        r"<th[^>]*>(.*?)</th>\s*<td[^>]*>(.*?)</td>",
        header_html,
        re.DOTALL | re.IGNORECASE,
    ):
        chave = _strip_tags(th_raw).rstrip(":").strip().lower()
        valor = _strip_tags(td_raw)
        if not chave:
            continue
        if chave == "código":
            meta["codigo"] = valor
        elif chave == "matriz curricular":
            meta["matriz_curricular"] = valor
        elif "entrada em vigor" in chave:
            meta["periodo_entrada_vigor"] = valor
        elif chave == "total mínima":
            meta["ch_total_minima"] = _parse_int(valor)
        elif chave == "total" and meta["ch_obrigatoria"] == 0:
            meta["ch_obrigatoria"] = _parse_int(valor)
        elif "optativa mínima" in chave:
            meta["ch_optativa_minima"] = _parse_int(valor)
        elif "complementar mínima" in chave:
            meta["ch_complementar_minima"] = _parse_int(valor)
        elif "máxima de componentes eletivos" in chave:
            meta["ch_max_eletivos"] = _parse_int(valor)
        elif "máxima por período letivo" in chave:
            meta["ch_max_periodo"] = _parse_int(valor)
        elif "mínima por período letivo" in chave:
            meta["ch_min_periodo"] = _parse_int(valor)

    return meta


def parse_detalhes_curriculo_html(html_text: str) -> dict[str, Any]:
    """Extrai metadados e todos os componentes (semestres + optativas + complementares)."""
    meta = _extrair_metadados_formulario(html_text)

    # Isola o bloco yui-content para fatiar abas sem cortar em </div> internos
    m_yui = re.search(r'<div\b[^>]*class="[^"]*\byui-content\b[^"]*"[^>]*>', html_text, re.IGNORECASE)
    content = html_text[m_yui.end() :] if m_yui else html_text

    matches = list(_RE_TAB_START.finditer(content))
    por_codigo: dict[str, dict[str, Any]] = {}
    resumo_abas: dict[str, int] = {}

    for idx, match in enumerate(matches):
        tab_id = match.group(1).lower()
        start = match.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(content)
        tab_body = content[start:end]

        if tab_id == "optativas":
            semestre_ideal = 0
            natureza_default = "optativa"
        elif tab_id == "complementares":
            semestre_ideal = 0
            natureza_default = "optativa"
        else:
            semestre_ideal = int(tab_id.replace("semestre", ""))
            natureza_default = "obrigatoria"

        count_tab = 0
        for tr_attrs_raw, tr_body in re.findall(
            r"<tr\b([^>]*)>(.*?)</tr>",
            tab_body,
            re.DOTALL | re.IGNORECASE,
        ):
            tr_cls = _parse_attrs(tr_attrs_raw).get("class", "").lower()
            if "linhapar" not in tr_cls and "linhaimpar" not in tr_cls:
                continue

            tds_raw = _extrair_tds(tr_body)
            if not tds_raw:
                continue
            parsed = parse_componente_texto(_strip_tags(tds_raw[0]))
            if not parsed:
                continue

            codigo_materia, nome_materia, carga_horaria = parsed
            nat_txt = _strip_tags(tds_raw[1]).lower() if len(tds_raw) >= 2 else ""
            if "obrigat" in nat_txt:
                natureza = "obrigatoria"
            elif "optat" in nat_txt:
                natureza = "optativa"
            else:
                natureza = natureza_default

            tr_unescaped = html.unescape(tr_body)
            m_comp_id = re.search(r"'id'\s*:\s*'(\d+)'", tr_unescaped) or re.search(
                r"'idComponente'\s*:\s*'(\d+)'", tr_unescaped
            )

            item = {
                "codigo_materia": codigo_materia,
                "nome": nome_materia,
                "carga_horaria": carga_horaria,
                "natureza": natureza,
                "semestre_ideal": semestre_ideal,
                "tipo_aba": tab_id,
                "sigaa_componente_id": m_comp_id.group(1) if m_comp_id else "",
            }
            count_tab += 1

            existente = por_codigo.get(codigo_materia)
            if existente is None:
                por_codigo[codigo_materia] = item
            else:
                # Preserva obrigatória e semestre_ideal > 0 sobre optativa / 0
                melhor_nat = item["natureza"] == "obrigatoria" and existente["natureza"] != "obrigatoria"
                melhor_sem = (
                    item["natureza"] == existente["natureza"]
                    and item["semestre_ideal"] > 0
                    and existente["semestre_ideal"] == 0
                )
                if melhor_nat or melhor_sem:
                    por_codigo[codigo_materia] = item

        resumo_abas[tab_id] = count_tab

    componentes = sorted(
        por_codigo.values(),
        key=lambda c: (0 if c["semestre_ideal"] > 0 else 1, c["semestre_ideal"], c["codigo_materia"]),
    )

    return {
        **meta,
        "resumo_abas": resumo_abas,
        "componentes": componentes,
    }


def _ordenacao_curriculo(item: dict[str, Any]) -> tuple[int, int, int, str]:
    periodo = str(item.get("periodo_entrada_vigor") or "")
    m_p = _RE_PERIODO.search(periodo)
    ano_p, sem_p = (int(m_p.group(1)), int(m_p.group(2))) if m_p else (0, 0)
    ano_c = int(item.get("ano_criacao") or 0)
    codigo = str(item.get("codigo") or "")
    return (ano_p, sem_p, ano_c, codigo)


def _request_with_retry(
    session: requests.Session,
    method: str,
    url: str,
    max_retries: int = 3,
    timeout: int = 25,
    **kwargs: Any,
) -> requests.Response:
    last_err: Optional[Exception] = None
    for attempt in range(1, max_retries + 1):
        try:
            resp = session.request(method, url, timeout=timeout, **kwargs)
            if resp.status_code >= 500 and attempt < max_retries:
                time.sleep(1.0 * attempt)
                continue
            resp.raise_for_status()
            return resp
        except Exception as err:
            last_err = err
            if attempt < max_retries:
                time.sleep(1.0 * attempt)
                continue
            raise
    raise RuntimeError(f"Falha após {max_retries} tentativas: {last_err}")


def _salvar_json_atomico(dados: list[dict[str, Any]], caminho: Path) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = caminho.with_suffix(caminho.suffix + ".tmp")
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, caminho)


def scrape_curriculos(
    course_ids: Optional[list[str]] = None,
    limit: Optional[int] = None,
    delay: float = 0.2,
    output_path: Path = SIGAA_CURRICULOS_FILE,
    resume: bool = False,
) -> list[dict[str, Any]]:
    """Raspa estruturas curriculares ativas dos cursos de graduação do SIGAA UnB via HTTP."""
    session = requests.Session()
    session.headers.update(DEFAULT_HEADERS)

    print("==================================================")
    print("🎓 [SIGAA CURRÍCULOS] Buscando lista de cursos...")
    print("==================================================")

    r_lista = _request_with_retry(session, "GET", LISTA_CURSOS_URL)
    cursos = parse_lista_cursos_html(r_lista.text)
    print(f"ℹ️ {len(cursos)} cursos encontrados em lista.jsf")

    if course_ids:
        filtro = {str(cid).strip() for cid in course_ids if str(cid).strip()}
        cursos = [c for c in cursos if c["sigaa_curso_id"] in filtro]
        print(f"🎯 Filtrado por --course-id: {len(cursos)} cursos")

    if limit and limit > 0:
        cursos = cursos[:limit]
        print(f"🎯 Limitado por --limit: {len(cursos)} cursos")

    resultados: list[dict[str, Any]] = []
    cursos_ja_salvos: set[str] = set()
    if resume and output_path.exists() and output_path.stat().st_size > 0:
        try:
            with open(output_path, "r", encoding="utf-8") as f:
                resultados = json.load(f)
            cursos_ja_salvos = {str(r.get("sigaa_curso_id")) for r in resultados if r.get("sigaa_curso_id")}
            print(f"♻️ Retomando (--resume): {len(cursos_ja_salvos)} cursos já presentes em {output_path.name}")
        except Exception as err:
            print(f"⚠️ Falha ao carregar arquivo existente para resume ({err}). Iniciando do zero.")
            resultados = []

    total = len(cursos)
    erros = 0
    sem_curriculo_ativo = 0
    coletados_agora = 0
    inicio = time.time()

    for idx, curso in enumerate(cursos, 1):
        cid = curso["sigaa_curso_id"]
        if cid in cursos_ja_salvos:
            continue

        url_curr = CURRICULO_URL_TEMPLATE.format(curso_id=cid)
        try:
            r_curr = _request_with_retry(session, "GET", url_curr)
            action, hidden_inputs, ativos = parse_curriculos_curso_html(r_curr.text)

            if not ativos:
                sem_curriculo_ativo += 1
                print(f"  ⚠️ [{idx}/{total}] {curso['nome_exibicao']} (id={cid}): nenhum currículo ativo.")
                if delay > 0:
                    time.sleep(delay)
                continue

            post_url = SIGAA_BASE_URL + action if action.startswith("/") else action
            registros_curso: list[dict[str, Any]] = []

            for a_idx, curr in enumerate(ativos):
                if a_idx > 0:
                    # Renova ViewState JSF quando o curso possui mais de um currículo ativo
                    r_curr = _request_with_retry(session, "GET", url_curr)
                    action, hidden_inputs, ativos_refresh = parse_curriculos_curso_html(r_curr.text)
                    post_url = SIGAA_BASE_URL + action if action.startswith("/") else action
                    curr_refresh = next(
                        (x for x in ativos_refresh if x["sigaa_curriculo_id"] == curr["sigaa_curriculo_id"]),
                        curr,
                    )
                    payload = {**hidden_inputs, **curr_refresh["post_params"]}
                else:
                    payload = {**hidden_inputs, **curr["post_params"]}

                if delay > 0:
                    time.sleep(delay)

                r_det = _request_with_retry(
                    session,
                    "POST",
                    post_url,
                    data=payload,
                    headers={"Referer": url_curr},
                )
                if "tabs-semestres" not in r_det.text.lower() and "estrutura curricular" not in r_det.text.lower():
                    # Sessão JSF pode ter expirado; reinicia e tenta uma vez mais
                    _request_with_retry(session, "GET", LISTA_CURSOS_URL)
                    r_curr = _request_with_retry(session, "GET", url_curr)
                    action, hidden_inputs, ativos_refresh = parse_curriculos_curso_html(r_curr.text)
                    post_url = SIGAA_BASE_URL + action if action.startswith("/") else action
                    curr_refresh = next(
                        (x for x in ativos_refresh if x["sigaa_curriculo_id"] == curr["sigaa_curriculo_id"]),
                        curr,
                    )
                    r_det = _request_with_retry(
                        session,
                        "POST",
                        post_url,
                        data={**hidden_inputs, **curr_refresh["post_params"]},
                        headers={"Referer": url_curr},
                    )
                detalhes = parse_detalhes_curriculo_html(r_det.text)
                if not detalhes.get("codigo"):
                    detalhes["codigo"] = curr.get("codigo_curriculo") or ""

                registros_curso.append(
                    {
                        "sigaa_curso_id": cid,
                        "sigaa_curriculo_id": curr.get("sigaa_curriculo_id", ""),
                        "nome": curso["nome"],
                        "nome_exibicao": curso["nome_exibicao"],
                        "grau": curso["grau"],
                        "turno": curso["turno"],
                        "sede": curso["sede"],
                        "modalidade": curso["modalidade"],
                        "coordenador": curso["coordenador"],
                        "departamento_bruto": curso["departamento_bruto"],
                        "departamento_sigla": curso["departamento_sigla"],
                        "departamento_nome": curso["departamento_nome"],
                        "ano_criacao": curr.get("ano_criacao"),
                        "mais_recente": False,
                        "coletado_em": datetime.now(timezone.utc).isoformat(),
                        **detalhes,
                    }
                )

            registros_curso.sort(key=_ordenacao_curriculo)
            registros_curso[-1]["mais_recente"] = True
            resultados.extend(registros_curso)
            coletados_agora += 1

            mais_novo = registros_curso[-1]
            print(
                f"  ✅ [{idx}/{total}] {curso['nome_exibicao']} (id={cid}) | "
                f"ativos={len(registros_curso)} | cod={mais_novo['codigo']} | "
                f"comp={len(mais_novo['componentes'])}"
            )

            if coletados_agora % 10 == 0:
                _salvar_json_atomico(resultados, output_path)
                print(f"  💾 Checkpoint salvo ({len(resultados)} currículos em {output_path.name})")

        except Exception as err:
            erros += 1
            print(f"  ❌ [{idx}/{total}] Erro em {curso['nome_exibicao']} (id={cid}): {err}")

        if delay > 0:
            time.sleep(delay)

    _salvar_json_atomico(resultados, output_path)
    duracao = time.time() - inicio
    print("==================================================")
    print("🎉 [SIGAA CURRÍCULOS CONCLUÍDO]")
    print(
        f"⏱️ {duracao:.1f}s | Currículos salvos: {len(resultados)} | "
        f"Sem ativo: {sem_curriculo_ativo} | Erros: {erros}"
    )
    print(f"📄 Saída: {output_path}")
    print("==================================================")
    return resultados


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extrai Estruturas Curriculares ativas dos cursos de graduação do SIGAA UnB via HTTP."
    )
    parser.add_argument(
        "--course-id",
        nargs="*",
        default=None,
        help="Um ou mais sigaa_curso_id para extrair (ex: --course-id 414639 414924).",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Limita a quantidade de cursos consultados.",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.2,
        help="Intervalo em segundos entre requisições HTTP (padrão: 0.2).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=SIGAA_CURRICULOS_FILE,
        help=f"Arquivo JSON de saída (padrão: {SIGAA_CURRICULOS_FILE}).",
    )
    parser.add_argument(
        "--resume",
        action="store_true",
        help="Retoma raspagem pulando sigaa_curso_id já salvos no arquivo de saída.",
    )
    args = parser.parse_args()

    scrape_curriculos(
        course_ids=args.course_id,
        limit=args.limit,
        delay=args.delay,
        output_path=args.output,
        resume=args.resume,
    )


if __name__ == "__main__":
    main()
