# 04 — Discordâncias e correções ao pedido

Cada item traz contexto, opções, escolha e consequência. A última seção lista erros do nosso próprio plano.

## 1. Discordâncias com o prompt

### D1. Corrigir `import asyncio` sozinho é perigoso

- **Contexto:** o prompt trata o defeito 1 como falha simples. `social/run.py:22` raspa se a flag for usada **ou se o dump não existir**, e `main.py` roda todas as fontes por padrão. O `Dockerfile:21` e o `docker-compose.yml:22` do pipeline também usam `--source all`.
- **Opções:** só importar `asyncio`; ou desligar a fonte primeiro.
- **Escolha:** desligar o Facebook antes, no mesmo commit ou em um anterior.
- **Consequência:** o defeito que impede a raspagem só some quando ela já exige ativação explícita.

### D2. O CORS da IDE é mais grave do que "origem aberta"

- **Contexto:** a IDE tem o preset `custom`, que executa argumentos livres do Python (`ide.py:369-373`). `/api/run` lê o corpo sem conferir o `Content-Type` (`ide.py:1411-1415,1466`). Pela leitura, um site aberto no mesmo navegador poderia mandar a IDE executar código. NÃO VERIFICADO em execução.
- **Opções:** remover só o cabeçalho `Access-Control-Allow-Origin`; ou validar também a requisição.
- **Escolha:** remover o cabeçalho **e** exigir `Host` e `Origin` locais e `application/json` nos POST. Remover só o cabeçalho impede a leitura da resposta, não a execução.
- **Consequência:** é o primeiro item da Fase 0. Até lá, não deixe a IDE aberta enquanto navega em outros sites.

### D3. Usar `resumos_ia_docente` para o conteúdo coletado

- **Contexto:** o prompt pede para reaproveitar a tabela. Ela aceita um resumo por professor, não tem moderação nem proveniência, e a API a exibe direto.
- **Opções:** alterar a tabela atual; ou criar `coleta_resumos`.
- **Escolha:** criar `coleta_resumos`, por par matéria/professor. `tags_padronizadas` continua reaproveitada.
- **Consequência:** uma tabela a mais, porém o resumo atual e sua API não mudam, e o expurgo sabe o que invalidar.

### D4. "Hash do conteúdo + data" não basta como identidade

- **Contexto:** o prompt define `id_externo` alternativo como hash do conteúdo e da data. Duas pessoas que escrevem "concordo" no mesmo minuto virariam uma só mensagem.
- **Escolha:** incluir autor, em memória, e a ordem de ocorrência entre linhas idênticas. Usar HMAC, não hash simples, que permitiria testar palpites.
- **Consequência:** sem ID da plataforma, uma mensagem editada entra como nova. O limite fica documentado.

### D5. Prazo de 90 dias apagaria o produto

- **Contexto:** decidimos que a evidência expira com a mensagem. Se tudo sumir em 90 dias, os resumos também somem, e nenhum semestre teria dados do anterior.
- **Opções:** apagar tudo; guardar tudo; ou separar texto e derivados.
- **Escolha:** dois prazos. O texto e a evidência expiram primeiro. A opinião aprovada mantém só vínculo, aspecto e polaridade até o segundo prazo.
- **Consequência:** `autor_hash` dura até o segundo prazo, pois é necessário para contar autores. Continua sendo dado pseudonimizado sob a LGPD, então o responsável precisa aprovar o prazo.

### D6. Nome de terceiro em texto livre não tem detecção perfeita por regra

- **Contexto:** o prompt pede remover nomes de estudantes antes de gravar e ter vazamento zero. O nome do autor é conhecido e removível. Um terceiro citado só pelo primeiro nome, em minúsculas, não é detectável com segurança por regex e catálogo.
- **Escolha:** remover autores do lote com certeza, mascarar sequências com cara de nome fora do catálogo e preferir mascarar demais. Medir o restante no conjunto de avaliação da Fase 2.
- **Consequência:** a Fase 0 garante "nenhum nome de **autor** em disco", que é o critério do prompt. Ela não garante ausência total de nomes de terceiros. Um modelo **local** pode reforçar essa etapa depois, sem enviar texto não limpo à nuvem.

### D7. Descartar dado sensível por lista de palavras atinge textos legítimos

- **Contexto:** "Saúde Coletiva", "Ciência Política" e "Sociologia da Religião" são nomes de matéria possíveis.
- **Escolha:** descartar por léxico, mas ignorar ocorrências dentro de nomes do catálogo.
- **Consequência:** haverá descartes indevidos. Eles são contados por motivo, sem registrar o texto.

### D8. Apagar todo arquivo importado pode destruir a única cópia

- **Contexto:** o prompt manda apagar após o processamento. O CSV do `legacy` pode não ter outra cópia.
- **Escolha:** importar só da pasta `data-pipeline/data/entrada/` e apagar apenas nela, após uma execução concluída sem erro. Um caminho fora dela é recusado. O CSV do `legacy` não é apagado automaticamente.
- **Consequência:** quem coloca o arquivo na pasta já sabe que ele será apagado.

### D9. Aposentar o scraper do Facebook

- **Contexto:** o defeito 4 pede ID, link e data absoluta. Validar isso exige rodar contra o Facebook real, o que a política atual proíbe.
- **Escolha:** testar o contrato com HTML fictício e não investir em seletores reais. Recomendo aposentar o scraper.
- **Consequência:** se o time decidir mantê-lo, a validação dos seletores vira tarefa nova, com permissão documentada.

### D10. Identificação do robô

- **Contexto:** `get_materias.py:100` e `social/scraper.py:36` se apresentam como Chrome. A regra pede para não ocultar a automação.
- **Escolha:** remover do Facebook na Fase 0. No SIGAA, propor um `User-Agent` honesto na Fase 3, com medição, porque pode mudar uma coleta que funciona.
- **Consequência:** o contato exibido no `User-Agent` precisa ser escolhido pelo time.

## 2. Correções ao que as equipes já registraram

| Registro anterior | Correção | Evidência |
| :--- | :--- | :--- |
| "O repositório está em HEAD solto" | Não está. A branch ativa é `epic/refatoração-scraper`, com remoto configurado | `git rev-parse --abbrev-ref HEAD` e `git status -sb` |
| "`ensure_schema` precisa ser restrito a desenvolvimento" | Só os testes o chamam. Falta apenas uma trava preventiva | `tests/test_postgres_loader.py:18` é a única chamada |
| "`enrich_materias_ai.py` não existe" (`01-diagnostico.md`, item 7) | Existe em `backend/apps/catalog/management/commands/` | Linha 8 importa `google.genai`; linha 124 fixa `gemini-2.5-flash` |
| "UTF-16 não confirmado" (`01-diagnostico.md`, item 8) | O Git classifica o arquivo como binário, o que é compatível com UTF-16 | `git ls-files --eol` mostra `i/-text w/-text` |

Sobre o modelo: `01-diagnostico.md` cita a documentação oficial e informa que `gemini-2.5-flash` está depreciado. Não conferi essa página. A decisão não muda: o nome do modelo sai do código e vira variável de ambiente obrigatória.

## 3. Achados adicionais

| Achado | Evidência | Encaminhamento |
| :--- | :--- | :--- |
| Laço sem limite contra o SIGAA quando o seed não é criado | `sigaa/run.py:47-56`; `get_teacher_links.py` não tem `return` | Fase 0: uma tentativa e erro claro |
| `legacy` reaproveita JSON antigo sem limpar de novo | `legacy/parser.py:104-112` | Fase 0: limpar também na leitura |
| `main.py` captura as falhas e sai com código 0 | `main.py:109-144` | Os comandos novos saem com código diferente de zero. O comportamento atual fica para decisão do time |
| O `.gitignore` do pipeline reabre `legacy_reviews.json` | `data-pipeline/.gitignore`, bloco "Data Files" | Fase 0: remover a exceção. O `.gitignore` da raiz ainda cobre a pasta, e não há histórico desses arquivos no Git |
| O CI não roda os testes do pipeline | `.github/workflows/ci.yml` só tem `manage.py test`, e a saída `python` aponta para um filtro que não existe | Observação. Proponho um job próprio, se o time aprovar |
| `psycopg2` e `psycopg2-binary` juntos | `data-pipeline/requirements.txt:50-51` | Fase 0: manter um só |

## 4. O que mantivemos do prompt

Extensão do projeto atual, SIGAA como referência, Django como dono do schema, opiniões fora de `avaliacoes`, revisão humana obrigatória, precisão acima de cobertura e parada ao fim de cada fase.
