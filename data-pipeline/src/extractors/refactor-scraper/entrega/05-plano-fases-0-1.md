# 05 — Plano das Fases 0 e 1

**Situação:** Fase 0 aprovada e implementada. Após a revisão de segurança, o usuário autorizou a Fase 1 com dados fictícios, com S1 e S3 corrigidas. A Fase 1 está **parcial**: critérios 23 a 28, 33, 34 e 40 implementados (26 sem teste dedicado, 34 testado só no semestre). O adaptador do `legacy`, o apagamento do arquivo importado e a substituição de mensagem editada também estão implementados. Faltam execuções, prévia, Admin, expurgo e o vínculo com o catálogo. PostgreSQL **não verificado**. As duas fases não acessam a rede.

### Evidência da Fase 0

`./.venv-equipes-testes/Scripts/python.exe -m pytest data-pipeline/tests -q -p no:cacheprovider`: 83 testes passaram. Os testes dos defeitos 1 e 2 falharam antes da correção com `NameError` (`asyncio` e `SIGAA_CLASSES_PROCESSED_FILE`). O `--basetemp` não é mais necessário: `tests/conftest.py` define o `tmp_path`.

| Critério | Situação |
| :--- | :--- |
| 1–15, 18–22 | Atendidos, com teste ou leitura do código. O 13 não foi validado contra o site real |
| 16 | **Não verificado**: não houve instalação limpa |
| 17 | **Não verificado**: sem `google-genai` instalado, o comando do backend não foi executado |

### Evidência da Fase 1

- `./.venv-equipes-testes/Scripts/python.exe -m pytest data-pipeline/tests -q -p no:cacheprovider`: 102 testes passaram.
- `./.venv-equipes-testes/Scripts/python.exe -m pytest backend/apps/coleta -q -p no:cacheprovider`: 6 testes passaram.

O critério 8 da Fase 0 sobre `requirements.txt` em UTF-8 não estava atendido: o arquivo continuava em UTF-16. Corrigido nesta rodada, com teste.

## 1. Preparação

1. A branch ativa é `epic/refatoração-scraper`, não um HEAD solto.
2. Criar `feat/coletor-fase-0` a partir dela, antes do primeiro commit. A Fase 1 usa `feat/coletor-fase-1`, criada depois da aprovação da Fase 0.
3. Rodar a suíte atual e registrar o resultado como linha de base:
   - Antes da Fase 0: 24 testes passaram (Python 3.14.7).
   - A venv já tem as dependências de `data-pipeline/requirements.txt`. Para recriá-la: `./.venv-equipes-testes/Scripts/python.exe -m pip install -r data-pipeline/requirements.txt` (este comando não foi executado).
   - `pip install -e .[test]` não funciona na raiz, que não tem `pyproject.toml` nem `setup.py`.

| Suíte | Comando, a partir da raiz |
| :--- | :--- |
| Pipeline | `python -m pytest data-pipeline/tests -q` |
| App `coleta` | `python -m pytest backend/apps/coleta -q` |

O segundo comando depende de um `backend/conftest.py` que configure o Django e crie o banco de teste. `settings.py:105` já reconhece o pytest e usa SQLite. `python manage.py test` deve continuar funcionando.

## 2. Módulo de privacidade

**Local:** `data-pipeline/src/privacidade/`. É o único caminho entre a coleta e qualquer gravação.

### Contratos

```python
# src/contratos/mensagens.py
class MensagemColetada(BaseModel):      # só em memória
    fonte_id: UUID
    id_externo: str
    id_externo_pai: str | None
    autor_ref: str | None
    texto: str
    publicado_em: datetime | None
    precisao_data: Literal["exata", "aproximada", "desconhecida"]
    # Estruturados, opcionais, vindos de coluna mapeada:
    materia_informada: str | None
    professor_informado: str | None
    semestre_informado: str | None
    metadados: dict[str, str | int | float | bool | None]

class MensagemLimpa(BaseModel):         # única forma aceita pelo loader
    fonte_id: UUID
    id_externo_hash: str
    id_externo_pai_hash: str | None
    autor_hash: str | None
    texto_limpo: str
    conteudo_hash: str
    publicado_em: datetime | None
    precisao_data: Literal["exata", "aproximada", "desconhecida"]
    materia_mencionada: str | None
    professor_mencionado: str | None
    semestre: str | None                # AAAA.P
    metadados: dict[str, str | int | float | bool | None]
    requer_atencao: bool                # máscara incerta
```

`autor_ref`, `texto` e os IDs ficam fora do `repr`. Os dois modelos usam `hide_input_in_errors`, para um erro de validação não imprimir o texto original.

### Funções

```python
# src/privacidade/chaves.py
def carregar_chave() -> ChaveColeta
    # lê COLETA_HMAC_KEY; ChaveAusenteError se faltar ou tiver menos de 32 bytes
def impressao_da_chave(chave: ChaveColeta) -> str

# src/privacidade/pseudonimos.py
def hash_autor(autor_ref: str | None, fonte_id: UUID, chave: ChaveColeta) -> str | None
def hash_mensagem(id_externo: str, fonte_id: UUID, chave: ChaveColeta) -> str
def id_externo_derivado(autor_ref: str | None, publicado_em: datetime | None,
                        texto: str, ocorrencia: int) -> str

# src/privacidade/catalogo_nomes.py
class CatalogoNomes:
    def contem_professor(self, trecho: str) -> bool
    def contem_termo_academico(self, trecho: str) -> bool

# src/privacidade/limpeza.py
def limpar_texto(texto: str, autores_do_lote: frozenset[str],
                 catalogo: CatalogoNomes) -> ResultadoLimpeza

# src/privacidade/porta.py
def preparar_mensagens(mensagens: Iterable[MensagemColetada], chave: ChaveColeta,
                       catalogo: CatalogoNomes) -> ResultadoLote
    # ResultadoLote: mensagens limpas + contagem de descartes por motivo
```

### Regras

1. **Chave própria.** Sem valor padrão. Se for igual a `ANONYMOUS_SALT`, a execução falha.
2. **Escopo por fonte.** O HMAC inclui um rótulo de uso, a versão e o `fonte_id`. O mesmo autor em duas fontes gera hashes diferentes.
3. **Ordem das máscaras:** URL, e-mail, CPF, telefone, matrícula, `@usuário`, nomes. Ela evita que uma regra parta o que outra reconheceria.
4. **Marcadores:** `[LINK]`, `[EMAIL]`, `[CPF]`, `[TELEFONE]`, `[MATRICULA]`, `[USUARIO]`, `[PESSOA]`. Onze dígitos seguidos são ambíguos entre CPF e telefone; qualquer um dos dois marcadores serve.
5. **Preservar:** código de matéria (`MAT0025`), semestre (`2024.1`, `2024/1`), notas e horários.
6. **Nomes:** nome completo de professor do catálogo é preservado. Autor do lote é mascarado, inclusive só pelo primeiro nome. Em conflito entre autor e professor, mascarar e marcar `requer_atencao`.
7. **Nome fora do catálogo** em texto livre vira `[PESSOA]`. Em coluna mapeada como professor, é mantido, porque o contexto acadêmico é certo, mas passa pelas máscaras de contato e documento.
8. **Dado sensível:** descartar a mensagem e contar o motivo. Termos dentro de nomes do catálogo não contam.
9. **Limpar duas vezes** dá o mesmo resultado que limpar uma vez.
10. **Log:** só contagens e IDs internos.

## 3. Fase 0 — Base

### Ordem de execução

| Passo | Entrega | Motivo da ordem |
| :--- | :--- | :--- |
| 0.1 | Linha de base dos testes | Comparar antes e depois |
| 0.2 | IDE protegida (`Host`, `Origin`, JSON, sem CORS) | Maior risco atual |
| 0.3 | Facebook desligado e sem ocultação de automação | Precisa vir antes do 0.4 |
| 0.4 | Defeitos 1 e 2 | O defeito 1 hoje segura a raspagem |
| 0.5 | Módulo de privacidade | Base para 0.6 e para a Fase 1 |
| 0.6 | `social` e `legacy` passam pelo módulo; defeitos 3 e 4 | Nenhum autor em disco |
| 0.7 | SIGAA respeitoso; defeito 6 e laço sem limite | Independente dos demais |
| 0.8 | Dependências, modelo por variável, contrato e documentação; defeitos 7, 8 e 9 | Fecha a fase |

O defeito 5 (carga de opiniões) é entregue na Fase 1.

### Critérios de aceite

1. Os testes que reproduzem os defeitos 1 e 2 falham antes da correção e passam depois. O relatório mostra as duas execuções.
2. Com o ambiente padrão e sem dump no disco, `run_social_pipeline()` não abre navegador e devolve o motivo "fonte desativada". O mesmo vale com `scrape=True`.
3. O código do pipeline não contém `AutomationControlled`, a alteração de `navigator.webdriver` nem o `User-Agent` falso do Facebook.
4. Na IDE, um POST em `/api/run`, `/api/preview` ou `/api/stop` recebe 403 com `Origin` externo, com `Origin` ausente ou com `Host` não local. Recebe 415 sem `application/json`. Em todos os casos, nenhum processo é iniciado ou parado. O botão de parar da própria tela chama `/api/stop` sem `Content-Type` (`ide.py:1297`) e precisa ser ajustado junto.
5. A IDE não envia `Access-Control-Allow-Origin`. GET com `Host` não local recebe 403. A tela atual continua carregando e executando presets.
6. A IDE recusa iniciar em endereço que não seja local.
7. Sem `COLETA_HMAC_KEY`, com chave curta ou igual a `ANONYMOUS_SALT`, a execução falha antes de ler a entrada e sem criar arquivo. A checagem fica em `run_social_pipeline` e `run_legacy_pipeline`; `run_legacy_parser` chamado direto não gera hash e não exige chave, o que mantém os testes atuais válidos.
8. O mesmo autor na mesma fonte gera o mesmo hash. Em fontes diferentes, gera hashes diferentes.
9. Depois de processar a fixture social, nenhum arquivo gerado contém nome de autor, telefone, e-mail, CPF, matrícula, `@usuário` ou link de perfil. O teste varre todos os arquivos da pasta temporária.
10. `limpar_texto` mascara CPF e telefone com e sem pontuação e preserva `MAT0025`, `2024.1` e o nome completo de um professor do catálogo.
11. A raspagem social não grava dump bruto. O processamento acontece em memória.
12. O `legacy` aplica o módulo novo ao CSV e também ao JSON já existente. Os testes atuais de `test_legacy_parser.py` continuam passando.
13. Com HTML ou estrutura fictícia, o social emite ID externo e `precisao_data="aproximada"` para "há 3 sem". Se faltar informação, a data fica nula. A validação contra o site real fica fora da fase.
14. As configurações do Scrapy têm `ROBOTSTXT_OBEY=True`, no máximo 2 requisições por domínio, AutoThrottle ligado e novas tentativas limitadas para 429 e 5xx.
15. Se o seed de docentes não for criado, o SIGAA para após uma tentativa, com erro claro.
16. `data-pipeline/requirements.txt` é lido como UTF-8, lista só dependências diretas e tem um único driver `psycopg2`. Uma instalação limpa roda a suíte.
17. `google-genai` está declarado no backend. O comando de enriquecimento lê o modelo de `GEMINI_MODEL` e falha com mensagem clara se faltar.
18. `docs/pipeline/contracts.md` descreve o que o `legacy` emite, e um teste compara a saída com o contrato Pydantic.
19. `ensure_schema` recusa banco que não seja SQLite.
20. `load_departamentos` e `load_materias` não aceitam mais `reviews`. O catálogo não nasce de opinião.
21. Um comando localiza arquivos antigos com possível dado pessoal e mostra só caminho, tamanho e quantidade de registros. Ele não apaga nada.
22. Nenhum teste acessa a rede, e a suíte inteira passa.

**Exclusão de arquivos antigos:** se o item 21 encontrar algo, o usuário decide. Apagar é irreversível e exige autorização explícita.

## 4. Fase 1 — Importador genérico e `legacy` até a revisão

### Fluxo

```text
arquivo em data/entrada -> cadastro da fonte conferido -> prévia
  -> MensagemColetada -> privacidade -> loader -> vínculo exato
  -> opinioes_extraidas em_revisao -> Django Admin
```

Não há LLM nesta fase. Cada mensagem gera uma opinião com `origem` `formulario` ou `importador`.

### Interfaces

```python
# src/extractors/base.py: evolução compatível
class BaseExtractor(ABC):
    @abstractmethod
    def extract(self, limit: int | None = None) -> Any: ...
    def coletar(self, limite: int | None = None) -> Iterator[MensagemColetada]:
        raise NotImplementedError   # sigaa não precisa implementar

# src/extractors/generico/importador.py
class ImportadorGenerico(BaseExtractor):
    def __init__(self, arquivo: Path, fonte_id: UUID, mapeamento: Mapeamento): ...

# src/coleta/fontes.py
def exigir_fonte_autorizada(conn, fonte_id: UUID, chave: ChaveColeta) -> FonteAutorizada
    # FonteNaoAutorizadaError traz os campos que faltam

# src/coleta/vinculo.py
def vincular(mensagem: MensagemLimpa, catalogo: CatalogoVinculo) -> ResultadoVinculo

# src/loaders/coleta_loader.py
def carregar_lote(conn, fonte: FonteAutorizada,
                  mensagens: Sequence[MensagemLimpa]) -> Contagens

# backend/apps/coleta/services.py
def aprovar(opiniao_id, usuario) -> None
def expirar_textos(agora) -> Contagens
def expurgar_mensagem(mensagem_id, motivo) -> Contagens
def expurgar_fonte(fonte_id, motivo) -> Contagens
```

Comando novo, sem mudar os existentes:

```text
python data-pipeline/main.py --source generico --arquivo <nome> --fonte <id> --mapa <mapa.json> --previa
```

### Regras do vínculo na Fase 1

1. Código exato com uma única matéria: `resolvido` para a matéria.
2. Código em mais de um nível: `ambiguo`, com candidatos.
3. Apelido cadastrado com um só alvo: `resolvido`. Com vários: `ambiguo`.
4. Nome normalizado idêntico, com um só resultado: `resolvido`. Homônimo: `ambiguo`.
5. Primeiro nome sozinho nunca resolve automaticamente.
6. Se a mensagem cita matéria e professor, os dois precisam estar resolvidos para o status geral ser `resolvido`.
7. O importador nunca cria matéria, professor ou turma.

### Critérios de aceite

23. As migrações do app `coleta` aplicam e revertem em banco vazio. `makemigrations --check` não encontra diferença.
24. As restrições do schema recusam: fonte ativa sem autorização, opinião aprovada sem vínculo e acusação grave aprovada.
25. Importar o mesmo arquivo duas vezes não cria nenhuma linha nova. A segunda execução informa todas como duplicadas.
26. Dois autores com o mesmo texto e o mesmo horário geram duas mensagens. Duas linhas idênticas do mesmo autor geram duas, e a reimportação mantém duas.
27. Fonte ausente, inativa, sem autorização ou sem retenção é recusada antes de o arquivo ser aberto, com a lista do que falta.
28. Chave diferente da usada na primeira carga é recusada pela impressão digital.
29. Duas execuções simultâneas da mesma fonte: a segunda é recusada.
30. A prévia mostra o mapeamento e as contagens, não mostra texto e não grava nem apaga nada.
31. Uma falha no meio do lote deixa a execução `parcial` ou `falhou` e mantém o arquivo. Repetir completa a carga sem duplicar.
32. O arquivo de entrada é apagado só após execução `concluida` sem erros. Caminho fora de `data/entrada/`, inclusive por `..` ou link simbólico, é recusado.
33. Toda opinião importada nasce `em_revisao`, e `avaliacoes` e `resumos_ia_docente` continuam com a mesma contagem.
34. O semestre `2024/2` do `legacy` é gravado como `2024.2`. Didática e dificuldade ficam em `metadados`, sem virar nota.
35. Aprovar sem vínculo resolvido falha no Admin com mensagem que explica o motivo. Rejeitar e voltar atrás funciona.
36. A fila mostra texto limpo, menções e candidatos. Opiniões com acusação grave só aparecem para quem tem a permissão específica.
37. O histórico do Admin e os logs não contêm texto de mensagem.
38. Expirar o texto anula `texto_limpo`, apaga opiniões não aprovadas e mantém as aprovadas sem texto.
39. Expurgar mensagem ou fonte apaga todos os derivados da Fase 1 e cria supressões. Reimportar o arquivo não traz a mensagem de volta.
40. O teste de paridade falha se o pipeline e os modelos Django divergirem em coluna ou tipo.
41. Nenhum teste acessa a rede, e as suítes do pipeline e do backend passam.

O critério 39 será ampliado quando aspectos, contexto e resumos existirem.

## 5. Dono por arquivo

A tabela de divisão da reunião chegou truncada a esta tarefa. A divisão abaixo segue as ações registradas nas atas: Codex implementa e testa, Claude especifica e revisa. O moderador deve confirmar que ela bate com a decisão completa.

### Fase 0

| Arquivo | Dono |
| :--- | :--- |
| `data-pipeline/ide.py` | codex/implementador |
| `data-pipeline/main.py` | codex/implementador |
| `data-pipeline/src/contratos/__init__.py`, `mensagens.py`, `legacy.py` | codex/implementador |
| `data-pipeline/src/privacidade/*.py` | codex/implementador |
| `data-pipeline/src/extractors/social/run.py`, `scraper.py`, `parser.py` | codex/implementador |
| `data-pipeline/src/extractors/legacy/parser.py` | codex/implementador |
| `data-pipeline/src/extractors/sigaa/run.py`, `scrapy_app/settings.py` | codex/implementador |
| `data-pipeline/src/loaders/postgres_loader.py` | codex/implementador |
| `data-pipeline/src/utils/dados_antigos.py` | codex/implementador |
| `data-pipeline/requirements.txt`, `backend/requirements.txt` | codex/implementador |
| `data-pipeline/.env.example`, `backend/.env.example`, `data-pipeline/.gitignore` | codex/implementador |
| `backend/apps/catalog/management/commands/enrich_materias_ai.py` | codex/implementador |
| `data-pipeline/tests/test_ide_seguranca.py`, `test_social.py`, `test_privacidade.py`, `test_sigaa_run.py`, `test_contrato_legacy.py` | codex/testador |
| `data-pipeline/tests/test_legacy_parser.py`, `test_postgres_loader.py` | codex/testador |
| `docs/pipeline/contracts.md`, `docs/architecture/security.md`, `data-pipeline/README.md` | claude/arquiteto |

### Fase 1

| Arquivo | Dono |
| :--- | :--- |
| `backend/apps/coleta/__init__.py`, `apps.py`, `models.py`, `services.py`, `admin.py`, `migrations/*`, `management/commands/*` | codex/implementador |
| `backend/config/settings.py` (registro do app) | codex/implementador |
| `data-pipeline/src/extractors/base.py`, `generico/*`, `legacy/run.py`, `legacy/adaptador.py` | codex/implementador |
| `data-pipeline/src/coleta/*`, `src/loaders/coleta_loader.py`, `main.py` | codex/implementador |
| `backend/conftest.py`, `backend/apps/coleta/tests/*` | codex/testador |
| `data-pipeline/tests/test_importador.py`, `test_coleta_loader.py`, `test_vinculo.py`, `test_paridade_schema.py`, `tests/fixtures/*` | codex/testador |
| `docs/pipeline/coleta.md`, `docs/architecture/database.md`, `mkdocs.yml` | claude/arquiteto |

### Revisão, sem editar código

| Revisor | O que revisa |
| :--- | :--- |
| claude/seguranca | IDE, privacidade, chaves, expurgo e fixtures. Aprovação obrigatória nas duas fases |
| claude/ui-ux | Mensagens do Admin, da prévia e das recusas |
| claude/arquiteto | Contratos, schema e paridade |

O `CODEOWNERS` do pipeline pede revisão das squads do time em `sigaa/`, `social/`, `legacy/` e `loaders/`. O arquivo está em `data-pipeline/.github/`; se o GitHub não o aplicar nesse caminho, o time deve ser chamado manualmente.

## 6. Parada ao fim de cada fase

Entregar: saída resumida dos testes, lista de arquivos alterados, critérios atendidos e não atendidos, e decisões novas. Nada avança sem aprovação.

## 7. Riscos

| Risco | Prevenção | Sinal de alerta |
| :--- | :--- | :--- |
| Ativar o Facebook ao corrigir a importação | Passo 0.3 antes do 0.4 | Critério 2 falhar |
| `robots.txt` impedir a coleta do SIGAA | Conferir a página antes da próxima coleta real | Spider sem páginas |
| Mascarar professor como estudante | Catálogo carregado e `requer_atencao` | Muitos `[PESSOA]` em coluna de professor |
| Perder ou trocar a chave HMAC | Guardar em cofre do time; impressão digital | Critério 28 |
| Requisitos diretos incompletos | Instalação limpa em ambiente novo | Critério 16 |
| Schema do pipeline e do Django divergirem | Teste de paridade | Critério 40 |
