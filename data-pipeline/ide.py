import argparse
import json
import os
import re
import shlex
import signal
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"


def resolve_python_executable() -> str:
    venv_python = BASE_DIR / "venv" / "bin" / "python"
    if venv_python.exists():
        return str(venv_python)
    return sys.executable


PYTHON_BIN = resolve_python_executable()


PRESETS: list[dict[str, Any]] = [
    {
        "id": "sigaa_departamentos",
        "step": 1,
        "group": "Fluxo Principal (SIGAA → Banco)",
        "title": "1. Seed Departamentos",
        "description": "Opcional se já atualizado. Consulta ~200 deptos no SIGAA (execução longa, ~30-50 min).",
        "script": "src/extractors/sigaa/seed/get_departamentos.py",
        "fields": [],
    },
    {
        "id": "sigaa_materias",
        "step": 2,
        "group": "Fluxo Principal (SIGAA → Banco)",
        "title": "2. Seed Matérias",
        "description": "Opcional se já atualizado. Extrai catálogo de disciplinas por departamento.",
        "script": "src/extractors/sigaa/seed/get_materias.py",
        "fields": [],
    },
    {
        "id": "sigaa_turmas",
        "step": 3,
        "group": "Fluxo Principal (SIGAA → Banco)",
        "title": "3. Raspar Turmas (SIGAA)",
        "description": "Passo principal: raspa turmas abertas, vagas, horários e múltiplos docentes no SIGAA.",
        "script": "src/extractors/sigaa/seed/get_classes.py",
        "fields": [
            {"name": "ano", "label": "Ano (--ano)", "type": "number", "placeholder": "Padrão SIGAA (ex: 2027)"},
            {
                "name": "periodo",
                "label": "Período (--periodo)",
                "type": "select",
                "default": "",
                "options": [
                    {"value": "", "label": "Padrão do SIGAA"},
                    {"value": "1", "label": "1 (1º semestre)"},
                    {"value": "2", "label": "2 (2º semestre)"},
                    {"value": "3", "label": "3 (Verão)"},
                    {"value": "4", "label": "4"},
                ],
            },
            {"name": "depts", "label": "Departamentos (--depts)", "type": "text", "placeholder": "Vazio = todos (ou ex: CIC, MAT, FCTE)"},
            {"name": "limit_depts", "label": "Limite de Deptos (--limit-depts)", "type": "number", "placeholder": "Vazio = todos (ex: 3 para teste)"},
            {"name": "headless", "label": "Modo Headless (sem janela)", "type": "bool", "default": True},
            {"name": "include_pos", "label": "Incluir Pós-Graduação (--include-pos)", "type": "flag", "flag": "--include-pos", "default": False},
            {"name": "output", "label": "Arquivo de Saída (--output)", "type": "text", "placeholder": "Padrão: data/raw/sigaa/sigaa_classes.json"},
        ],
    },
    {
        "id": "sigaa_cleaner",
        "step": 4,
        "group": "Fluxo Principal (SIGAA → Banco)",
        "title": "4. Higienizar Dados",
        "description": "Normaliza docentes e turmas (gera data/processed/sigaa_turmas.json).",
        "script": "src/transformers/sigaa_cleaner.py",
        "fields": [],
    },
    {
        "id": "loader_turmas",
        "step": 5,
        "group": "Fluxo Principal (SIGAA → Banco)",
        "title": "5. Carregar Turmas no Banco",
        "description": "Salva as turmas no PostgreSQL Local (ou Supabase) e sincroniza turmas_professores.",
        "script": "src/loaders/postgres_loader.py",
        "base_args": ["--turmas"],
        "fields": [
            {
                "name": "target",
                "label": "Banco de Destino (--target)",
                "type": "select",
                "default": "local",
                "options": [
                    {"value": "", "label": "Padrão (.env DB_TARGET)"},
                    {"value": "local", "label": "PostgreSQL Local"},
                    {"value": "supabase", "label": "Supabase (Produção)"},
                ],
            },
            {"name": "semestre", "label": "Semestre (--semestre)", "type": "text", "default": "2027.1"},
            {"name": "file", "label": "Arquivo JSON (--file)", "type": "text", "placeholder": "Padrão: sigaa_turmas.json"},
            {"name": "limit", "label": "Limite de Registros (--limit)", "type": "number", "placeholder": "Opcional"},
        ],
    },
    {
        "id": "loader_seletivo",
        "group": "Banco de Dados (Avançado)",
        "title": "Carga Seletiva (PostgreSQL)",
        "description": "Escolha exatamente quais entidades enviar ao banco de dados.",
        "script": "src/loaders/postgres_loader.py",
        "fields": [
            {
                "name": "target",
                "label": "Banco de Destino (--target)",
                "type": "select",
                "default": "local",
                "options": [
                    {"value": "", "label": "Padrão (.env DB_TARGET)"},
                    {"value": "local", "label": "PostgreSQL Local"},
                    {"value": "supabase", "label": "Supabase (Produção)"},
                ],
            },
            {"name": "all", "label": "Todas as Entidades (--all)", "type": "flag", "flag": "--all", "default": False},
            {"name": "campi", "label": "Campi (--campi)", "type": "flag", "flag": "--campi", "default": False},
            {"name": "deptos", "label": "Departamentos (--deptos)", "type": "flag", "flag": "--deptos", "default": False},
            {"name": "materias", "label": "Matérias (--materias)", "type": "flag", "flag": "--materias", "default": False},
            {"name": "professores", "label": "Professores (--professores)", "type": "flag", "flag": "--professores", "default": False},
            {"name": "turmas", "label": "Turmas (--turmas)", "type": "flag", "flag": "--turmas", "default": False},
            {"name": "curriculos", "label": "Currículos (--curriculos)", "type": "flag", "flag": "--curriculos", "default": False},
            {"name": "semestre", "label": "Semestre (--semestre)", "type": "text", "default": "2027.1"},
            {"name": "limit", "label": "Limite de Registros (--limit)", "type": "number", "placeholder": "Opcional"},
        ],
    },
    {
        "id": "loader_all",
        "group": "Banco de Dados (Avançado)",
        "title": "Carregar Tudo no Banco",
        "description": "Executa carga completa via main.py (campi, deptos, matérias, professores e turmas).",
        "script": "main.py",
        "base_args": ["--source", "db", "--load-db"],
        "fields": [
            {
                "name": "target",
                "label": "Banco de Destino (--target)",
                "type": "select",
                "default": "local",
                "options": [
                    {"value": "", "label": "Padrão (.env DB_TARGET)"},
                    {"value": "local", "label": "PostgreSQL Local"},
                    {"value": "supabase", "label": "Supabase (Produção)"},
                ],
            },
            {"name": "limit", "label": "Limite de Registros (--limit)", "type": "number", "placeholder": "Opcional"},
        ],
    },
    {
        "id": "sigaa_docentes",
        "group": "Outros Extratores & Qualidade",
        "title": "Pipeline SIGAA (main.py)",
        "description": "Executa orquestrador SIGAA (docentes via Scrapy, turmas via Selenium e limpeza).",
        "script": "main.py",
        "base_args": ["--source", "sigaa"],
        "fields": [
            {"name": "scrape_sigaa", "label": "Raspar Docentes (--scrape-sigaa)", "type": "flag", "flag": "--scrape-sigaa", "default": False},
            {"name": "scrape_classes", "label": "Raspar Turmas (--scrape-classes)", "type": "flag", "flag": "--scrape-classes", "default": True},
            {"name": "limit_depts", "label": "Limite de Deptos (--limit-depts)", "type": "number", "placeholder": "Ex: 5"},
            {"name": "limit", "label": "Limite de Registros (--limit)", "type": "number", "placeholder": "Opcional"},
            {"name": "skip_scrape", "label": "Pular Rede (--skip-scrape)", "type": "flag", "flag": "--skip-scrape", "default": False},
        ],
    },
    {
        "id": "sigaa_curriculos",
        "group": "Outros Extratores & Qualidade",
        "title": "Raspar Currículos (SIGAA)",
        "description": "Extrai matrizes curriculares ativas dos cursos de graduação via HTTP puro.",
        "script": "src/extractors/sigaa/seed/get_curriculos.py",
        "fields": [
            {"name": "course_id", "label": "IDs de Cursos (--course-id)", "type": "text", "placeholder": "Vazio = todos (ex: 414639 414924)"},
            {"name": "limit", "label": "Limite de Cursos (--limit)", "type": "number", "placeholder": "Opcional"},
            {"name": "delay", "label": "Delay em segundos (--delay)", "type": "text", "default": "0.2"},
            {"name": "resume", "label": "Retomar (--resume)", "type": "flag", "flag": "--resume", "default": False},
            {"name": "output", "label": "Arquivo de Saída (--output)", "type": "text", "placeholder": "Padrão: data/processed/sigaa_curriculos.json"},
        ],
    },
    {
        "id": "loader_curriculos",
        "group": "Banco de Dados (Avançado)",
        "title": "Carregar Currículos no Banco",
        "description": "Popula cursos_graduacao e matrizes_curriculares no PostgreSQL.",
        "script": "src/loaders/postgres_loader.py",
        "base_args": ["--curriculos"],
        "fields": [
            {
                "name": "target",
                "label": "Banco de Destino (--target)",
                "type": "select",
                "default": "local",
                "options": [
                    {"value": "", "label": "Padrão (.env DB_TARGET)"},
                    {"value": "local", "label": "PostgreSQL Local"},
                    {"value": "supabase", "label": "Supabase (Produção)"},
                ],
            },
            {"name": "file", "label": "Arquivo JSON (--file)", "type": "text", "placeholder": "Padrão: data/processed/sigaa_curriculos.json"},
            {"name": "all_active_curriculos", "label": "Todos ativos (--all-active-curriculos)", "type": "flag", "flag": "--all-active-curriculos", "default": False},
            {"name": "limit", "label": "Limite de Registros (--limit)", "type": "number", "placeholder": "Opcional"},
        ],
    },
    {
        "id": "sigaa_teacher_links",
        "group": "Outros Extratores & Qualidade",
        "title": "Links de Docentes (SIGAA)",
        "description": "Coleta links de perfil público dos docentes no SIGAA.",
        "script": "src/extractors/sigaa/seed/get_teacher_links.py",
        "fields": [],
    },
    {
        "id": "social_pipeline",
        "group": "Outros Extratores & Qualidade",
        "title": "Raspagem Social (Facebook)",
        "description": "Extrai e processa relatos de alunos no Facebook via Playwright.",
        "script": "main.py",
        "base_args": ["--source", "social"],
        "fields": [
            {"name": "scrape_facebook", "label": "Forçar Nova Raspagem (--scrape-facebook)", "type": "flag", "flag": "--scrape-facebook", "default": False},
            {"name": "skip_scrape", "label": "Pular Rede (--skip-scrape)", "type": "flag", "flag": "--skip-scrape", "default": False},
            {"name": "limit", "label": "Limite de Posts (--limit)", "type": "number", "placeholder": "Opcional"},
        ],
    },
    {
        "id": "legacy_pipeline",
        "group": "Outros Extratores & Qualidade",
        "title": "Pipeline Legacy (UnBook 1.0)",
        "description": "Processa e normaliza avaliações históricas do formulário antigo.",
        "script": "main.py",
        "base_args": ["--source", "legacy"],
        "fields": [
            {"name": "limit", "label": "Limite de Registros (--limit)", "type": "number", "placeholder": "Opcional"},
        ],
    },
    {
        "id": "pipeline_all",
        "group": "Outros Extratores & Qualidade",
        "title": "Pipeline Global (main.py)",
        "description": "Orquestra SIGAA, Social, Legacy e Banco de Dados em uma única execução.",
        "script": "main.py",
        "base_args": ["--source", "all"],
        "fields": [
            {
                "name": "target",
                "label": "Banco de Destino (--target)",
                "type": "select",
                "default": "local",
                "options": [
                    {"value": "", "label": "Padrão (.env DB_TARGET)"},
                    {"value": "local", "label": "PostgreSQL Local"},
                    {"value": "supabase", "label": "Supabase (Produção)"},
                ],
            },
            {"name": "scrape_sigaa", "label": "Raspar Docentes (--scrape-sigaa)", "type": "flag", "flag": "--scrape-sigaa", "default": False},
            {"name": "scrape_classes", "label": "Raspar Turmas (--scrape-classes)", "type": "flag", "flag": "--scrape-classes", "default": False},
            {"name": "scrape_facebook", "label": "Raspar Facebook (--scrape-facebook)", "type": "flag", "flag": "--scrape-facebook", "default": False},
            {"name": "skip_scrape", "label": "Pular Rede (--skip-scrape)", "type": "flag", "flag": "--skip-scrape", "default": False},
            {"name": "load_db", "label": "Carregar no Banco (--load-db)", "type": "flag", "flag": "--load-db", "default": False},
            {"name": "limit_depts", "label": "Limite de Deptos (--limit-depts)", "type": "number", "placeholder": "Opcional"},
            {"name": "limit", "label": "Limite de Registros (--limit)", "type": "number", "placeholder": "Opcional"},
        ],
    },
    {
        "id": "run_tests",
        "group": "Outros Extratores & Qualidade",
        "title": "Executar Testes (pytest)",
        "description": "Roda a suíte de testes unitários do pipeline.",
        "script": "-m",
        "base_args": ["pytest", "-v"],
        "fields": [],
    },
    {
        "id": "custom",
        "group": "Outros Extratores & Qualidade",
        "title": "Comando Livre (Python)",
        "description": "Execute qualquer script Python ou módulo do pipeline manualmente.",
        "script": "<custom>",
        "fields": [],
    },
]


ANSI_ESCAPE_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")


class ProcessManager:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self.process: subprocess.Popen[str] | None = None
        self.logs: list[str] = []
        self.command_str: str = ""
        self.status: str = "idle"  # idle | running | success | error | stopped
        self.exit_code: int | None = None
        self.started_at: float | None = None
        self.finished_at: float | None = None

    def _append_log(self, line: str) -> None:
        clean = ANSI_ESCAPE_RE.sub("", line.rstrip("\n"))
        with self._lock:
            self.logs.append(clean)
            if len(self.logs) > 4000:
                self.logs = self.logs[-3000:]

    def start(self, cmd: list[str]) -> tuple[bool, str]:
        with self._lock:
            if self.process is not None and self.process.poll() is None:
                return False, "Já existe um processo em execução. Pare-o antes de iniciar outro."

            self.logs = [f"$ {' '.join(cmd)}", ""]
            self.command_str = " ".join(cmd)
            self.status = "running"
            self.exit_code = None
            self.started_at = time.time()
            self.finished_at = None

            env = os.environ.copy()
            env["PYTHONUNBUFFERED"] = "1"
            env["PYTHONIOENCODING"] = "utf-8"
            env["NO_COLOR"] = "1"
            existing_pp = env.get("PYTHONPATH", "")
            env["PYTHONPATH"] = f"{BASE_DIR}{os.pathsep}{existing_pp}" if existing_pp else str(BASE_DIR)

            self.process = subprocess.Popen(
                cmd,
                cwd=str(BASE_DIR),
                stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
                env=env,
                start_new_session=True,
            )

        threading.Thread(target=self._reader_loop, daemon=True).start()
        return True, "Processo iniciado."

    def _reader_loop(self) -> None:
        proc = self.process
        if not proc or not proc.stdout:
            return
        try:
            for line in proc.stdout:
                self._append_log(line)
        finally:
            code = proc.wait()
            with self._lock:
                self.exit_code = code
                self.finished_at = time.time()
                if self.status != "stopped":
                    self.status = "success" if code == 0 else "error"
                self._append_log("")
                self._append_log(f"[Finalizado com código {code}]")

    def stop(self) -> tuple[bool, str]:
        with self._lock:
            proc = self.process
            if proc is None or proc.poll() is not None:
                return False, "Nenhum processo em execução."
            self.status = "stopped"
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
            except Exception:
                proc.terminate()
            self.logs.append("[Processo interrompido pelo usuário]")
            return True, "Sinal de parada enviado."

    def snapshot(self, offset: int = 0) -> dict[str, Any]:
        with self._lock:
            running = self.process is not None and self.process.poll() is None
            elapsed = 0.0
            if self.started_at is not None:
                end = time.time() if running else (self.finished_at or time.time())
                elapsed = max(0.0, end - self.started_at)
            return {
                "running": running,
                "status": self.status,
                "exit_code": self.exit_code,
                "command": self.command_str,
                "elapsed_seconds": round(elapsed, 1),
                "total_lines": len(self.logs),
                "lines": self.logs[offset:],
            }


MANAGER = ProcessManager()


def build_command_from_payload(payload: dict[str, Any]) -> list[str]:
    preset_id = payload.get("preset_id")
    custom_args = (payload.get("custom_args") or "").strip()

    if preset_id == "custom":
        parts = shlex.split(custom_args)
        if not parts:
            raise ValueError("Informe o comando ou script Python para execução.")
        return [PYTHON_BIN, *parts]

    preset = next((p for p in PRESETS if p["id"] == preset_id), None)
    if not preset:
        raise ValueError("Preset não encontrado.")

    cmd = [PYTHON_BIN, preset["script"], *preset.get("base_args", [])]
    params = payload.get("params") or {}

    for field in preset.get("fields", []):
        name = field["name"]
        ftype = field["type"]
        val = params.get(name)

        if ftype == "flag":
            if val:
                cmd.append(field["flag"])
        elif ftype == "bool":
            if name == "headless" and val is False:
                cmd.append("--no-headless")
        elif ftype == "number":
            if val is not None and str(val).strip() != "":
                flag_name = f"--{name.replace('_', '-')}"
                cmd.extend([flag_name, str(int(val))])
        elif ftype in ("text", "select"):
            if val is not None and str(val).strip() != "":
                flag_name = f"--{name.replace('_', '-')}"
                cmd.extend([flag_name, str(val).strip()])

    if custom_args:
        cmd.extend(shlex.split(custom_args))
    return cmd


def list_json_files() -> list[dict[str, Any]]:
    files: list[dict[str, Any]] = []
    if not DATA_DIR.exists():
        return files
    for p in sorted(DATA_DIR.rglob("*.json")):
        rel = str(p.relative_to(BASE_DIR))
        size_kb = round(p.stat().st_size / 1024, 1)
        files.append({"path": rel, "size_kb": size_kb})
    return files


def inspect_json_file(rel_path: str, query: str = "", only_multi: bool = False, limit: int = 40) -> dict[str, Any]:
    target = (BASE_DIR / rel_path).resolve()
    if not str(target).startswith(str(DATA_DIR.resolve())) or not target.exists():
        raise FileNotFoundError("Arquivo não encontrado em data/.")

    with open(target, "r", encoding="utf-8") as f:
        data = json.load(f)

    if not isinstance(data, list):
        return {"total": 1, "filtered": 1, "items": [data]}

    items = data
    if only_multi:
        items = [
            row for row in items
            if isinstance(row, dict)
            and isinstance(row.get("docentes"), list)
            and len(row["docentes"]) > 1
        ]

    if query:
        q = query.lower()
        items = [row for row in items if q in json.dumps(row, ensure_ascii=False).lower()]

    return {
        "total": len(data),
        "filtered": len(items),
        "items": items[:limit],
    }


HTML_PAGE = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>UnBook 2.0 — Scraper &amp; Pipeline IDE</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --primary: #1349EB;
      --secondary: #009A5E;
      --warning: #F1C321;
      --ribbon: #FAE100;
      --danger: #FE4141;
      --dark: #1F1F1F;
      --charcoal: #272725;
      --muted: #707070;
      --border-light: #D9D9D9;
      --bg: #F6F6F5;
      --surface: #FFFFFF;
      --card: #EFEDE1;
      --card-alt: #F3EBE4;
      --card-warm: #FCFAEC;
      --line-teal: rgba(57, 167, 175, 0.24);
      --margin-red: rgba(254, 65, 65, 0.35);
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif;
      background-color: var(--bg);
      color: var(--charcoal);
      display: flex;
      height: 100vh;
      overflow: hidden;
    }

    /* Sidebar */
    .sidebar {
      width: 316px;
      background: var(--card-warm);
      border-right: 2px solid var(--dark);
      padding: 18px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      z-index: 2;
    }

    .brand {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-bottom: 14px;
      border-bottom: 2px dashed var(--border-light);
    }

    .brand-logo-wrap {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .brand-sub {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      align-self: flex-start;
      background: var(--ribbon);
      color: var(--dark);
      border: 2px solid var(--dark);
      box-shadow: 2px 2px 0px var(--dark);
      border-radius: 4px;
      padding: 3px 9px;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.6px;
      text-transform: uppercase;
    }

    .group-title {
      font-size: 11px;
      font-weight: 900;
      text-transform: uppercase;
      color: var(--muted);
      letter-spacing: 0.8px;
      margin: 10px 0 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .group-title::before {
      content: '';
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 2px;
      background: var(--primary);
      border: 1.5px solid var(--dark);
    }

    .preset-btn {
      width: 100%;
      text-align: left;
      background: var(--surface);
      border: 2px solid var(--dark);
      box-shadow: 3px 3px 0px var(--dark);
      color: var(--charcoal);
      padding: 10px 12px;
      border-radius: 6px;
      cursor: pointer;
      margin-bottom: 8px;
      transition: transform 0.14s ease, box-shadow 0.14s ease, background 0.14s ease;
    }

    .preset-btn:hover {
      transform: translate(-1px, -1px);
      box-shadow: 4px 4px 0px var(--dark);
      background: var(--card-alt);
    }

    .preset-btn.active {
      background: var(--secondary);
      color: #FFFFFF;
      transform: translate(1px, 1px);
      box-shadow: 2px 2px 0px var(--dark);
    }

    .preset-btn strong {
      display: block;
      font-size: 13px;
      font-weight: 800;
      margin-bottom: 2px;
    }

    .preset-btn span {
      display: block;
      font-size: 11px;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .preset-btn.active span {
      color: rgba(255, 255, 255, 0.88);
    }

    /* Main area with Notebook ruled background */
    .main {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background-color: var(--bg);
      background-image:
        linear-gradient(to right, transparent 47px, var(--margin-red) 47px, var(--margin-red) 48.5px, transparent 48.5px),
        repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, var(--line-teal) 35px, var(--line-teal) 36px);
    }

    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 24px;
      background: var(--surface);
      border-bottom: 2px solid var(--dark);
      gap: 12px;
      z-index: 1;
    }

    .tabs {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .timer-pill {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 12px;
      font-weight: 700;
      padding: 6px 11px;
      border-radius: 4px;
      background: var(--card-warm);
      border: 2px solid var(--dark);
      color: var(--charcoal);
    }

    .status-pill {
      font-size: 12px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 6px 14px;
      border-radius: 4px;
      background: var(--card);
      border: 2px solid var(--dark);
      box-shadow: 2px 2px 0px var(--dark);
      color: var(--charcoal);
    }

    .status-running { background: var(--primary); color: #FFFFFF; }
    .status-success { background: var(--secondary); color: #FFFFFF; }
    .status-error { background: var(--danger); color: #FFFFFF; }
    .status-stopped { background: var(--warning); color: var(--dark); }

    /* Cartoon Button */
    .btn {
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border: 2px solid var(--dark);
      border-radius: 4px;
      padding: 9px 18px;
      font-family: 'Inter', sans-serif;
      font-weight: 900;
      font-size: 12.5px;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      cursor: pointer;
      box-shadow: 4px 4px 0px var(--dark);
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.15s ease;
      user-select: none;
    }

    .btn::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.38) 50%, rgba(255,255,255,0) 100%);
      transform: translateX(-110%);
      transition: transform 0.5s ease-out;
      pointer-events: none;
    }

    .btn:hover:not(:disabled) {
      transform: translateY(-2px) scale(1.02);
      box-shadow: 6px 6px 0px var(--dark);
    }

    .btn:hover:not(:disabled)::after {
      transform: translateX(110%);
    }

    .btn:active:not(:disabled) {
      transform: translate(2px, 2px) scale(0.98);
      box-shadow: 1px 1px 0px var(--dark);
    }

    .btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      box-shadow: 2px 2px 0px var(--dark);
    }

    .btn-sm {
      padding: 6px 12px;
      font-size: 11px;
      box-shadow: 3px 3px 0px var(--dark);
    }

    .btn-primary { background: var(--primary); color: #FFFFFF; }
    .btn-run { background: var(--secondary); color: #FFFFFF; }
    .btn-stop { background: var(--danger); color: #FFFFFF; }
    .btn-warning { background: var(--warning); color: var(--dark); }
    .btn-white { background: var(--surface); color: var(--dark); }

    .tab-btn {
      background: var(--surface);
      color: var(--charcoal);
      box-shadow: 3px 3px 0px var(--dark);
    }
    .tab-btn.active {
      background: var(--primary);
      color: #FFFFFF;
    }

    /* Workflow Stepper */
    .flow-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      background: var(--card-warm);
      border: 2px solid var(--dark);
      box-shadow: 4px 4px 0px var(--dark);
      border-radius: 8px;
      padding: 10px 14px;
    }

    .flow-step {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 4px;
      border: 2px solid var(--dark);
      background: var(--surface);
      color: var(--charcoal);
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
    }

    .flow-step.active {
      background: var(--primary);
      color: #FFFFFF;
    }

    .flow-arrow {
      font-weight: 900;
      color: var(--muted);
      font-size: 12px;
    }

    /* Workspace */
    .workspace {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 18px 24px 20px 64px;
      gap: 16px;
      overflow: hidden;
    }

    .config-card {
      background: var(--surface);
      border: 2px solid var(--dark);
      box-shadow: 5px 5px 0px var(--dark);
      border-radius: 8px;
      padding: 16px 18px;
    }

    .config-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 2px dashed var(--border-light);
    }

    .config-header h2 {
      margin: 0 0 4px;
      font-size: 18px;
      font-weight: 900;
      color: var(--charcoal);
    }

    .config-header p {
      margin: 0;
      font-size: 13px;
      color: var(--muted);
    }

    .script-tag {
      display: inline-block;
      margin-top: 6px;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 11px;
      font-weight: 700;
      background: var(--card);
      border: 1.5px solid var(--dark);
      border-radius: 4px;
      padding: 2px 8px;
      color: var(--charcoal);
    }

    .fields-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
      margin-bottom: 14px;
    }

    .field label {
      display: block;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: var(--charcoal);
      margin-bottom: 5px;
    }

    .field input[type="text"],
    .field input[type="number"],
    select {
      width: 100%;
      padding: 8px 10px;
      border-radius: 5px;
      border: 2px solid var(--dark);
      background: var(--card-warm);
      color: var(--charcoal);
      font-size: 13px;
      font-weight: 600;
      outline: none;
      transition: border-color 0.15s, background 0.15s;
    }

    .field input[type="text"]:focus,
    .field input[type="number"]:focus,
    select:focus {
      border-color: var(--primary);
      background: var(--surface);
    }

    .checkbox-row {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 10px;
      margin-top: 16px;
      background: var(--card-warm);
      border: 2px solid var(--dark);
      border-radius: 5px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }

    .checkbox-row input[type="checkbox"] {
      width: 16px;
      height: 16px;
      accent-color: var(--secondary);
      cursor: pointer;
    }

    .cmd-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .cmd-preview {
      flex: 1;
      min-width: 240px;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 12px;
      font-weight: 600;
      background: var(--dark);
      border: 2px solid var(--dark);
      padding: 9px 12px;
      border-radius: 5px;
      color: var(--ribbon);
      overflow-x: auto;
      white-space: nowrap;
    }

    /* Terminal Frame */
    .terminal-card {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: var(--dark);
      border: 2px solid var(--dark);
      box-shadow: 5px 5px 0px var(--dark);
      border-radius: 8px;
      overflow: hidden;
      min-height: 180px;
    }

    .terminal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px;
      background: var(--charcoal);
      border-bottom: 2px solid #000000;
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 700;
      gap: 12px;
    }

    .terminal-dots {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      border: 1.5px solid #000000;
    }
    .dot-red { background: var(--danger); }
    .dot-yellow { background: var(--ribbon); }
    .dot-green { background: var(--secondary); }

    .terminal-tools {
      display: flex;
      align-items: center;
      gap: 14px;
      font-size: 11.5px;
      color: #D9D9D9;
    }

    .terminal-tools label {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
    }

    .terminal {
      flex: 1;
      background: #141413;
      padding: 14px 16px;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 12.5px;
      line-height: 1.55;
      overflow-y: auto;
      white-space: pre-wrap;
      color: #F6F6F5;
    }

    /* Data Inspector */
    .inspector-wrap {
      display: none;
      flex: 1;
      flex-direction: column;
      gap: 14px;
      overflow: hidden;
    }

    .inspector-controls {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      background: var(--surface);
      border: 2px solid var(--dark);
      box-shadow: 4px 4px 0px var(--dark);
      border-radius: 8px;
      padding: 12px 14px;
    }

    .inspector-controls input[type="text"] {
      padding: 8px 10px;
      border-radius: 5px;
      border: 2px solid var(--dark);
      background: var(--card-warm);
      color: var(--charcoal);
      font-size: 13px;
      font-weight: 600;
    }

    .stats-badge {
      font-size: 12px;
      font-weight: 800;
      background: var(--card-warm);
      border: 2px solid var(--dark);
      border-radius: 4px;
      padding: 5px 10px;
      color: var(--charcoal);
    }

    .json-output {
      flex: 1;
      margin: 0;
      background: #141413;
      color: #F6F6F5;
      border: 2px solid var(--dark);
      box-shadow: 5px 5px 0px var(--dark);
      border-radius: 8px;
      padding: 16px;
      overflow-y: auto;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 12.5px;
      line-height: 1.5;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>
  <aside class="sidebar">
    <div class="brand">
      <div class="brand-logo-wrap">
        <!-- Logo Oficial UnBook 2.0 -->
        <svg width="168" height="46" viewBox="0 0 725 199" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="UnBook 2.0">
          <defs>
            <clipPath id="unbook_ide_clip">
              <path d="M73.4786 151.755C54.2613 151.755 39.2594 146.485 28.4729 135.947C17.6864 125.408 12.2931 110.468 12.2931 91.127V18.9691H49.116V90.0112C49.116 101.17 51.2857 109.166 55.6251 114.002C60.0884 118.837 66.1636 121.255 73.8505 121.255C81.5374 121.255 87.5506 118.837 91.89 114.002C96.2294 109.166 98.3991 101.17 98.3991 90.0112V18.9691H134.664V91.127C134.664 110.468 129.271 125.408 118.484 135.947C107.698 146.485 92.6959 151.755 73.4786 151.755ZM139.338 149.151V48.353H172.999V76.993L166.49 68.6242C170.334 61.3092 175.603 55.854 182.298 52.2585C188.993 48.539 196.556 46.6792 204.987 46.6792C212.798 46.6792 219.865 48.291 226.188 51.5146C232.511 54.6141 237.47 59.4495 241.066 66.0205C244.785 72.5916 246.645 81.0844 246.645 91.499V149.151H211.31V97.2642C211.31 90.0732 209.822 84.8659 206.847 81.6423C203.995 78.2948 199.966 76.621 194.758 76.621C191.039 76.621 187.629 77.4889 184.53 79.2247C181.43 80.8365 179.012 83.3781 177.277 86.8496C175.541 90.3211 174.673 94.8465 174.673 100.426V149.151H139.338ZM251.906 149.151V18.9691H318.485C335.594 18.9691 348.364 22.1307 356.795 28.4538C365.226 34.6529 369.442 42.8358 369.442 53.0024C369.442 59.6974 367.644 65.5866 364.048 70.6699C360.577 75.6292 355.617 79.5966 349.17 82.5722C342.847 85.4238 335.284 86.8496 326.482 86.8496L330.201 77.9229C339.376 77.9229 347.373 79.3487 354.192 82.2003C361.011 84.9279 366.28 88.9573 369.999 94.2886C373.843 99.4958 375.765 105.881 375.765 113.444C375.765 124.726 371.177 133.529 362.003 139.852C352.952 146.051 339.686 149.151 322.204 149.151H251.906ZM288.357 122.557H319.229C325.552 122.557 330.325 121.503 333.549 119.395C336.896 117.163 338.57 113.816 338.57 109.352C338.57 104.889 336.896 101.604 333.549 99.4958C330.325 97.2642 325.552 96.1483 319.229 96.1483H285.753V70.6699H313.649C319.848 70.6699 324.498 69.616 327.597 67.5083C330.697 65.4006 332.247 62.2391 332.247 58.0237C332.247 53.8082 330.697 50.7087 327.597 48.725C324.498 46.6172 319.848 45.5634 313.649 45.5634H288.357V122.557ZM425.151 150.825C414.116 150.825 404.322 148.593 395.767 144.13C387.212 139.666 380.455 133.529 375.496 125.718C370.661 117.783 368.243 108.733 368.243 98.566C368.243 88.3994 370.661 79.4107 375.496 71.5997C380.455 63.7888 387.212 57.7137 395.767 53.3743C404.322 48.9109 414.116 46.6792 425.151 46.6792C436.185 46.6792 445.98 48.9109 454.535 53.3743C463.214 57.7137 469.971 63.7888 474.806 71.5997C479.641 79.4107 482.059 88.3994 482.059 98.566C482.059 108.733 479.641 117.783 474.806 125.718C469.971 133.529 463.214 139.666 454.535 144.13C445.98 148.593 436.185 150.825 425.151 150.825ZM425.151 122.743C429.242 122.743 432.838 121.813 435.937 119.953C439.161 118.093 441.703 115.366 443.562 111.77C445.422 108.051 446.352 103.649 446.352 98.566C446.352 93.4827 445.422 89.2053 443.562 85.7338C441.703 82.1383 439.161 79.4107 435.937 77.5509C432.838 75.6912 429.242 74.7613 425.151 74.7613C421.183 74.7613 417.588 75.6912 414.364 77.5509C411.265 79.4107 408.723 82.1383 406.739 85.7338C404.88 89.2053 403.95 93.4827 403.95 98.566C403.95 103.649 404.88 108.051 406.739 111.77C408.723 115.366 411.265 118.093 414.364 119.953C417.588 121.813 421.183 122.743 425.151 122.743ZM530.415 150.825C519.381 150.825 509.586 148.593 501.031 144.13C492.476 139.666 485.719 133.529 480.76 125.718C475.925 117.783 473.507 108.733 473.507 98.566C473.507 88.3994 475.925 79.4107 480.76 71.5997C485.719 63.7888 492.476 57.7137 501.031 53.3743C509.586 48.9109 519.381 46.6792 530.415 46.6792C541.449 46.6792 551.244 48.9109 559.799 53.3743C568.478 57.7137 575.235 63.7888 580.07 71.5997C584.905 79.4107 587.323 88.3994 587.323 98.566C587.323 108.733 584.905 117.783 580.07 125.718C575.235 133.529 568.478 139.666 559.799 144.13C551.244 148.593 541.449 150.825 530.415 150.825ZM530.415 122.743C534.506 122.743 538.102 121.813 541.202 119.953C544.425 118.093 546.967 115.366 548.826 111.77C550.686 108.051 551.616 103.649 551.616 98.566C551.616 93.4827 550.686 89.2053 548.826 85.7338C546.967 82.1383 544.425 79.4107 541.202 77.5509C538.102 75.6912 534.506 74.7613 530.415 74.7613C526.448 74.7613 522.852 75.6912 519.629 77.5509C516.529 79.4107 513.987 82.1383 512.004 85.7338C510.144 89.2053 509.214 93.4827 509.214 98.566C509.214 103.649 510.144 108.051 512.004 111.77C513.987 115.366 516.529 118.093 519.629 119.953C522.852 121.813 526.448 122.743 530.415 122.743ZM614.478 130.553L615.408 88.3374L656.508 48.353H698.352L652.789 95.4044L634.749 109.91L614.478 130.553ZM585.094 149.151V11.1582H620.429V149.151H585.094ZM659.112 149.151L628.24 110.468L650.185 83.3161L701.886 149.151H659.112Z" />
            </clipPath>
          </defs>
          <path d="M73.4786 151.755C54.2613 151.755 39.2594 146.485 28.4729 135.947C17.6864 125.408 12.2931 110.468 12.2931 91.127V18.9691H49.116V90.0112C49.116 101.17 51.2857 109.166 55.6251 114.002C60.0884 118.837 66.1636 121.255 73.8505 121.255C81.5374 121.255 87.5506 118.837 91.89 114.002C96.2294 109.166 98.3991 101.17 98.3991 90.0112V18.9691H134.664V91.127C134.664 110.468 129.271 125.408 118.484 135.947C107.698 146.485 92.6959 151.755 73.4786 151.755ZM139.338 149.151V48.353H172.999V76.993L166.49 68.6242C170.334 61.3092 175.603 55.854 182.298 52.2585C188.993 48.539 196.556 46.6792 204.987 46.6792C212.798 46.6792 219.865 48.291 226.188 51.5146C232.511 54.6141 237.47 59.4495 241.066 66.0205C244.785 72.5916 246.645 81.0844 246.645 91.499V149.151H211.31V97.2642C211.31 90.0732 209.822 84.8659 206.847 81.6423C203.995 78.2948 199.966 76.621 194.758 76.621C191.039 76.621 187.629 77.4889 184.53 79.2247C181.43 80.8365 179.012 83.3781 177.277 86.8496C175.541 90.3211 174.673 94.8465 174.673 100.426V149.151H139.338ZM251.906 149.151V18.9691H318.485C335.594 18.9691 348.364 22.1307 356.795 28.4538C365.226 34.6529 369.442 42.8358 369.442 53.0024C369.442 59.6974 367.644 65.5866 364.048 70.6699C360.577 75.6292 355.617 79.5966 349.17 82.5722C342.847 85.4238 335.284 86.8496 326.482 86.8496L330.201 77.9229C339.376 77.9229 347.373 79.3487 354.192 82.2003C361.011 84.9279 366.28 88.9573 369.999 94.2886C373.843 99.4958 375.765 105.881 375.765 113.444C375.765 124.726 371.177 133.529 362.003 139.852C352.952 146.051 339.686 149.151 322.204 149.151H251.906ZM288.357 122.557H319.229C325.552 122.557 330.325 121.503 333.549 119.395C336.896 117.163 338.57 113.816 338.57 109.352C338.57 104.889 336.896 101.604 333.549 99.4958C330.325 97.2642 325.552 96.1483 319.229 96.1483H285.753V70.6699H313.649C319.848 70.6699 324.498 69.616 327.597 67.5083C330.697 65.4006 332.247 62.2391 332.247 58.0237C332.247 53.8082 330.697 50.7087 327.597 48.725C324.498 46.6172 319.848 45.5634 313.649 45.5634H288.357V122.557ZM425.151 150.825C414.116 150.825 404.322 148.593 395.767 144.13C387.212 139.666 380.455 133.529 375.496 125.718C370.661 117.783 368.243 108.733 368.243 98.566C368.243 88.3994 370.661 79.4107 375.496 71.5997C380.455 63.7888 387.212 57.7137 395.767 53.3743C404.322 48.9109 414.116 46.6792 425.151 46.6792C436.185 46.6792 445.98 48.9109 454.535 53.3743C463.214 57.7137 469.971 63.7888 474.806 71.5997C479.641 79.4107 482.059 88.3994 482.059 98.566C482.059 108.733 479.641 117.783 474.806 125.718C469.971 133.529 463.214 139.666 454.535 144.13C445.98 148.593 436.185 150.825 425.151 150.825ZM425.151 122.743C429.242 122.743 432.838 121.813 435.937 119.953C439.161 118.093 441.703 115.366 443.562 111.77C445.422 108.051 446.352 103.649 446.352 98.566C446.352 93.4827 445.422 89.2053 443.562 85.7338C441.703 82.1383 439.161 79.4107 435.937 77.5509C432.838 75.6912 429.242 74.7613 425.151 74.7613C421.183 74.7613 417.588 75.6912 414.364 77.5509C411.265 79.4107 408.723 82.1383 406.739 85.7338C404.88 89.2053 403.95 93.4827 403.95 98.566C403.95 103.649 404.88 108.051 406.739 111.77C408.723 115.366 411.265 118.093 414.364 119.953C417.588 121.813 421.183 122.743 425.151 122.743ZM530.415 150.825C519.381 150.825 509.586 148.593 501.031 144.13C492.476 139.666 485.719 133.529 480.76 125.718C475.925 117.783 473.507 108.733 473.507 98.566C473.507 88.3994 475.925 79.4107 480.76 71.5997C485.719 63.7888 492.476 57.7137 501.031 53.3743C509.586 48.9109 519.381 46.6792 530.415 46.6792C541.449 46.6792 551.244 48.9109 559.799 53.3743C568.478 57.7137 575.235 63.7888 580.07 71.5997C584.905 79.4107 587.323 88.3994 587.323 98.566C587.323 108.733 584.905 117.783 580.07 125.718C575.235 133.529 568.478 139.666 559.799 144.13C551.244 148.593 541.449 150.825 530.415 150.825ZM530.415 122.743C534.506 122.743 538.102 121.813 541.202 119.953C544.425 118.093 546.967 115.366 548.826 111.77C550.686 108.051 551.616 103.649 551.616 98.566C551.616 93.4827 550.686 89.2053 548.826 85.7338C546.967 82.1383 544.425 79.4107 541.202 77.5509C538.102 75.6912 534.506 74.7613 530.415 74.7613C526.448 74.7613 522.852 75.6912 519.629 77.5509C516.529 79.4107 513.987 82.1383 512.004 85.7338C510.144 89.2053 509.214 93.4827 509.214 98.566C509.214 103.649 510.144 108.051 512.004 111.77C513.987 115.366 516.529 118.093 519.629 119.953C522.852 121.813 526.448 122.743 530.415 122.743ZM614.478 130.553L615.408 88.3374L656.508 48.353H698.352L652.789 95.4044L634.749 109.91L614.478 130.553ZM585.094 149.151V11.1582H620.429V149.151H585.094ZM659.112 149.151L628.24 110.468L650.185 83.3161L701.886 149.151H659.112Z" fill="#1F1F1F" stroke="#1F1F1F" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" transform="translate(0, 8)" />
          <path d="M73.4786 151.755C54.2613 151.755 39.2594 146.485 28.4729 135.947C17.6864 125.408 12.2931 110.468 12.2931 91.127V18.9691H49.116V90.0112C49.116 101.17 51.2857 109.166 55.6251 114.002C60.0884 118.837 66.1636 121.255 73.8505 121.255C81.5374 121.255 87.5506 118.837 91.89 114.002C96.2294 109.166 98.3991 101.17 98.3991 90.0112V18.9691H134.664V91.127C134.664 110.468 129.271 125.408 118.484 135.947C107.698 146.485 92.6959 151.755 73.4786 151.755ZM139.338 149.151V48.353H172.999V76.993L166.49 68.6242C170.334 61.3092 175.603 55.854 182.298 52.2585C188.993 48.539 196.556 46.6792 204.987 46.6792C212.798 46.6792 219.865 48.291 226.188 51.5146C232.511 54.6141 237.47 59.4495 241.066 66.0205C244.785 72.5916 246.645 81.0844 246.645 91.499V149.151H211.31V97.2642C211.31 90.0732 209.822 84.8659 206.847 81.6423C203.995 78.2948 199.966 76.621 194.758 76.621C191.039 76.621 187.629 77.4889 184.53 79.2247C181.43 80.8365 179.012 83.3781 177.277 86.8496C175.541 90.3211 174.673 94.8465 174.673 100.426V149.151H139.338ZM251.906 149.151V18.9691H318.485C335.594 18.9691 348.364 22.1307 356.795 28.4538C365.226 34.6529 369.442 42.8358 369.442 53.0024C369.442 59.6974 367.644 65.5866 364.048 70.6699C360.577 75.6292 355.617 79.5966 349.17 82.5722C342.847 85.4238 335.284 86.8496 326.482 86.8496L330.201 77.9229C339.376 77.9229 347.373 79.3487 354.192 82.2003C361.011 84.9279 366.28 88.9573 369.999 94.2886C373.843 99.4958 375.765 105.881 375.765 113.444C375.765 124.726 371.177 133.529 362.003 139.852C352.952 146.051 339.686 149.151 322.204 149.151H251.906ZM288.357 122.557H319.229C325.552 122.557 330.325 121.503 333.549 119.395C336.896 117.163 338.57 113.816 338.57 109.352C338.57 104.889 336.896 101.604 333.549 99.4958C330.325 97.2642 325.552 96.1483 319.229 96.1483H285.753V70.6699H313.649C319.848 70.6699 324.498 69.616 327.597 67.5083C330.697 65.4006 332.247 62.2391 332.247 58.0237C332.247 53.8082 330.697 50.7087 327.597 48.725C324.498 46.6172 319.848 45.5634 313.649 45.5634H288.357V122.557ZM425.151 150.825C414.116 150.825 404.322 148.593 395.767 144.13C387.212 139.666 380.455 133.529 375.496 125.718C370.661 117.783 368.243 108.733 368.243 98.566C368.243 88.3994 370.661 79.4107 375.496 71.5997C380.455 63.7888 387.212 57.7137 395.767 53.3743C404.322 48.9109 414.116 46.6792 425.151 46.6792C436.185 46.6792 445.98 48.9109 454.535 53.3743C463.214 57.7137 469.971 63.7888 474.806 71.5997C479.641 79.4107 482.059 88.3994 482.059 98.566C482.059 108.733 479.641 117.783 474.806 125.718C469.971 133.529 463.214 139.666 454.535 144.13C445.98 148.593 436.185 150.825 425.151 150.825ZM425.151 122.743C429.242 122.743 432.838 121.813 435.937 119.953C439.161 118.093 441.703 115.366 443.562 111.77C445.422 108.051 446.352 103.649 446.352 98.566C446.352 93.4827 445.422 89.2053 443.562 85.7338C441.703 82.1383 439.161 79.4107 435.937 77.5509C432.838 75.6912 429.242 74.7613 425.151 74.7613C421.183 74.7613 417.588 75.6912 414.364 77.5509C411.265 79.4107 408.723 82.1383 406.739 85.7338C404.88 89.2053 403.95 93.4827 403.95 98.566C403.95 103.649 404.88 108.051 406.739 111.77C408.723 115.366 411.265 118.093 414.364 119.953C417.588 121.813 421.183 122.743 425.151 122.743ZM530.415 150.825C519.381 150.825 509.586 148.593 501.031 144.13C492.476 139.666 485.719 133.529 480.76 125.718C475.925 117.783 473.507 108.733 473.507 98.566C473.507 88.3994 475.925 79.4107 480.76 71.5997C485.719 63.7888 492.476 57.7137 501.031 53.3743C509.586 48.9109 519.381 46.6792 530.415 46.6792C541.449 46.6792 551.244 48.9109 559.799 53.3743C568.478 57.7137 575.235 63.7888 580.07 71.5997C584.905 79.4107 587.323 88.3994 587.323 98.566C587.323 108.733 584.905 117.783 580.07 125.718C575.235 133.529 568.478 139.666 559.799 144.13C551.244 148.593 541.449 150.825 530.415 150.825ZM530.415 122.743C534.506 122.743 538.102 121.813 541.202 119.953C544.425 118.093 546.967 115.366 548.826 111.77C550.686 108.051 551.616 103.649 551.616 98.566C551.616 93.4827 550.686 89.2053 548.826 85.7338C546.967 82.1383 544.425 79.4107 541.202 77.5509C538.102 75.6912 534.506 74.7613 530.415 74.7613C526.448 74.7613 522.852 75.6912 519.629 77.5509C516.529 79.4107 513.987 82.1383 512.004 85.7338C510.144 89.2053 509.214 93.4827 509.214 98.566C509.214 103.649 510.144 108.051 512.004 111.77C513.987 115.366 516.529 118.093 519.629 119.953C522.852 121.813 526.448 122.743 530.415 122.743ZM614.478 130.553L615.408 88.3374L656.508 48.353H698.352L652.789 95.4044L634.749 109.91L614.478 130.553ZM585.094 149.151V11.1582H620.429V149.151H585.094ZM659.112 149.151L628.24 110.468L650.185 83.3161L701.886 149.151H659.112Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="21" stroke-linejoin="round" stroke-linecap="round" />
          <g clip-path="url(#unbook_ide_clip)">
            <rect x="0" y="0" width="725" height="199" fill="#FFFFFF" />
            <g transform="matrix(0.8712 0 0 0.8712 -121.392 -90.6496)">
              <path d="M0 400H1082.16V0H0V400Z" fill="#FFFFFF" />
              <path d="M600.516 145.43C564.679 174.54 525.499 199.767 483.281 220.346C462.418 230.514 439.931 237.544 416.248 240.882C399.408 243.253 382.259 244.446 364.865 244.446V400H709.999H1082.16V1H709.999V56.3522L600.526 145.442L600.516 145.43Z" fill="#009A5E" />
              <path d="M109.479 145.43C145.327 174.54 184.501 199.768 226.726 220.346C247.593 230.514 270.069 237.545 293.762 240.883C310.591 243.253 327.74 244.447 345.145 244.447V400H0V56.3525L109.473 145.443L109.479 145.43Z" fill="#009A5E" />
              <path d="M364.865 0V222.22C381.427 222.22 397.768 221.069 413.797 218.833C435.582 215.758 456.255 209.297 475.442 199.951C516.339 180.021 554.258 155.602 588.965 127.405V127.411L709.999 28.9201V3.79083e-05L364.865 0Z" fill="#1348EC" />
              <path d="M345.145 0V222.22C328.567 222.22 312.244 221.069 296.214 218.833H296.208C274.417 215.758 253.741 209.297 234.553 199.951C193.666 180.021 155.747 155.602 121.03 127.405V127.411L0 28.9201V3.79083e-05L345.145 0Z" fill="#1348EC" />
            </g>
          </g>
          <rect width="126.149" height="47.8241" transform="matrix(0.998118 0.0613265 -0.0789186 0.996881 305.78 143.43)" fill="#272725" opacity="0.3" />
          <g>
            <rect width="126.149" height="47.8241" transform="matrix(0.998118 0.0613265 -0.0789186 0.996881 303.699 141.351)" fill="#FAE100" />
            <rect x="1.19866" y="1.37993" width="123.541" height="45.2161" transform="matrix(0.998118 0.0613265 -0.0789186 0.996881 303.81 141.282)" stroke="#272725" stroke-width="2.60805" />
            <path d="M343.559 177.64L343.834 174.171L349.984 169.011C350.71 168.396 351.259 167.82 351.631 167.283C352.02 166.747 352.241 166.15 352.292 165.494C352.35 164.773 352.197 164.203 351.834 163.785C351.487 163.368 350.977 163.139 350.304 163.098C349.565 163.052 348.965 163.238 348.503 163.655C348.058 164.056 347.806 164.642 347.745 165.413L344.05 165.186C344.143 164.005 344.47 163.003 345.03 162.18C345.608 161.342 346.376 160.714 347.333 160.295C348.29 159.876 349.393 159.704 350.641 159.781C351.807 159.853 352.799 160.136 353.618 160.632C354.455 161.111 355.08 161.751 355.496 162.552C355.927 163.353 356.102 164.278 356.018 165.328C355.926 166.492 355.551 167.59 354.891 168.62C354.232 169.651 353.224 170.71 351.868 171.797L348.379 174.598L355.448 175.033L355.185 178.354L343.559 177.64ZM363.974 179.141C363.219 179.095 362.629 178.836 362.204 178.365C361.797 177.878 361.623 177.258 361.683 176.503C361.744 175.733 362.014 175.139 362.492 174.724C362.987 174.309 363.612 174.125 364.368 174.172C365.14 174.219 365.73 174.478 366.138 174.948C366.546 175.418 366.72 176.038 366.659 176.809C366.599 177.564 366.329 178.157 365.85 178.589C365.371 179.004 364.746 179.188 363.974 179.141ZM378.768 180.05C377.553 179.975 376.52 179.689 375.668 179.192C374.818 178.678 374.178 178.005 373.749 177.171C373.338 176.321 373.175 175.355 373.261 174.273L373.864 166.647C373.95 165.564 374.263 164.636 374.803 163.861C375.36 163.072 376.1 162.483 377.022 162.094C377.945 161.689 379.006 161.524 380.204 161.598C381.42 161.672 382.444 161.966 383.278 162.479C384.13 162.976 384.761 163.649 385.173 164.499C385.602 165.332 385.773 166.291 385.688 167.373L385.084 174.999C384.998 176.082 384.677 177.018 384.119 177.808C383.579 178.582 382.848 179.172 381.925 179.577C381.019 179.966 379.967 180.124 378.768 180.05ZM378.997 176.85C379.769 176.898 380.384 176.738 380.842 176.37C381.316 176.004 381.581 175.476 381.635 174.788L382.239 167.161C382.294 166.472 382.115 165.918 381.703 165.497C381.307 165.077 380.723 164.843 379.951 164.796C379.179 164.748 378.556 164.908 378.082 165.274C377.624 165.642 377.367 166.17 377.313 166.859L376.709 174.485C376.655 175.174 376.833 175.729 377.246 176.149C377.658 176.57 378.242 176.804 378.997 176.85ZM379.34 172.521C378.831 172.489 378.425 172.3 378.122 171.951C377.836 171.604 377.714 171.168 377.756 170.643C377.797 170.118 377.986 169.71 378.323 169.417C378.676 169.126 379.107 168.996 379.616 169.027C380.142 169.059 380.548 169.241 380.835 169.572C381.123 169.903 381.246 170.33 381.204 170.855C381.163 171.38 380.973 171.797 380.635 172.106C380.297 172.415 379.865 172.553 379.34 172.521Z" fill="#272725" />
          </g>
        </svg>
      </div>
      <span class="brand-sub">Data Pipeline &amp; Scraper IDE</span>
    </div>
    <div id="presets-list"></div>
  </aside>

  <main class="main">
    <header class="topbar">
      <div class="tabs">
        <button class="btn btn-sm tab-btn active" onclick="switchTab('runner')">Console de Execução</button>
        <button class="btn btn-sm tab-btn" onclick="switchTab('inspector')">Inspetor de Dados (JSON)</button>
      </div>
      <div class="topbar-right">
        <span id="timer-pill" class="timer-pill">00:00</span>
        <span id="status-pill" class="status-pill">Pronto</span>
      </div>
    </header>

    <section class="workspace">
      <div id="runner-view" style="display:flex; flex-direction:column; gap:14px; flex:1; overflow:hidden;">
        <div id="flow-bar" class="flow-bar">
          <button class="flow-step" data-preset="sigaa_departamentos" onclick="selectPreset('sigaa_departamentos')">1. Deptos (opcional)</button>
          <span class="flow-arrow">→</span>
          <button class="flow-step" data-preset="sigaa_materias" onclick="selectPreset('sigaa_materias')">2. Matérias (opcional)</button>
          <span class="flow-arrow">→</span>
          <button class="flow-step" data-preset="sigaa_turmas" onclick="selectPreset('sigaa_turmas')">3. Raspar Turmas</button>
          <span class="flow-arrow">→</span>
          <button class="flow-step" data-preset="sigaa_cleaner" onclick="selectPreset('sigaa_cleaner')">4. Higienizar</button>
          <span class="flow-arrow">→</span>
          <button class="flow-step" data-preset="loader_turmas" onclick="selectPreset('loader_turmas')">5. Salvar no Banco</button>
        </div>
        <div class="config-card">
          <div class="config-header">
            <div>
              <h2 id="preset-title">Selecione um script</h2>
              <p id="preset-desc"></p>
            </div>
            <button class="btn btn-sm btn-white" onclick="resetPresetDefaults()" title="Restaurar valores padrão">↺ Resetar</button>
          </div>

          <div id="fields-grid" class="fields-grid"></div>

          <div class="cmd-bar">
            <div id="cmd-preview" class="cmd-preview"></div>
            <button id="btn-copy" class="btn btn-sm btn-white" onclick="copyCommand()" title="Copiar comando">Copiar</button>
            <button id="btn-run" class="btn btn-run" onclick="runCurrent()">▶ Executar</button>
            <button id="btn-stop" class="btn btn-stop" onclick="stopCurrent()" disabled>■ Parar</button>
          </div>
        </div>

        <div class="terminal-card">
          <div class="terminal-header">
            <div class="terminal-dots">
              <span class="dot dot-red"></span>
              <span class="dot dot-yellow"></span>
              <span class="dot dot-green"></span>
              <span id="terminal-title" style="margin-left:8px;">Terminal de Saída</span>
            </div>
            <div class="terminal-tools">
              <span id="line-counter">0 linhas</span>
              <label><input id="auto-scroll" type="checkbox" checked /> Auto-scroll</label>
              <button class="btn btn-sm btn-white" style="padding:3px 9px; font-size:10.5px; box-shadow:2px 2px 0 #000;" onclick="clearLogs()">Limpar</button>
            </div>
          </div>
          <div id="terminal" class="terminal">Aguardando execução...</div>
        </div>
      </div>

      <div id="inspector-view" class="inspector-wrap">
        <div class="inspector-controls">
          <select id="file-select" style="max-width:340px;" onchange="loadInspection()"></select>
          <button class="btn btn-sm btn-white" onclick="loadFilesList()" title="Recarregar lista de arquivos JSON">↻ Arquivos</button>
          <input id="inspect-query" type="text" placeholder="Filtrar (ex: FCE0034 ou BONINI)..." style="flex:1; min-width:200px;" onkeyup="if(event.key==='Enter') loadInspection()" />
          <select id="inspect-limit" style="width:110px;" onchange="loadInspection()">
            <option value="40">40 itens</option>
            <option value="100">100 itens</option>
            <option value="250">250 itens</option>
          </select>
          <label style="font-size:12px; font-weight:700; display:flex; align-items:center; gap:6px; cursor:pointer;">
            <input id="only-multi" type="checkbox" onchange="loadInspection()" style="accent-color:#009A5E; width:15px; height:15px;" /> Múltiplos docentes
          </label>
          <button class="btn btn-sm btn-primary" onclick="loadInspection()">Buscar</button>
          <span id="inspect-stats" class="stats-badge">—</span>
        </div>
        <pre id="json-output" class="json-output">Selecione um arquivo JSON acima.</pre>
      </div>
    </section>
  </main>

  <script>
    let presets = [];
    let activePreset = null;
    let lastPayload = null;
    let logOffset = 0;

    async function init() {
      const res = await fetch('/api/presets');
      presets = await res.json();
      renderPresets();
      if (presets.length) selectPreset('sigaa_turmas');
      setInterval(pollStatus, 600);
      loadFilesList();
    }

    function renderPresets() {
      const container = document.getElementById('presets-list');
      const groups = {};
      presets.forEach(p => {
        if (!groups[p.group]) groups[p.group] = [];
        groups[p.group].push(p);
      });
      container.innerHTML = Object.entries(groups).map(([group, items]) => `
        <div class="group-title">${group}</div>
        ${items.map(p => `
          <button id="btn-${p.id}" class="preset-btn" onclick="selectPreset('${p.id}')">
            <strong>${p.title}</strong>
            <span>${p.script}</span>
          </button>
        `).join('')}
      `).join('');
    }

    function selectPreset(id) {
      activePreset = presets.find(p => p.id === id);
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      const btn = document.getElementById('btn-' + id);
      if (btn) btn.classList.add('active');
      document.querySelectorAll('.flow-step').forEach(s => {
        s.classList.toggle('active', s.getAttribute('data-preset') === id);
      });

      document.getElementById('preset-title').textContent = activePreset.title;
      document.getElementById('preset-desc').textContent = activePreset.description;

      const grid = document.getElementById('fields-grid');
      const fieldsHtml = (activePreset.fields || []).map(f => {
        if (f.type === 'flag' || f.type === 'bool') {
          const checked = f.default ? 'checked' : '';
          return `<label class="checkbox-row" for="f-${f.name}"><input type="checkbox" id="f-${f.name}" ${checked} onchange="updatePreview()" /> <span>${f.label}</span></label>`;
        }
        if (f.type === 'select') {
          const opts = (f.options || []).map(o => `<option value="${o.value}" ${o.value === (f.default ?? '') ? 'selected' : ''}>${o.label}</option>`).join('');
          return `<div class="field"><label>${f.label}</label><select id="f-${f.name}" onchange="updatePreview()">${opts}</select></div>`;
        }
        return `<div class="field"><label>${f.label}</label><input type="${f.type}" id="f-${f.name}" value="${f.default || ''}" placeholder="${f.placeholder || ''}" oninput="updatePreview()" /></div>`;
      }).join('');

      const customLabel = activePreset.id === 'custom' ? 'Comando / Script Python + Flags' : 'Flags Extras (opcional)';
      const customPlaceholder = activePreset.id === 'custom'
        ? 'Ex: src/extractors/sigaa/seed/get_classes.py --limit-depts 2'
        : 'Ex: --limit 10';

      grid.innerHTML = fieldsHtml + `<div class="field"><label>${customLabel}</label><input type="text" id="f-custom_args" placeholder="${customPlaceholder}" oninput="updatePreview()" /></div>`;
      updatePreview();
    }

    function resetPresetDefaults() {
      if (!activePreset) return;
      selectPreset(activePreset.id);
    }

    function collectPayload() {
      const params = {};
      (activePreset.fields || []).forEach(f => {
        const el = document.getElementById('f-' + f.name);
        if (!el) return;
        params[f.name] = (f.type === 'flag' || f.type === 'bool') ? el.checked : el.value;
      });
      return {
        preset_id: activePreset.id,
        params,
        custom_args: document.getElementById('f-custom_args')?.value || ''
      };
    }

    async function updatePreview() {
      const res = await fetch('/api/preview', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(collectPayload())
      });
      const data = await res.json();
      document.getElementById('cmd-preview').textContent = data.command || data.error || '';
    }

    async function copyCommand() {
      const txt = document.getElementById('cmd-preview').textContent;
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        const btn = document.getElementById('btn-copy');
        const old = btn.textContent;
        btn.textContent = 'Copiado!';
        setTimeout(() => { btn.textContent = old; }, 1200);
      } catch (_) {}
    }

    async function startWithPayload(payload) {
      lastPayload = payload;
      logOffset = 0;
      document.getElementById('terminal').textContent = '';
      document.getElementById('line-counter').textContent = '0 linhas';
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || err.message || 'Erro ao iniciar');
      }
      pollStatus();
    }

    async function runCurrent() {
      await startWithPayload(collectPayload());
    }

    async function rerunLast() {
      await startWithPayload(lastPayload || collectPayload());
    }

    async function stopCurrent() {
      await fetch('/api/stop', { method: 'POST' });
      pollStatus();
    }

    function clearLogs() {
      document.getElementById('terminal').textContent = '';
      document.getElementById('line-counter').textContent = '0 linhas';
    }

    function formatElapsed(sec) {
      const total = Math.floor(sec || 0);
      const mins = String(Math.floor(total / 60)).padStart(2, '0');
      const secs = String(total % 60).padStart(2, '0');
      return `${mins}:${secs}`;
    }

    async function pollStatus() {
      const res = await fetch('/api/status?offset=' + logOffset);
      const data = await res.json();
      if (data.lines && data.lines.length) {
        const term = document.getElementById('terminal');
        term.textContent += (term.textContent ? '\\n' : '') + data.lines.join('\\n');
        if (document.getElementById('auto-scroll').checked) {
          term.scrollTop = term.scrollHeight;
        }
        logOffset = data.total_lines;
        document.getElementById('line-counter').textContent = `${data.total_lines} linhas`;
      }

      document.getElementById('timer-pill').textContent = formatElapsed(data.elapsed_seconds);
      if (data.command) {
        document.getElementById('terminal-title').textContent = data.command;
      }

      const running = Boolean(data.running);
      document.getElementById('btn-run').disabled = running;
      document.getElementById('btn-stop').disabled = !running;

      const pill = document.getElementById('status-pill');
      pill.className = 'status-pill';
      if (data.status === 'running') { pill.classList.add('status-running'); pill.textContent = 'Executando...'; }
      else if (data.status === 'success') { pill.classList.add('status-success'); pill.textContent = 'Concluído (OK)'; }
      else if (data.status === 'error') { pill.classList.add('status-error'); pill.textContent = 'Erro (' + data.exit_code + ')'; }
      else if (data.status === 'stopped') { pill.classList.add('status-stopped'); pill.textContent = 'Interrompido'; }
      else { pill.textContent = 'Pronto'; }
    }

    function switchTab(tab) {
      document.querySelectorAll('.tab-btn').forEach((b, i) => {
        b.classList.toggle('active', (tab === 'runner' && i === 0) || (tab === 'inspector' && i === 1));
      });
      document.getElementById('runner-view').style.display = tab === 'runner' ? 'flex' : 'none';
      document.getElementById('inspector-view').style.display = tab === 'inspector' ? 'flex' : 'none';
      if (tab === 'inspector') loadInspection();
    }

    async function loadFilesList() {
      const res = await fetch('/api/files');
      const files = await res.json();
      const sel = document.getElementById('file-select');
      const current = sel.value;
      sel.innerHTML = files.map(f => `<option value="${f.path}">${f.path} (${f.size_kb} KB)</option>`).join('');
      if (current && files.some(f => f.path === current)) {
        sel.value = current;
      }
    }

    async function loadInspection() {
      const file = document.getElementById('file-select').value;
      if (!file) return;
      const q = document.getElementById('inspect-query').value;
      const multi = document.getElementById('only-multi').checked ? '1' : '0';
      const limit = document.getElementById('inspect-limit').value || '40';
      const res = await fetch(`/api/inspect?file=${encodeURIComponent(file)}&q=${encodeURIComponent(q)}&multi=${multi}&limit=${limit}`);
      const data = await res.json();
      if (!res.ok) {
        document.getElementById('inspect-stats').textContent = 'Erro';
        document.getElementById('json-output').textContent = data.error || 'Erro ao carregar arquivo.';
        return;
      }
      document.getElementById('inspect-stats').textContent = `${data.items.length} de ${data.filtered} (total: ${data.total})`;
      document.getElementById('json-output').textContent = JSON.stringify(data.items, null, 2);
    }

    init();
  </script>
</body>
</html>
"""


class ScraperIDEHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        return

    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.end_headers()

    def _send_json(self, data: Any, status: int = 200) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self._send_cors_headers()
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _read_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/":
            raw = HTML_PAGE.encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return

        if parsed.path == "/api/presets":
            self._send_json(PRESETS)
            return

        if parsed.path == "/api/status":
            qs = urllib.parse.parse_qs(parsed.query)
            offset = int(qs.get("offset", ["0"])[0])
            self._send_json(MANAGER.snapshot(offset=offset))
            return

        if parsed.path == "/api/files":
            self._send_json(list_json_files())
            return

        if parsed.path == "/api/inspect":
            qs = urllib.parse.parse_qs(parsed.query)
            rel_file = qs.get("file", [""])[0]
            q = qs.get("q", [""])[0]
            only_multi = qs.get("multi", ["0"])[0] == "1"
            try:
                limit = max(1, min(500, int(qs.get("limit", ["40"])[0])))
                self._send_json(inspect_json_file(rel_file, query=q, only_multi=only_multi, limit=limit))
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)
            return

        self.send_error(HTTPStatus.NOT_FOUND)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/preview":
            try:
                cmd = build_command_from_payload(self._read_body())
                self._send_json({"command": " ".join(cmd)})
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)
            return

        if parsed.path == "/api/run":
            try:
                cmd = build_command_from_payload(self._read_body())
                ok, msg = MANAGER.start(cmd)
                self._send_json({"ok": ok, "message": msg}, status=200 if ok else 409)
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)
            return

        if parsed.path == "/api/stop":
            ok, msg = MANAGER.stop()
            self._send_json({"ok": ok, "message": msg})
            return

        self.send_error(HTTPStatus.NOT_FOUND)


def start_ide(host: str = "127.0.0.1", port: int = 8765, open_browser: bool = True) -> None:
    server = ThreadingHTTPServer((host, port), ScraperIDEHandler)
    url = f"http://{host}:{port}"
    print(f"🚀 UnBook Scraper IDE rodando em {url}")
    print(f"🐍 Python: {PYTHON_BIN}")
    print("Pressione Ctrl+C para encerrar.")
    if open_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nEncerrando Scraper IDE...")
        server.shutdown()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="UnBook Scraper Web IDE")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    start_ide(host=args.host, port=args.port, open_browser=not args.no_browser)
