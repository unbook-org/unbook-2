# Performance, Estabilidade e Plano de Escala — UnBook 2.0

Este documento registra as otimizações aplicadas na **Issue #59**, como executar testes de carga reproduzíveis e quais são os limites e gatilhos de upgrade da infraestrutura atual (**Render + Supabase PostgreSQL**).

---

## 1. Otimizações Aplicadas

### Render & Servidor ASGI (`render.yaml`, `backend/Dockerfile`)
- **`preDeployCommand: python manage.py migrate --noinput`**: migrations rodam uma única vez no deploy em vez de atrasar cada cold start do container.
- **Uvicorn ajustado para produção**:
  - `--workers ${WEB_CONCURRENCY:-1}` (seguro para 512 MB RAM; escalável via env).
  - `--proxy-headers --forwarded-allow-ips='*'` (respeita `X-Forwarded-*` do proxy do Render).
  - `--timeout-keep-alive ${UVICORN_TIMEOUT_KEEP_ALIVE:-30}`.
  - `--limit-concurrency ${UVICORN_LIMIT_CONCURRENCY:-100}` (protege contra OOM sob picos).

### Supabase PostgreSQL (`backend/config/settings.py`)
- Configurado para **Transaction Pooler (porta `6543`)**:
  - `POSTGRES_CONN_MAX_AGE=0`
  - `POSTGRES_DISABLE_SERVER_SIDE_CURSORS=True`
  - `CONN_HEALTH_CHECKS=True`
  - `POSTGRES_CONNECT_TIMEOUT=5`
  - `POSTGRES_STATEMENT_TIMEOUT_MS=10000`

### Índices PostgreSQL (`catalog` e `review`)
- Extensão `pg_trgm` ativada em PostgreSQL (ignorada em SQLite durante testes).
- Índices GIN trigram para buscas `icontains`:
  - `materias_nome_trgm_idx` (`Materia.nome`)
  - `materias_codigo_trgm_idx` (`Materia.codigo_materia`)
  - `prof_nome_trgm_idx` (`Professor.nome_completo`)
- Índices compostos B-Tree:
  - `materias_depto_nome_idx` (`Materia`: `departamento`, `nome`)
  - `turmas_semestre_mat_idx` (`Turma`: `-semestre`, `materia`)
  - `aval_mat_status_data_idx` (`Avaliacao`: `materia`, `status_moderacao`, `-criado_em`)
  - `aval_prof_status_data_idx` (`Avaliacao`: `professor`, `status_moderacao`, `-criado_em`)

### Cache & Invalidação
- `CACHES` configurado no Django:
  - Padrão: `LocMemCache` (`MAX_ENTRIES=500`, `CULL_FREQUENCY=3`).
  - Automático para `RedisCache` quando `CACHE_BACKEND=redis` ou `REDIS_URL` customizada estiver definida em produção.
- Endpoints com cache versionado + `Cache-Control`:
  - `GET /api/catalog/departamentos` (TTL `3600s`, `stale-while-revalidate=600`).
  - `GET /api/catalog/materia/{codigo}` (TTL `300s`, `stale-while-revalidate=60`).
- **Invalidação pós-scraper/loader**:
  ```bash
  python manage.py clear_catalog_cache
  ```

---

## 2. Como Executar Testes de Carga (`k6`)

```bash
# Contra ambiente local
k6 run backend/scripts/load_test.js

# Contra produção
BASE_URL=https://seu-backend.onrender.com/api k6 run backend/scripts/load_test.js
```

Metas definidas no script:
- `http_req_duration`: `p(95) < 500ms`
- `http_req_failed`: `< 1%`

---

## 3. Monitoramento de Uptime

Configure um monitor gratuito (**UptimeRobot** ou **BetterStack**) apontando para:
- **Check leve (a cada 5 min)**: `GET https://<backend>/api/catalog/health`
- **Check com banco (a cada 15 min)**: `GET https://<backend>/api/catalog/health?deep=true`

> Em planos Free do Render, o ping periódico reduz cold starts frequentes, mas ainda recomendamos monitorar alertas de queda (HTTP `>= 500` ou timeout).

---

## 4. Limites Atuais e Gatilhos de Upgrade

| Recurso | Limite Atual (Free/Starter) | Gatilho de Upgrade | Próximo Passo |
| :--- | :--- | :--- | :--- |
| **Render RAM** | 512 MB | Uso sustentado `> 80%` ou OOM (`exit 137`) | Upgrade de plano + aumentar `WEB_CONCURRENCY` |
| **Render Cold Start** | Hiberna após 15 min (Free) | Reclamações de lentidão no 1º acesso | Migrar para plano Starter (always-on) |
| **Latência API (`p95`)** | Meta `< 500ms` | `p95 > 500ms` em carga normal | Ativar Redis gerenciado (`REDIS_URL`) |
| **Supabase Conexões** | Pool limitado pelo plano | Conexões ativas `> 70%` do limite | Revisar queries + upgrade Compute no Supabase |
