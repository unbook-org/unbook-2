# 03 — Schema do app Django `coleta`

**Situação:** as tabelas da `coleta/0001_initial` estão implementadas em `backend/apps/coleta` e testadas em SQLite. PostgreSQL **não verificado**. As tabelas das Fases 2 e 4 continuam como proposta.

## 1. Diagrama

```mermaid
erDiagram
    coleta_fontes ||--o{ coleta_execucoes : "executa"
    coleta_fontes ||--o{ coleta_mensagens : "origina"
    coleta_fontes ||--o{ coleta_supressoes : "bloqueia"
    coleta_execucoes |o--o{ coleta_mensagens : "gravou"
    coleta_mensagens |o--o{ coleta_mensagens : "responde a"
    coleta_mensagens ||--o{ opinioes_extraidas : "gera"
    coleta_mensagens ||--o{ opinioes_contexto : "deu contexto"
    opinioes_extraidas ||--o{ opinioes_contexto : "usou"
    opinioes_extraidas ||--o{ opinioes_aspectos : "tem"
    opinioes_extraidas ||--o{ opinioes_candidatos : "sugere"
    opinioes_extraidas ||--o{ coleta_resumos_opinioes : "compoe"
    coleta_resumos ||--o{ coleta_resumos_opinioes : "usa"
    coleta_resumos }o--o{ tags_padronizadas : "exibe"
    materias |o--o{ opinioes_extraidas : "vinculo"
    professores |o--o{ opinioes_extraidas : "vinculo"
    turmas |o--o{ opinioes_extraidas : "vinculo"
    materias ||--o{ coleta_resumos : "par"
    professores ||--o{ coleta_resumos : "par"
    materias |o--o{ catalogo_apelidos : "apelido"
    professores |o--o{ catalogo_apelidos : "apelido"

    coleta_fontes {
        uuid id PK
        string plataforma
        string identificador
        string metodo
        int retencao_texto_dias
        int retencao_derivados_dias
        bool ativa
    }
    coleta_execucoes {
        uuid id PK
        uuid fonte_id FK
        string status
        json contagens
        json cursor
        string erro_codigo
    }
    coleta_mensagens {
        uuid id PK
        uuid fonte_id FK
        uuid execucao_id FK
        uuid pai_id FK
        string id_externo_hash
        string autor_hash
        text texto_limpo
        datetime texto_expira_em
        datetime derivados_expiram_em
    }
    coleta_supressoes {
        uuid id PK
        uuid fonte_id FK
        string id_externo_hash
        string motivo
    }
    opinioes_extraidas {
        uuid id PK
        uuid mensagem_id FK
        uuid materia_id FK
        uuid professor_id FK
        uuid turma_id FK
        string semestre
        string status_vinculo
        string status_moderacao
        bool contem_acusacao_grave
    }
    opinioes_aspectos {
        uuid id PK
        uuid opiniao_id FK
        string aspecto
        string polaridade
        text evidencia
    }
    opinioes_candidatos {
        uuid id PK
        uuid opiniao_id FK
        uuid materia_id FK
        uuid professor_id FK
        decimal pontuacao
        string metodo
    }
    opinioes_contexto {
        uuid opiniao_id FK
        uuid mensagem_id FK
    }
    coleta_resumos {
        uuid id PK
        uuid materia_id FK
        uuid professor_id FK
        text texto
        string status
        int total_autores
    }
    coleta_resumos_opinioes {
        uuid resumo_id FK
        uuid opiniao_id FK
    }
    catalogo_apelidos {
        uuid id PK
        string apelido_normalizado
        uuid materia_id FK
        uuid professor_id FK
        string origem
    }
```

## 2. Regras gerais

- Chave primária `UUIDField(default=uuid.uuid4)`, como nos apps atuais.
- Semestre no formato `AAAA.P` (`2026.1`), igual a `turmas.semestre` (`catalog/models.py:155`). O `legacy` emite `2024/2` (`legacy/parser.py:230`), então o adaptador converte. Sem a conversão, o cruzamento com `turmas` nunca encontraria resultado.
- Nenhuma coluna guarda nome, ID, link ou perfil de quem escreveu.
- `__str__` dos modelos mostra só o ID e o status. O Django Admin grava essa representação no histórico, e o texto coletado vazaria por ali.

## 3. Tabelas

### `coleta_fontes`

| Coluna | Tipo | Regra |
| :--- | :--- | :--- |
| `id` | uuid | `uuid5(NAMESPACE_COLETA, "plataforma:identificador")`. Determinístico, para pipeline e Django concordarem sem consulta |
| `plataforma` | varchar(20) | `legacy`, `generico`, `whatsapp`, `telegram`, `facebook`, `instagram`, `reddit`, `discord`, `web` |
| `identificador` | varchar(200) | Apelido interno da fonte. Não usar número de telefone |
| `metodo` | varchar(30) | `arquivo`, `api_oficial`, `bot_oficial`, `http`, `navegador` |
| `autorizado_por` | varchar(150), nulo | Visível só para quem administra fontes |
| `autorizado_em` | date, nulo | |
| `autorizacao_referencia` | varchar(200), nulo | Onde está a prova da autorização |
| `retencao_texto_dias` | int positivo, nulo | Sugestão: 90 |
| `retencao_derivados_dias` | int positivo, nulo | A decidir pelo time. Deve ser maior ou igual ao prazo do texto |
| `chave_impressao` | varchar(16), nulo | Impressão digital da chave HMAC usada na primeira carga |
| `ativa` | bool | Padrão `false` |
| `criada_em`, `expurgada_em` | datetime | |

- **Única:** (`plataforma`, `identificador`).
- **CHECK `fonte_ativa_exige_cadastro`:** `ativa = false` ou todos os campos de autorização e retenção preenchidos.
- **CHECK `retencao_coerente`:** `retencao_derivados_dias >= retencao_texto_dias`.
- `chave_impressao` impede uma falha silenciosa: com outra chave, todos os hashes mudariam e a importação duplicaria tudo. Se a impressão não bater, a execução é recusada.

### `coleta_execucoes`

| Coluna | Tipo | Regra |
| :--- | :--- | :--- |
| `fonte_id` | FK | CASCADE |
| `inicio`, `batimento_em`, `fim` | datetime | `fim` nulo enquanto roda |
| `status` | varchar(15) | `em_andamento`, `concluida`, `parcial`, `falhou`, `bloqueada`, `abandonada` |
| `contagens` | json | `lidas`, `novas`, `duplicadas`, `atualizadas`, `descartadas`, `suprimidas`, `erros` |
| `cursor` | json, nulo | Posição para a coleta incremental. Sem dado pessoal |
| `erro_codigo` | varchar(60), nulo | Código interno. Nunca a mensagem original da exceção, que pode conter texto coletado |

- **Única parcial:** uma execução `em_andamento` por `fonte_id`. Um clique duplo ou dois terminais não rodam ao mesmo tempo.
- Uma execução sem batimento há mais de 30 minutos pode ser marcada como `abandonada` pela próxima.

### `coleta_mensagens`

| Coluna | Tipo | Regra |
| :--- | :--- | :--- |
| `fonte_id` | FK | CASCADE |
| `execucao_id` | FK, nulo | SET_NULL. Última execução que gravou a linha |
| `pai_id` | FK para a própria tabela, nulo | SET_NULL |
| `id_externo_hash` | char(64) | HMAC do ID externo |
| `autor_hash` | char(64), nulo | HMAC com escopo da fonte. Nulo quando a fonte não informa autor |
| `texto_limpo` | text, nulo | Nulo após a expiração do texto |
| `conteudo_hash` | char(64) | HMAC do texto limpo. Detecta edição e serve ao cache da LLM |
| `metadados` | json | Lista fechada: `campus`, `modalidade`, `didatica_0_10`, `dificuldade`, `recomendaria`, `resultado` |
| `publicado_em` | datetime, nulo | |
| `precisao_data` | varchar(12) | `exata`, `aproximada`, `desconhecida` |
| `requer_atencao` | bool | Máscara de nome incerta: o revisor confere o texto |
| `coletado_em` | datetime | |
| `texto_expira_em` | datetime | `coletado_em` + `retencao_texto_dias` |
| `derivados_expiram_em` | datetime | `coletado_em` + `retencao_derivados_dias` |

- **Única:** (`fonte_id`, `id_externo_hash`).
- **Índices:** (`fonte_id`, `conteudo_hash`), (`fonte_id`, `autor_hash`), `texto_expira_em`, `derivados_expiram_em`.
- Reimportar não estende a validade: `coletado_em` e as duas expirações são fixados na primeira gravação.
- `metadados` preserva as respostas do formulário antigo sem fingir que são `nota_didatica` ou `nota_dificuldade`, que usam escala de 1 a 5 (`review/models.py:63-64`).

### `coleta_supressoes`

Lista de mensagens removidas a pedido. Sem ela, reimportar o mesmo arquivo traria de volta o que alguém pediu para apagar.

| Coluna | Tipo | Regra |
| :--- | :--- | :--- |
| `fonte_id` | FK | CASCADE |
| `id_externo_hash` | char(64) | |
| `motivo` | varchar(20) | `remocao_solicitada`, `contestacao`, `expurgo_fonte`, `derivados_expirados` |
| `criada_em` | datetime | |

- **Única:** (`fonte_id`, `id_externo_hash`). Guarda só o hash, sem texto nem autor.

### `opinioes_extraidas`

| Coluna | Tipo | Regra |
| :--- | :--- | :--- |
| `mensagem_id` | FK | CASCADE |
| `ordem` | smallint | Posição da opinião dentro da mensagem |
| `origem` | varchar(12) | `formulario`, `importador`, `llm` |
| `materia_mencionada` | varchar(200), nulo | |
| `professor_mencionado` | varchar(200), nulo | Só de coluna mapeada como professor ou de nome achado no catálogo |
| `materia_id` | FK `materias`, nulo | PROTECT |
| `professor_id` | FK `professores`, nulo | PROTECT |
| `turma_id` | FK `turmas`, nulo | SET_NULL |
| `semestre` | varchar(10), nulo | `AAAA.P` |
| `relato_em_primeira_mao` | bool, nulo | |
| `contem_acusacao_grave` | bool | Padrão `false` |
| `confianca` | decimal(4,3), nulo | Informada pela LLM. Não basta para aprovar |
| `status_vinculo` | varchar(12) | `pendente`, `ambiguo`, `resolvido` |
| `metodo_vinculo` | varchar(20), nulo | `codigo`, `apelido`, `nome_exato`, `manual`, `llm_candidato` |
| `status_moderacao` | varchar(12) | `em_revisao` (padrão), `aprovada`, `rejeitada`, `restrita` |
| `modelo`, `versao_prompt` | varchar, nulos | Obrigatórios quando `origem = llm` |
| `criada_em`, `moderada_em` | datetime | |

- **Única:** (`mensagem_id`, `ordem`).
- **CHECK `aprovada_exige_vinculo`:** `aprovada` exige `status_vinculo = resolvido` e ao menos `materia_id` ou `professor_id`.
- **CHECK `grave_nunca_aprovada`:** `contem_acusacao_grave` e `aprovada` não coexistem.
- **CHECK `llm_exige_versao`:** `origem = llm` exige `modelo` e `versao_prompt`.
- **Índice:** (`materia_id`, `professor_id`, `status_moderacao`).
- Não há estado "publicada" aqui. O que se publica é o resumo, nunca a opinião individual.

### `opinioes_aspectos`

`opiniao_id` (CASCADE), `aspecto`, `polaridade`, `evidencia` (texto, nulo após expirar), com unicidade em (`opiniao_id`, `aspecto`, `polaridade`). Os valores são os do contrato `AspectoExtraido`.

### `opinioes_candidatos`

`opiniao_id` (CASCADE), `materia_id` ou `professor_id` (CASCADE), `pontuacao`, `metodo`.

- **CHECK `candidato_um_alvo`:** exatamente um dos dois preenchido.
- **Únicas parciais:** (`opiniao_id`, `materia_id`) e (`opiniao_id`, `professor_id`).

### `opinioes_contexto`

Liga a opinião às mensagens vizinhas usadas para interpretá-la. Os dois lados são CASCADE na linha de ligação. Antes de apagar uma mensagem, o serviço de expurgo apaga as opiniões que a usaram como contexto, porque também derivam dela.

### `catalogo_apelidos`

`apelido_normalizado`, `materia_id` ou `professor_id` (CASCADE), `origem`.

- **CHECK:** exatamente um alvo.
- **Únicas parciais:** (`apelido_normalizado`, `materia_id`) e (`apelido_normalizado`, `professor_id`).
- O mesmo apelido pode apontar para vários alvos. Nesse caso o vínculo fica `ambiguo` e vai para revisão.

### `coleta_resumos` e `coleta_resumos_opinioes`

| Coluna | Tipo | Regra |
| :--- | :--- | :--- |
| `materia_id`, `professor_id` | FK, obrigatórios | CASCADE |
| `texto` | text, nulo | Nulo quando `invalidado` |
| `status` | varchar(12) | `rascunho`, `publicado`, `invalidado` |
| `total_autores`, `total_relatos` | int | |
| `semestre_inicio`, `semestre_fim` | varchar(10), nulos | |
| `modelo`, `versao_prompt` | varchar | |
| `gerado_em`, `invalidado_em` | datetime | |
| `tags` | M2M `tags_padronizadas` | |

- **Única parcial:** um resumo `publicado` por (`materia_id`, `professor_id`).
- **CHECK `publicado_exige_cinco`:** `publicado` exige `total_autores >= 5` e `texto` não nulo.
- `coleta_resumos_opinioes` guarda quais opiniões entraram em cada resumo. É ela que permite invalidar o resumo certo.

## 4. Contagem de cinco autores

Para um par matéria/professor:

1. Considerar só opiniões `aprovada`, com os dois vínculos preenchidos.
2. Agrupar por fonte e contar `autor_hash` **distintos e não nulos**.
3. Uma fonte é elegível com cinco ou mais. Um par sem fonte elegível não tem resumo.
4. O resumo usa só opiniões de fontes elegíveis.
5. `total_autores` é o maior valor entre as fontes elegíveis, nunca a soma. A mesma pessoa pode estar em duas plataformas, e o HMAC por fonte impede saber.
6. Relatos sem autor nunca contam para os cinco. Se a fonte já for elegível, podem entrar no texto e em `total_relatos`.

**Consequência para o `legacy`:** o parser não reconhece nenhuma coluna de autor (`legacy/parser.py:46-59`). Sem ela, o formulário antigo **nunca** atinge cinco autores e não gera resumo sozinho. A pergunta está em `06-perguntas.md`.

## 5. Expiração e expurgo

São duas operações com efeitos diferentes.

| Efeito | Expiração do texto | Expurgo (pedido, contestação ou fim do prazo dos derivados) |
| :--- | :--- | :--- |
| `texto_limpo` | Vira nulo | Linha apagada |
| `evidencia` | Vira nulo | Linha apagada |
| Opiniões não aprovadas | Apagadas | Apagadas |
| Opiniões aprovadas | Mantêm vínculo, aspecto e polaridade | Apagadas |
| Opiniões que usaram a mensagem como contexto | Sem efeito | Apagadas |
| Supressão | Desnecessária: a linha permanece e impede a reimportação | Criada antes de apagar |
| Resumo ligado | Continua válido | Invalidado, com `texto` nulo |

- **Invalidação:** na mesma transação do expurgo, os resumos ligados passam a `invalidado`. Eles deixam de ser servidos na hora. Uma tarefa separada recalcula e só cria outro se ainda houver cinco autores na mesma fonte.
- **Também invalidam o resumo:** rejeitar uma opinião usada, corrigir o vínculo dela, marcá-la como grave ou receber uma edição da mensagem.
- **Resumo sem citação literal:** é condição para ele sobreviver à expiração do texto. A Fase 2 precisa testar isso.
- **Expurgo de fonte:** apaga execuções, mensagens e derivados. A linha da fonte fica, com `ativa = false` e `expurgada_em`, como prova da autorização. Ela pode ser apagada por opção separada.
- **Backups:** o expurgo não alcança cópias de segurança do banco. O prazo delas precisa constar na política de retenção.

### Cascata: um cuidado obrigatório

`on_delete=CASCADE` do Django é aplicado pelo ORM. A coluna no banco não recebe a mesma regra por padrão. Um `DELETE` em SQL vindo do pipeline não apagaria os derivados e falharia pela chave estrangeira.

**Decisão:** só o Django apaga. Expiração, expurgo e invalidação ficam em `coleta/services.py`, chamados por comandos de gerenciamento. O pipeline apenas insere e atualiza.

## 6. Conferência com o que existe

| Existente | Achado | Decisão |
| :--- | :--- | :--- |
| `avaliacoes` | Exige matéria e notas e publica por padrão (`review/models.py:35,63-64,84`) | Não usar. Médias são calculadas direto dela (`catalog/services.py:566-576`) |
| `resumos_ia_docente` | `OneToOne` com professor, sem status nem proveniência (`review/models.py:144`), e a API o exibe direto (`catalog/services.py:601`) | Não reaproveitar. Usar `coleta_resumos` |
| `tags_padronizadas` | Compatível | Reaproveitar por M2M na publicação |
| `materias.codigo_materia` | Não é único sozinho. A unicidade é com `nivel_de_ensino` (`catalog/models.py:71-76`) | Código com mais de um nível gera candidatos, com graduação primeiro |
| `professores.nome_completo` | Não é único (`catalog/models.py:128`) | Homônimos vão para revisão |
| `turmas.professor` e `turmas.professores` | Há FK e M2M (`catalog/models.py:148-154`) | Consultar os dois ao cruzar matéria, professor e semestre |
| `turmas` | O loader atualiza a linha existente e mantém o ID (`postgres_loader.py:643-649`) | FK segura. `SET_NULL` cobre exclusões manuais |
| Turma ausente | O banco pode não ter semestres antigos | Ausência não prova que o professor não deu a matéria. Vai para revisão |
| `load_departamentos` e `load_materias` | Com `reviews`, criam departamentos e matérias `LEG...` a partir de opiniões (`postgres_loader.py:918-921,1118-1125`) | Contraria "SIGAA é a fonte de verdade". `run_loader` não usa esse caminho. Remover o parâmetro na Fase 0 |
| `ensure_schema` | Só os testes o chamam (`tests/test_postgres_loader.py:18`) e o schema dele não tem `turmas_professores` nem `resumo_ia` | Já não cria tabelas em produção. Falta só uma trava que recuse banco diferente de SQLite |

**PROTECT em matéria e professor:** apagar um professor com opiniões passa a exigir o expurgo delas antes. `CASCADE` apagaria sem invalidar resumos, e `SET_NULL` violaria `aprovada_exige_vinculo`. O custo é que excluir um departamento ou uma matéria pelo Admin pode ser recusado.

## 7. Como o pipeline grava

- **Módulo:** `data-pipeline/src/loaders/coleta_loader.py`, com SQLAlchemy Core.
- **Idempotência:** `INSERT ... ON CONFLICT` na chave (`fonte_id`, `id_externo_hash`), disponível em PostgreSQL e SQLite.
- **Tipos:** `sqlalchemy.Uuid`, para casar com a representação do Django nos dois bancos. NÃO VERIFICADO em execução.
- **Definição duplicada:** o pipeline declara as colunas que usa. Um teste de paridade compara essa declaração com os modelos Django e falha se divergirem.
- **Edição:** mesmo `id_externo_hash` com outro `conteudo_hash` atualiza o texto e marca a mensagem para reprocessar. A remoção das opiniões antigas e a invalidação do resumo são feitas pelo serviço Django.

## 8. Migrações

| Migração | Fase | Conteúdo |
| :--- | :--- | :--- |
| `coleta/0001_initial` | 1 | `coleta_fontes`, `coleta_execucoes`, `coleta_mensagens`, `coleta_supressoes`, `opinioes_extraidas`, `opinioes_candidatos`, `catalogo_apelidos` |
| `coleta/0002` | 2 | `opinioes_aspectos`, `opinioes_contexto` |
| `coleta/0003` | 2 ou 4 | `coleta_resumos`, `coleta_resumos_opinioes` |
| Embeddings | 2, se necessário | Tabela separada por modelo, com `pgvector` |

**Embeddings ficam fora da primeira migração.** O pacote Python `pgvector` não está em `backend/requirements.txt`, os testes do backend usam SQLite (`settings.py:153-160`) e a dimensão depende do modelo escolhido. Primeiro medimos se similaridade textual basta para sugerir candidatos.
