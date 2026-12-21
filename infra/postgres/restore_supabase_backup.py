#!/usr/bin/env python3
"""
Extrai apenas o schema `public` de um backup completo do cluster Supabase
(pg_dumpall) e restaura no PostgreSQL local (container Docker `unbook-postgres`).

Uso:
  python3 infra/postgres/restore_supabase_backup.py /caminho/para/db_cluster.backup
  python3 infra/postgres/restore_supabase_backup.py /caminho/para/db_cluster.backup --output-sql /tmp/unbook_public.sql
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

ALLOWED_TYPES = {
    "TABLE",
    "SEQUENCE",
    "SEQUENCE OWNED BY",
    "DEFAULT",
    "TABLE DATA",
    "SEQUENCE SET",
    "CONSTRAINT",
    "INDEX",
    "FK CONSTRAINT",
}

HEADER_RE = re.compile(
    r"^-- (?:Data for )?Name: (?P<name>.+?); Type: (?P<type>[^;]+); Schema: (?P<schema>[^;]+); Owner: (?P<owner>.+)$"
)
OWNER_LINE_RE = re.compile(r"^ALTER (?:TABLE|SEQUENCE|VIEW|FUNCTION)\b.+\bOWNER TO\b.+;$")


def extract_public_sql(backup_path: Path) -> tuple[str, dict[str, int]]:
    """Lê o dump do Supabase e retorna apenas o SQL limpo do schema `public`."""
    preamble = [
        "SET client_encoding = 'UTF8';",
        "SET standard_conforming_strings = on;",
        "SET check_function_bodies = false;",
        "SET row_security = off;",
        "DROP SCHEMA IF EXISTS public CASCADE;",
        "CREATE SCHEMA public;",
        'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";',
        "CREATE EXTENSION IF NOT EXISTS vector;",
        "CREATE EXTENSION IF NOT EXISTS unaccent;",
        "",
    ]

    output_lines: list[str] = list(preamble)
    counts: dict[str, int] = {}

    in_postgres_db = False
    keep_block = False
    in_copy_data = False

    with backup_path.open("r", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            stripped = line.rstrip("\r\n")

            # Dentro de um bloco COPY ... FROM stdin; tudo vai direto até '\.'
            if in_copy_data:
                if keep_block:
                    output_lines.append(stripped)
                if stripped == r"\.":
                    in_copy_data = False
                continue

            # Controle de banco ativo no pg_dumpall
            if stripped.startswith(r"\connect "):
                db_name = stripped.split()[1].strip('"')
                in_postgres_db = db_name == "postgres"
                keep_block = False
                continue

            if not in_postgres_db:
                continue

            # Novo cabeçalho de bloco do pg_dump
            match = HEADER_RE.match(stripped)
            if match:
                obj_type = match.group("type").strip()
                schema = match.group("schema").strip()
                keep_block = schema == "public" and obj_type in ALLOWED_TYPES
                if keep_block:
                    counts[obj_type] = counts.get(obj_type, 0) + 1
                    output_lines.append(stripped)
                continue

            # Ignora comandos de meta-controle fora de blocos desejados
            if stripped.startswith((r"\restrict", r"\unrestrict")):
                keep_block = False
                continue

            if not keep_block:
                continue

            # Remove alterações de owner para `postgres` (usamos o usuário local `unbook`)
            if OWNER_LINE_RE.match(stripped):
                continue

            output_lines.append(stripped)

            if stripped.startswith("COPY public.") and stripped.endswith("FROM stdin;"):
                in_copy_data = True

    return "\n".join(output_lines) + "\n", counts


def restore_into_docker(sql_text: str, container: str, user: str, database: str) -> None:
    """Executa o SQL extraído diretamente no container PostgreSQL."""
    cmd = [
        "docker",
        "exec",
        "-i",
        container,
        "psql",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        user,
        "-d",
        database,
    ]
    proc = subprocess.run(
        cmd,
        input=sql_text.encode("utf-8"),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
    )
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr.decode("utf-8", errors="replace"))
        raise RuntimeError(f"psql falhou com código {proc.returncode}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Restaura o schema `public` de um backup Supabase no Postgres local."
    )
    parser.add_argument("backup", type=Path, help="Caminho para o arquivo .backup do Supabase")
    parser.add_argument("--container", default="unbook-postgres", help="Nome do container Postgres")
    parser.add_argument("--user", default="unbook", help="Usuário do Postgres local")
    parser.add_argument("--db", default="unbook", help="Nome do banco local")
    parser.add_argument(
        "--output-sql",
        type=Path,
        default=None,
        help="Salva o SQL limpo em arquivo em vez de importar diretamente",
    )
    args = parser.parse_args()

    if not args.backup.is_file():
        print(f"Erro: arquivo não encontrado: {args.backup}", file=sys.stderr)
        return 1

    print(f"Lendo backup: {args.backup} ...")
    sql_text, counts = extract_public_sql(args.backup)
    print("Blocos extraídos do schema public:")
    for obj_type, qty in sorted(counts.items()):
        print(f"  - {obj_type}: {qty}")

    if args.output_sql:
        args.output_sql.write_text(sql_text, encoding="utf-8")
        print(f"SQL limpo salvo em: {args.output_sql}")
        return 0

    print(f"Importando no container '{args.container}' (db={args.db}, user={args.user}) ...")
    restore_into_docker(sql_text, args.container, args.user, args.db)
    print("Restauração concluída com sucesso!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
