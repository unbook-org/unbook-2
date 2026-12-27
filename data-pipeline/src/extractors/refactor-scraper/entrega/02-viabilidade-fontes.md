# 02 — Viabilidade por fonte

## Como ler

- **Risco** combina a chance de bloqueio, de violar termos e de expor pessoas.
- **Esforço** é relativo entre as fontes: P (um módulo pequeno), M (módulo com casos especiais), G (integração externa com aprovação).
- **NÃO VERIFICADO**: a busca na web foi negada nesta tarefa (`WebSearch`: "you haven't granted it yet"). As URLs marcadas são os endereços oficiais a conferir. Elas não foram abertas, e o limite descrito vem do pedido original ou de conhecimento geral.
- Nenhum limite NÃO VERIFICADO pode virar regra de código antes de alguém abrir a página e registrar a data da consulta.

## Resumo

| Fonte | Método recomendado | Autorização necessária | Risco | Esforço | Fase | Situação |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Importador genérico (CSV, JSON, texto colado) | Arquivo local com mapeamento de colunas | A mesma da fonte de onde o arquivo saiu | Baixo | M | 1 | Viável |
| Formulário UnBook 1.0 (`legacy`) | CSV local | Responsável pelo formulário, com o aviso dado aos respondentes | Médio | P | 1 | Viável com dados fictícios. Dados reais dependem de LGPD |
| WhatsApp | Arquivo "Exportar conversa" enviado por participante | Administrador do grupo e aviso aos participantes | Alto | M | 3 | Viável com autorização |
| Telegram | Bot que apenas direciona ao formulário | Conferir os termos antes | Alto se coletar, baixo se só direcionar | P | 3 | Só o direcionamento, até validar os termos |
| Facebook: post fixo com link para o formulário | Publicação manual do administrador | Administrador do grupo | Baixo | P | 3 | Viável, sem código |
| Facebook: exportação pelo administrador | Importador genérico | Administrador e aviso aos participantes | Alto | P | 3 | Depende de existir uma exportação. NÃO VERIFICADO |
| Facebook: scraper com cookies | Playwright existente | Permissão da plataforma | Muito alto | M | — | Desligado. Recomendo aposentar |
| Instagram | API oficial, só comentários da conta do UnBook | Dono da conta e revisão do app | Médio | G | 3 | Viável com aprovação externa |
| Reddit | API oficial | Aprovação prévia da plataforma | Médio | G | 3 | Opcional |
| Discord | Bot oficial instalado pelo administrador | Administrador do servidor e aviso aos participantes | Alto | G | 3 | Avaliar termos caso a caso |
| Domínios do time | A definir | A definir | A definir | A definir | 3 | **Pendente**: o time ainda não preencheu a tabela |

O importador genérico cobre WhatsApp, Facebook e qualquer rede sem integração. Ele entrega valor antes de todos os conectores, por isso vem na Fase 1.

## SIGAA (catálogo, não opinião)

As cinco extrações do SIGAA continuam como estão. A mudança é de comportamento, não de tecnologia.

| Extração | Tecnologia atual | Risco | Esforço da correção | Observação do código |
| :--- | :--- | :--- | :--- | :--- |
| Turmas | Selenium + BeautifulSoup | Médio | — | Sem mudança na Fase 0 |
| Departamentos | Selenium + BeautifulSoup | Baixo | — | Sem mudança na Fase 0 |
| Matérias | Selenium + requests | Médio | P | `get_materias.py:100` envia um `User-Agent` de Chrome fixo |
| Lista de docentes | Selenium | Médio | P | `sigaa/run.py:47-56` repete sem limite se o arquivo de seed não for criado |
| Perfil do docente | Scrapy | **Alto** | P | `sigaa/run.py:67-72` ignora `robots.txt` e usa até 32 requisições simultâneas |

- **Autorização:** as páginas são públicas. A conveniência de avisar a universidade sobre a coleta é decisão do time.
- **`robots.txt` do SIGAA:** NÃO VERIFICADO. Conferir em `https://sigaa.unb.br/robots.txt`. Se ele proibir as páginas usadas, a coleta para e o time decide se pede autorização à universidade. O código não contorna.
- **Tempo de execução:** passar de 32 para 2 requisições simultâneas deixa a coleta mais lenta. A duração atual não foi medida.

## Detalhes por plataforma

### WhatsApp

- **Método:** importar `.txt` ou `.zip` exportado pelo próprio participante. Sem WhatsApp Web automatizado e sem cliente não oficial.
- **Limite:** os termos restringem coleta automatizada e clientes não oficiais. NÃO VERIFICADO: `https://www.whatsapp.com/legal/terms-of-service`.
- **Formato do arquivo:** não há especificação pública confirmada. Android e iOS variam em data, colchetes e marca de mídia omitida. O parser deve nascer de fixtures fictícias que imitem os dois formatos.
- **Risco principal:** o arquivo contém nome ou telefone de todos os participantes. Ele só pode existir na pasta de entrada durante a importação.
- **Mídia do `.zip`:** ler apenas o `.txt`. Nunca extrair fotos, áudios ou contatos para o disco.
- **Ambiguidade de data:** `03/04/2026` pode ser dia/mês ou mês/dia. Se o arquivo não resolver a dúvida, gravar `precisao_data="desconhecida"`.

### Telegram

- **Método:** bot que responde com o link do formulário e não guarda mensagens.
- **Limite:** o pedido informa que os termos proíbem raspar ou agregar dados para uso com IA. NÃO VERIFICADO: `https://telegram.org/tos` e `https://telegram.org/tos/bot-developers`.
- **Decisão:** receber relatos pelo bot só depois de alguém conferir as duas páginas e registrar a conclusão.

### Facebook

- **Limite:** o pedido informa que a API de Grupos foi removida em abril de 2024. NÃO VERIFICADO: `https://developers.facebook.com/docs/graph-api/changelog`.
- **Scraper atual:** usa cookies de sessão pessoal e oculta a automação (`social/scraper.py:33,42`). Um bloqueio atingiria a conta de quem cedeu os cookies.
- **Alerta do código:** `social/run.py:22` raspa quando `--scrape-facebook` é usado **ou quando o dump não existe**. `main.py` usa `--source all` por padrão. Hoje a raspagem só não acontece porque falta `import asyncio`. Corrigir a importação sem desligar a fonte antes **ativaria** a raspagem.
- **Recomendação:** aposentar o scraper e usar o post fixo com link para o formulário.

### Instagram

- **Método:** comentários em publicações da conta profissional do UnBook, pela API oficial.
- **Limite:** o pedido informa 30 hashtags por 7 dias e exigência de revisão do app. NÃO VERIFICADO: `https://developers.facebook.com/docs/instagram-platform`.
- **Recomendação:** não usar busca por hashtag. Ela consome cota, exige revisão e traz conteúdo de pessoas sem relação com o UnBook.

### Reddit

- **Limite:** o pedido informa aprovação prévia para a API. NÃO VERIFICADO: `https://support.reddithelp.com` (política de uso da API) e `https://redditinc.com/policies/data-api-terms`.
- **Ponto a conferir:** se os termos permitem processar o conteúdo com LLM e por quanto tempo ele pode ser guardado.

### Discord

- **Limite:** ler o conteúdo das mensagens pode exigir permissão especial do bot, e os termos restringem o uso dos dados. NÃO VERIFICADO: `https://discord.com/developers/docs/policies-and-agreements/developer-policy`.
- **Método:** um servidor por cadastro de fonte, com autorização do administrador de cada um.

### Domínios do time

| Domínio ou URL | O que coletar | Exige login? | O que funcionou | O que não funcionou |
| :--- | :--- | :--- | :--- | :--- |
| Pendente do time | | | | |

Quando a lista chegar, cada domínio passa por esta triagem, nesta ordem:

1. Há API, feed ou JSON próprio?
2. O que dizem `robots.txt` e os termos de uso?
3. Exige login? Se sim, quem autoriza?
4. HTTP simples resolve? Só então considerar navegador.

A experiência registrada pelo time prevalece. Uma discordância técnica exige um teste que reproduza o resultado.

## Regra comum a todas as fontes de opinião

Uma fonte só executa se o cadastro tiver, ao mesmo tempo:

- método de coleta;
- responsável pela autorização, data e referência;
- prazos de retenção definidos;
- `ativa = true`.

Sem isso, a execução é recusada antes de abrir arquivo ou rede. Diante de CAPTCHA, login ou bloqueio, o conector para, registra o motivo e não tenta de novo.
