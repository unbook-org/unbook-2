# 01 — Diagnóstico do pipeline

**Escopo:** conferência dos nove defeitos e dos dois achados novos já citados na ata Claude. Nenhum teste foi executado. As referências abaixo usam os caminhos atuais sob `data-pipeline/src/`; os caminhos legados da ata (como `data-pipeline/social/`) não existem nesta cópia do workspace.

## Defeitos listados

| # | Status | Evidência verificada |
|---|---|---|
| 1 | **Confirmado** | `data-pipeline/src/extractors/social/run.py:24` chama `asyncio.run(...)`; não há importação de `asyncio` no módulo (linhas 1–7). A chamada falha quando o ramo de raspagem é executado. |
| 2 | **Confirmado** | `data-pipeline/src/extractors/sigaa/run.py:101` referencia `SIGAA_CLASSES_PROCESSED_FILE`. As importações do módulo estão em `:1–13`, e a constante não é importada; o retorno falha no ramo indicado. |
| 3 | **Confirmado** | `data-pipeline/src/extractors/social/scraper.py:71–98` extrai `author` e retorna esse campo junto de `question`/`replies`; `:112` grava o dump DOM. `data-pipeline/src/extractors/social/parser.py:42–51,55–60` também inclui `reply_author`, `author` e `post_author` na estrutura; `:63–64` grava o JSON estruturado. Assim, nomes de autores podem chegar aos dois artefatos em disco. |
| 4 | **Confirmado** | `data-pipeline/src/extractors/social/scraper.py:98` retorna apenas autor, pergunta e respostas, sem ID externo, URL ou data absoluta. `data-pipeline/src/extractors/social/parser.py:42–50` mantém apenas `time_ago` textual para respostas. Não há identidade estável/data absoluta nesses campos para deduplicação incremental ou atribuição confiável de semestre. |
| 5 | **Parcial** | `data-pipeline/src/loaders/postgres_loader.py:902–903,918–921` recebe `reviews` e usa `department` para compor departamentos. Isso confirma tratamento auxiliar, mas não prova carga de opiniões como entidades próprias. O contrato/documentação de opiniões não foi verificado além das linhas citadas na ata; portanto a afirmação ampla “não carrega opiniões” fica **parcial**, não confirmada integralmente. |
| 6 | **Confirmado** | `data-pipeline/src/extractors/sigaa/run.py:65–72` passa `ROBOTSTXT_OBEY=False`, concorrência global e por domínio de até 32 e `DOWNLOAD_DELAY=0.5` ao Scrapy. Embora `data-pipeline/src/extractors/sigaa/scrapy_app/settings.py:23` diga `ROBOTSTXT_OBEY=True`, a configuração passada pelo runner desativa essa regra no crawler executado. |
| 7 | **Modelo: confirmado indisponível para seleção; dependência/código: não localizados nos caminhos citados** | A ata aponta `enrich_materias_ai.py:8,124`, mas esse arquivo não existe nos caminhos atuais da cópia examinada. A documentação oficial informa que `gemini-2.5-flash` está depreciado, não pode mais ser selecionado no AI Studio e que pedidos à API são roteados a `gemini-3.5-flash-lite`; a tabela indica desligamento a partir de 1º de dezembro de 2026. Fonte: [documentação oficial de depreciações Gemini](https://ai.google.dev/gemini-api/docs/deprecations#gemini-2.5-flash-models). Portanto, o nome antigo não deve ser tratado como modelo selecionável/disponível sem migração. |
| 8 | **Não confirmado nesta revisão** | A ata registra UTF-16 para `data-pipeline/requirements.txt`. O arquivo atual existe, mas esta tarefa limitou a conferência às linhas citadas na ata, que não especifica linhas para o encoding; não confirmei os bytes/encoding. |
| 9 | **Confirmado** | `docs/pipeline/contracts.md:48–58` define `ReviewContract` com `status_aprovacao`, `vibe_categoria`, flags e `comentario`/`hash_anonimo`. `data-pipeline/src/extractors/legacy/parser.py:172–191` emite `course_code`, `course_name`, `professor_name`, `rating` aninhado, `comment`, `source` e outros campos. Os formatos não correspondem. |

## Achados novos registrados na ata

| Achado | Status | Evidência verificada |
|---|---|---|
| CORS da IDE aceita qualquer origem | **Confirmado** | `data-pipeline/ide.py:1392–1395` envia `Access-Control-Allow-Origin: *` e permite `GET, POST, OPTIONS`. A exploração/impacto não foi reproduzida nesta tarefa. |
| Sanitização legacy cobre poucos identificadores | **Confirmado** | `data-pipeline/src/extractors/legacy/parser.py:194–199` mascara e-mail e apenas sequências contíguas de 10 ou 11 dígitos. Não há nessas linhas regras para CPF pontuado, matrícula, telefone formatado ou nomes. |
| Ocultação de automação no scraper social | **Confirmado** | `data-pipeline/src/extractors/social/scraper.py:33` usa `--disable-blink-features=AutomationControlled`; `:42` sobrescreve `navigator.webdriver`. |

## Verificação e limites

- Nenhum teste foi executado, conforme escopo desta tarefa.
- A consulta à documentação oficial encontrou uma mudança relevante: `gemini-2.5-flash` está depreciado e a API direciona os pedidos para `gemini-3.5-flash-lite`; o código antigo citado na ata não está presente no caminho atual para conferir a configuração em execução.
- Os defeitos 1–6 e 9 e os dois achados novos foram conferidos nas localizações atuais equivalentes. O item 8 permanece não confirmado nesta revisão por limitação expressa do escopo de linhas.
