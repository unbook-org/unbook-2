# Guia de Estabilidade, Performance e Diagnóstico — UnBook 2.0

Este guia reúne os conceitos fundamentais por trás dos problemas da **Issue #59** (estabilidade no Render, conexões no Supabase PostgreSQL, buscas lentas e cache), além de um **checklist prático** para você diagnosticar problemas sozinho sem depender de IA.

---

## Parte 1 — Conceitos Fundamentais (Explicação Didática)

### 1. Banco de Dados & Conexões (Django + Supabase)

#### O que é um Connection Pooler (Transaction vs. Session no Supabase)?
Abrir uma conexão nova com o PostgreSQL é caro (autenticação, SSL, alocação de memória no banco). O Supabase coloca um intermediário na frente do Postgres chamado **Supavisor** (pooler de conexões), que funciona em dois modos:

- **Session Pooler (porta `5432`)**: empresta uma conexão do banco para o seu app e **fica com ela reservada** até o app fechar.
- **Transaction Pooler (porta `6543`)**: empresta uma conexão **só durante uma transação SQL** (milissegundos). Terminou a query, a conexão volta para o pool e outro usuário pode usar. É o modo que aguenta muito mais acessos simultâneos.

#### `CONN_MAX_AGE = 60`
- **O que faz**: diz ao Django *"não feche a conexão com o banco ao fim da requisição HTTP; guarde-a aberta por até 60 segundos para reusar"*.
- **O problema**: se você usa o **Transaction Pooler (6543)**, quem gerencia o reuso já é o Supabase, não o Django. Quando o Django tenta segurar a conexão aberta (`CONN_MAX_AGE > 0`), o pooler pode reciclar ou encerrar essa conexão por baixo dos panos, gerando erros de conexão fechada ou conexões "zumbis". Por isso, com Transaction Pooler, o recomendado é **`CONN_MAX_AGE = 0`**.

#### `DISABLE_SERVER_SIDE_CURSORS`
- **O que é um cursor server-side**: quando uma query retorna muitas linhas, o Postgres pode guardar um "marcador de página" (cursor) na memória daquela sessão para ir entregando os dados aos poucos (ex.: quando o Django usa `.iterator()`).
- **O problema**: no **Transaction Pooler (6543)**, cada comando pode cair em uma conexão física diferente do Postgres. O cursor criado na conexão A não existe na conexão B → erro `InvalidCursorName` ou query travada. Por isso, com Transaction Pooler, precisa ser **`True`**.

#### `CONN_HEALTH_CHECKS = True`
- **O que faz**: antes de usar uma conexão reaproveitada, o Django faz um teste super rápido para ver se ela ainda está viva. Se o banco ou a rede derrubou a conexão silenciosamente, o Django descarta e abre outra automaticamente, em vez de devolver **Erro 500** para o usuário.

#### `connect_timeout` e `statement_timeout`
- **`connect_timeout` (ex.: `5s`)**: tempo máximo que o Django espera para **conectar** no Supabase. Sem isso, se o banco oscilar, o worker do Render fica travado esperando indefinidamente.
- **`statement_timeout` (ex.: `10000ms` = `10s`)**: tempo máximo que uma **query SQL** pode rodar antes do Postgres cancelá-la. Sem isso, uma busca pesada ou um lock pode prender o servidor inteiro até dar timeout no Render.

---

### 2. Servidor ASGI (Uvicorn + Docker + Render)

O **Uvicorn** é o servidor web que recebe as requisições HTTP do Render e passa para o Django (via protocolo ASGI).

#### `--proxy-headers`
- No Render, o usuário **não** fala direto com o seu Uvicorn. Ele fala com o **reverse proxy** (load balancer) do Render, que termina o HTTPS e repassa o pedido em HTTP interno para o seu container.
- Sem `--proxy-headers`, o Django acha que todas as requisições vêm do IP interno do proxy e em `http://` (não `https://`). Com essa flag, o Uvicorn lê os cabeçalhos `X-Forwarded-For` e `X-Forwarded-Proto` enviados pelo Render e sabe o IP real do usuário e que a conexão é HTTPS.

#### `--timeout-keep-alive`
- Conexões HTTP modernas ficam abertas por alguns segundos após responderem (*keep-alive*) para reaproveitar a mesma conexão TCP.
- Se o timeout do Uvicorn for desalinhado com o do proxy do Render, conexões ociosas acumulam ou fecham no meio de um pedido (gerando erros `502 Bad Gateway`). Configurar um valor explícito (ex.: `30s`) evita conexões penduradas.

#### `--limit-concurrency`
- **O que faz**: define o máximo de requisições simultâneas que o Uvicorn aceita processar ao mesmo tempo (o excedente recebe `503 Service Unavailable` rápido, em vez de derrubar o servidor).
- **Por que importa**: no plano Free/Starter do Render (512 MB RAM), se chegarem 200 requisições pesadas juntas no período de matrícula, sem limite a memória explode e o container morre por **OOM (Out of Memory)** — derrubando o site para todo mundo. Com limite, o servidor continua vivo.

#### `python manage.py migrate --noinput` no `CMD` vs. `preDeployCommand`
- **O que é Cold Start**: quando o container do Render acorda (após hibernar ou reiniciar), ele executa o `CMD` do `Dockerfile` do zero.
- **O problema**: quando `migrate` está no `CMD`, toda vez que o container acorda ele conecta no Supabase e roda migrations **antes** de subir o Uvicorn. Isso adiciona segundos extras ao cold start (e se houver 2 instâncias subindo juntas, as duas tentam rodar migration ao mesmo tempo).
- **A solução**: rodar `migrate` no **`preDeployCommand`** do Render — assim ele roda **uma única vez durante o deploy**, e o container acorda direto no Uvicorn.

---

### 3. Buscas no PostgreSQL (`icontains`, Sequential Scan, `pg_trgm` + GIN)

#### Por que `icontains` gera Sequential Scan?
Quando alguém busca `"calculo"`, o Django gera:
```sql
WHERE nome ILIKE '%calculo%'
```
- Um índice comum de banco de dados (**B-Tree**) funciona como um **índice de lista telefônica em ordem alfabética**: ele ajuda muito quando você busca pelo **começo** da palavra (`'calculo%'`), mas **não serve para nada** quando há `%` no início (`'%calculo%'`), porque a palavra pode estar no meio da frase (*"Introdução ao Cálculo 1"*).
- Sem índice útil, o Postgres faz um **Sequential Scan (Seq Scan)**: ele lê **todas as linhas da tabela inteira**, uma por uma, comparando o texto. Com poucos dados parece rápido; com milhares de matérias/turmas e vários usuários digitando no autocomplete, a CPU do banco vai a 100% e tudo trava.

#### Como `pg_trgm` + índice GIN resolvem isso?
- **`pg_trgm` (Trigrams)**: extensão nativa do PostgreSQL que quebra cada texto em pedaços de 3 letras (*trigramas*). Exemplo: `"calculo"` vira `{"  c", " ca", "cal", "alc", "lcu", "cul", "ulo", "lo "}`.
- **Índice GIN (*Generalized Inverted Index*)**: funciona como o **índice remissivo no final de um livro**. Para cada trigrama (ex.: `"cal"`), ele guarda a lista exata das linhas onde aquele pedaço aparece.
- Quando chega `ILIKE '%calculo%'`, o Postgres quebra `"calculo"` em trigramas, consulta o índice GIN em milissegundos e já vai direto nas linhas certas — **sem ler a tabela inteira**.

---

### 4. Cache no Django (`REDIS_URL` vs. `CACHES`)

#### Por que `REDIS_URL` sozinho não faz nada?
Ter apenas `REDIS_URL = os.getenv('REDIS_URL', ...)` no `settings.py` é só uma variável Python guardando uma string. O Django **só ativa o sistema de cache** (`django.core.cache`) quando existe o dicionário **`CACHES = { 'default': { ... } }`** configurado no `settings.py`, e quando o código realmente lê/grava nele (ex.: `cache.get(...)` / `cache.set(...)`).

#### Os dois níveis de cache
1. **Cache no Backend (`CACHES` no Django)**:
   - **`LocMemCache`**: guarda na própria memória RAM do processo Python. É grátis e super rápido, mas só vale para 1 worker e precisa de `MAX_ENTRIES` para não estourar os 512 MB do Render.
   - **`RedisCache`**: guarda em um servidor Redis separado (compartilhado entre vários workers e sobrevive a reinícios).
   - Ideal para dados que quase nunca mudam, como `/catalog/departamentos`: em vez de ir ao Supabase 1.000 vezes por hora buscar os mesmos departamentos, o Django busca 1 vez, guarda no cache por 1h e responde as outras 999 em `< 2ms`.
2. **Cache HTTP (`Cache-Control`)**:
   - É um cabeçalho na resposta HTTP (ex.: `Cache-Control: public, max-age=300`) que avisa o **navegador do usuário** (e CDNs) que ele pode guardar aquela resposta por 5 minutos sem nem precisar bater no Render de novo.

---

## Parte 2 — Checklist de Diagnóstico (O que observar sozinho)

Sempre siga o fluxo **sintoma → métrica → causa raiz** antes de mexer no código:

1. **No painel do Render (Logs + Metrics)**
   - **Queda por memória (OOM)**: procure por `Out of memory` ou `SIGKILL (exit code 137)`. Se a RAM bate perto de 512 MB, o problema é excesso de workers, cache em memória sem limite ou queries carregando objetos demais.
   - **Cold start vs. Crash**: se o log mostra o servidor subindo do zero após ~15 min sem tráfego, é *spin-down* do plano Free, não bug de código.
   - **Tempo de resposta**: olhe os logs do `RequestLogMiddleware` — se uma rota demora `> 500ms`, o gargalo está na query, no pool de conexão ou na serialização.

2. **No painel do Supabase (Database → Query Performance / Reports)**
   - **Conexões**: observe o número de conexões ativas vs. limite do plano e se há conexões presas em `idle in transaction`.
   - **Queries lentas**: ordene por *Total Time* e *Mean Time*. Pegue a query mais lenta e rode `EXPLAIN (ANALYZE, BUFFERS) <query>;` no SQL Editor.
   - **O que olhar no `EXPLAIN ANALYZE`**: se aparecer `Seq Scan` em tabela grande com `Filter: (nome ~~* '%...%')`, falta índice (como `pg_trgm` GIN). Se aparecer `Index Scan` ou `Bitmap Index Scan`, o índice está funcionando.

3. **No código Django (ORM)**
   - **Problema N+1**: toda vez que você vê um `for` em Python acessando um relacionamento (`turma.professor`, `turma.professores.all()`, `materia.departamento`) sem `select_related` (para `ForeignKey`) ou `prefetch_related` (para `ManyToMany`/reverso), o Django faz 1 query extra por item do loop.
   - **Como enxergar sozinho**: localmente, use `django-debug-toolbar` ou `connection.queries` em um teste para contar **quantas queries** um endpoint dispara. Se um endpoint de listagem dispara 50+ queries, há N+1.

4. **No Network Tab do navegador (DevTools)**
   - Abra o DevTools → aba **Network** → digite rápido na barra de busca.
   - Observe se disparam 10 requisições seguidas (uma por letra) ou apenas 1 após pausar a digitação (*debounce*), e se as anteriores são canceladas (`canceled` via `AbortController`).

---

## Parte 3 — Onde Estudar (Fontes Gratuitas e Diretas)

- **PostgreSQL & Índices (`EXPLAIN ANALYZE`, `pg_trgm`, B-Tree vs. GIN)**:
  - [Use The Index, Luke!](https://use-the-index-luke.com/) — o melhor guia gratuito da internet sobre como índices realmente funcionam.
  - [Supabase — Connection Pooling (Supavisor)](https://supabase.com/docs/guides/database/connecting-to-postgres#connection-pooler) — explica a diferença entre Transaction Mode (`6543`) e Session Mode (`5432`).
- **Django Performance & ORM**:
  - [Django — Database Access Optimization](https://docs.djangoproject.com/en/stable/topics/db/optimization/) — curta, direta e cobre `select_related`, `prefetch_related`, `only`, `CONN_MAX_AGE` e `CONN_HEALTH_CHECKS`.
- **Cache HTTP & Backend**:
  - [MDN — HTTP Caching (`Cache-Control`, `ETag`, `stale-while-revalidate`)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching).
- **Testes de Carga (`p50`, `p95`, `p99`)**:
  - [Grafana k6 — Get Started](https://grafana.com/docs/k6/latest/get-started/) — em 15 minutos você escreve seu primeiro teste de carga em JS e aprende a ler percentis de latência.
