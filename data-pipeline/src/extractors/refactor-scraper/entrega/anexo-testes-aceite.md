# Anexo — matriz de testes de aceite das Fases 0 e 1

Esta matriz especifica testes automatizados para execução posterior à aprovação do plano. Não contém código de teste. Os casos usam fixtures locais fictícias, dependências substituídas por doubles e banco temporário quando necessário; nenhum caso acessa a rede ou usa conversas reais.

## Convenções das fixtures

- **Mensagem fictícia:** identificadores e texto inventados, sem conteúdo de usuários reais.
- **Dados pessoais-canário:** `Lia Exemplo`, `123.456.789-09`, matrícula `202612345`, telefone `(61) 91234-5678` e `lia.exemplo@example.invalid`. São valores sintéticos destinados a detectar vazamento.
- **SIGAA fake:** catálogo local com códigos, matérias, docentes e turmas fictícios.
- **Fonte fake:** fonte em memória com plataforma, método, responsável, data e referência de autorização configuráveis.
- **Persistência fake:** diretório temporário e banco de teste, ambos inspecionáveis ao fim do caso.
- **LLM fake:** provedor local determinístico que registra apenas a entrada recebida e devolve resposta fixa; nenhuma chamada externa.

## Matriz — Fase 0: base

| ID / critério de aceite | Fixture fictícia | Ação | Resultado esperado |
|---|---|---|---|
| F0-01 — defeito 1: execução social importa e inicia corretamente | Um lote social vazio e doubles para scraper e parser | Invocar o ponto de entrada da execução social | Não ocorre `NameError` por `asyncio`; a orquestração inicia e encerra normalmente. A fixture não chama a plataforma. |
| F0-02 — defeito 2: execução SIGAA apenas de turmas | Arquivo local de turmas e extractor SIGAA fake | Executar o fluxo limitado a turmas | Não ocorre `NameError` por `SIGAA_CLASSES_PROCESSED_FILE`; o arquivo configurado é lido/escrito no caminho esperado. |
| F0-03 — defeito 3: parser social não persiste nomes de autores | Captura DOM sintética contendo `Lia Exemplo`, mais post fictício | Processar e serializar a saída social | O nome e qualquer referência identificável do autor não aparecem em nenhum artefato persistido; o conteúdo acadêmico permitido continua disponível. |
| F0-04 — defeito 4: identidade, vínculo e data da publicação | Post fictício com ID `post-001`, URL local ilustrativa, timestamp fixo, pergunta e resposta | Extrair e normalizar a mensagem | A saída mantém ID externo estável, relação pai/filho quando aplicável, link e data absoluta/precisão; não depende de texto relativo como “há 3 sem”. Duas execuções da mesma fixture produzem a mesma identidade. |
| F0-05 — defeito 5: loader carrega opiniões | Opinião fictícia ligada a matéria/docente do SIGAA fake e loader com banco de teste | Carregar opiniões por meio do contrato suportado | O loader grava os registros no destino de opiniões definido pelo schema, preserva os vínculos e não grava em `avaliacoes`; ausência de opinião resulta em zero inserções, sem erro. |
| F0-06 — defeito 6: Scrapy respeita robots e concorrência | Respostas locais simuladas para `robots.txt` permitindo uma URL e proibindo outra; configuração de concorrência instrumentada | Iniciar crawler sobre páginas fake | A URL proibida não é requisitada, `ROBOTSTXT_OBEY` está habilitado e a concorrência por domínio fica entre 1 e 2. O teste não faz requisição real. |
| F0-07 — defeito 7: provedor/modelo configurável e dependência declarada | Ambiente isolado com configuração de provedor/modelo e import guard que não permite rede | Construir o cliente de IA e verificar metadados de dependência/configuração | O modelo é obtido da configuração e não fica fixo no código; a dependência do provedor usado está declarada no manifesto aplicável. O teste valida configuração e construção local, não disponibilidade externa do modelo. |
| F0-08 — defeito 8: requirements em UTF-8 | Fixture de leitura do manifesto `data-pipeline/requirements.txt` | Decodificar o arquivo estritamente como UTF-8 e validar linhas de dependência | A decodificação termina sem erro e as dependências diretas estão representadas sem BOM/UTF-16. |
| F0-09 — defeito 9: contrato legacy compatível | CSV fictício com uma linha válida e uma linha inválida, segundo os campos existentes do parser | Parsear e validar a saída contra `ReviewContract` | A saída emitida pelo parser é validada pelo contrato; campos obrigatórios, tipos e comportamento da linha inválida coincidem com o contrato documentado. |
| F0-10 — zero nome de autor, CPF, matrícula, telefone e e-mail em disco | Mensagem sintética contendo todos os dados pessoais-canário em autor e texto; diretório temporário vazio | Executar limpeza e todo o fluxo até serialização/armazenamento, inspecionando recursivamente bytes e texto de cada arquivo gerado | Nenhum canário, inclusive forma normalizada ou formatada, aparece em arquivos, JSON, logs ou registros persistidos. Professor fictício presente no catálogo SIGAA continua preservado quando usado como contexto acadêmico. |
| F0-11 — falha fechada sem chave HMAC | Mensagem fictícia com autor e configuração sem chave HMAC | Executar etapa de pseudonimização | A execução falha com erro explícito de configuração antes de persistir dados ou chamar o LLM; não existe chave padrão, hash alternativo ou artefato parcial. |
| F0-12 — HMAC escopado por fonte | Mesmo autor fictício em duas fontes fake e chave de teste fixa | Calcular a referência pseudônima por fonte | A mesma fonte produz resultado estável; fontes distintas produzem referências diferentes. O valor bruto do autor não é emitido em saída persistida nem log. |
| F0-13 — fonte sem autorização é recusada | Fonte fake sem responsável, sem data ou sem referência de autorização (um campo ausente por subcaso) | Solicitar execução do conector | Cada fonte incompleta é recusada antes da coleta; o motivo identifica o requisito ausente e nenhum extractor é iniciado. |
| F0-14 — CORS rejeita origem não permitida | Aplicação IDE em cliente de teste; origem `https://origem-nao-autorizada.example.invalid` e origem local permitida configurada | Enviar requisições de preflight e POST de teste para a rota protegida | A origem não permitida não recebe autorização CORS e o POST é rejeitado conforme a política; a origem explicitamente permitida segue o comportamento esperado. Nenhum servidor externo é acessado. |
| F0-15 — opções de ocultação de automação removidas | Configuração fake do scraper e inspeção das opções/parâmetros de navegador | Construir o navegador em modo de teste | Não são aplicadas opções que removam `navigator.webdriver` ou ocultem `AutomationControlled`; o scraper social permanece desligado por padrão. Não inicia navegador real. |

## Matriz — Fase 1: importador e fila de revisão

| ID / critério de aceite | Fixture fictícia | Ação | Resultado esperado |
|---|---|---|---|
| F1-01 — importador genérico CSV | CSV local com cabeçalhos fictícios configuráveis para texto, data e identificador | Mapear colunas e importar | Registros válidos são normalizados no contrato comum; colunas ausentes ou mapeamento inválido produzem erro claro sem gravação parcial. |
| F1-02 — importador genérico JSON | JSON local com lista de mensagens fictícias, incluindo campo opcional ausente | Mapear campos e importar | Mensagens válidas são normalizadas; campos ausentes permanecem nulos/desconhecidos conforme o contrato, sem inventar valores. JSON malformado é rejeitado com mensagem de erro. |
| F1-03 — texto colado | Texto multilinha fictício fornecido diretamente ao importador | Importar com mapeamento explícito | A mensagem preserva conteúdo e quebras de linha relevantes, aplica limpeza antes de persistir e não cria identificador pessoal. Entrada vazia é tratada como vazia, sem mensagem criada. |
| F1-04 — importação repetida é idempotente | Mesmo arquivo CSV fictício importável duas vezes, com IDs externos estáveis | Importar o arquivo duas vezes na mesma fonte | A segunda execução não cria mensagens nem opiniões duplicadas; contagens e chaves únicas refletem apenas um registro por identidade estável. |
| F1-05 — IDs ausentes usam identidade determinística | Duas importações da mesma mensagem fictícia sem ID externo, com conteúdo e data fixa | Importar ambas | O hash derivado de conteúdo e data é estável e impede duplicação; mensagens com conteúdo ou data distintos recebem identidades distintas. |
| F1-06 — entrada inválida não contamina a execução | Arquivo local com uma linha válida e outra inválida | Importar conforme a política transacional documentada | A linha inválida recebe erro identificável; não há estado parcial inconsistente, e linhas válidas seguem a política definida pelo importador. Nenhum texto pessoal-canário aparece no erro/log. |
| F1-07 — nada publicado automaticamente | Mensagem/opinião fictícia válida e resolvida contra catálogo fake | Importar até a fila de revisão e inspecionar status e consulta de publicação | Registro termina em `em_revisao`; não é publicado nem incluído em resumo público. Importar repetidamente mantém esse estado. |
| F1-08 — acusação grave não é publicada | Mensagem fictícia com marcador de acusação grave e classificação fake correspondente | Processar até moderação | O registro fica na fila restrita, não é publicado nem usado em resumo. Logs contêm apenas contagens/IDs internos, sem texto. |
| F1-09 — opinião não entra em avaliações nativas | Opinião fictícia sem notas, ligada a matéria e professor do catálogo fake | Carregar até a fila de revisão e consultar tabelas de teste | A opinião fica no armazenamento de coleta; nenhuma linha é criada em `avaliacoes` e nenhuma nota é inventada. |
| F1-10 — arquivo importado é removido após processamento | Arquivo de importação fictício em diretório temporário | Processar importação até o resultado terminal | O arquivo de origem é apagado após processamento bem-sucedido; em erro, a política de limpeza também remove o temporário sem deixar cópia com dados pessoais. |

## Critérios de execução

- Executar com fixtures locais e banco temporário; bloquear chamadas HTTP, DNS e clientes de provedores externos.
- Fixar relógio, aleatoriedade e chave HMAC de teste por fixture; nunca usar relógio real ou segredos de produção.
- Para F0-10, verificar arquivos, logs capturados, conteúdo de banco e argumentos capturados pelo LLM fake, não apenas o JSON final.
- O aceite exige todos os casos aplicáveis passando. Falha de ambiente/dependência deve ser reportada separadamente de falha funcional.
- Esta matriz é especificação: os testes executáveis e a verificação da Fase 0/1 ficam para depois da aprovação, conforme o plano da equipe.
