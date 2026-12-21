#!/usr/bin/env bash
set -euo pipefail

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  cat <<'EOF'
Uso:
  ./infra/postgres/export_to_supabase.sh [SUPABASE_DB_URL]

O que faz:
  1. Exporta o schema + dados limpos do container local `unbook-postgres`
     para `infra/postgres/unbook_clean_dump.sql`.
  2. Se `SUPABASE_DB_URL` for passado como argumento ou variável de ambiente,
     habilita a extensão `unaccent`, restaura as tabelas do schema `public` no
     Supabase (sem dar DROP SCHEMA public) e exibe a contagem de registros.

Exemplo:
  ./infra/postgres/export_to_supabase.sh "postgresql://postgres.<ref>:<senha>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require"
EOF
  exit 0
fi

DUMP_FILE="infra/postgres/unbook_clean_dump.sql"
LOCAL_CONTAINER="${LOCAL_CONTAINER:-unbook-postgres}"
LOCAL_USER="${LOCAL_USER:-unbook}"
LOCAL_DB="${LOCAL_DB:-unbook}"
SUPABASE_URL="${1:-${SUPABASE_DB_URL:-}}"

_run_psql() {
  if command -v psql >/dev/null 2>&1; then
    psql "$@"
  else
    docker exec -i "${LOCAL_CONTAINER}" psql "$@"
  fi
}

echo "1/3 Exportando banco limpo de ${LOCAL_CONTAINER} -> ${DUMP_FILE}..."
docker exec "${LOCAL_CONTAINER}" pg_dump \
  -U "${LOCAL_USER}" \
  -d "${LOCAL_DB}" \
  --no-owner \
  --no-privileges \
  --no-tablespaces \
  --clean \
  --if-exists \
  -n public \
  | sed -E '/^(DROP SCHEMA IF EXISTS public;|CREATE SCHEMA public;|\\(un)?restrict )/d' \
  > "${DUMP_FILE}"

echo "Dump gerado ($(du -h "${DUMP_FILE}" | cut -f1))."

if [[ -z "${SUPABASE_URL}" ]]; then
  echo "SUPABASE_DB_URL não informado. Dump salvo apenas localmente."
  echo "Para restaurar depois, execute:"
  echo "  ./infra/postgres/export_to_supabase.sh \"postgresql://...\""
  exit 0
fi

if [[ "${SUPABASE_URL}" != *"sslmode="* ]]; then
  if [[ "${SUPABASE_URL}" == *"?"* ]]; then
    SUPABASE_URL="${SUPABASE_URL}&sslmode=require"
  else
    SUPABASE_URL="${SUPABASE_URL}?sslmode=require"
  fi
fi

echo "2/3 Garantindo extensão unaccent e restaurando no Supabase..."
_run_psql "${SUPABASE_URL}" -v ON_ERROR_STOP=1 -c "CREATE EXTENSION IF NOT EXISTS unaccent;"
_run_psql "${SUPABASE_URL}" -v ON_ERROR_STOP=1 < "${DUMP_FILE}"

echo "3/3 Verificando contagens no Supabase..."
_run_psql "${SUPABASE_URL}" -c "
SELECT
  (SELECT count(*) FROM materias) AS materias,
  (SELECT count(*) FROM turmas) AS turmas,
  (SELECT count(*) FROM professores) AS professores,
  (SELECT count(*) FROM avaliacoes) AS avaliacoes;
"
echo "Concluído!"
