# Evidência do workspace, ciclo 37

Registro escrito no ciclo 44, em 2026-12-24. A evidência é **parcial**: a preservação integral do workspace está **NÃO VERIFICADA**.

## Medição do ciclo 37

Fonte: `workspace-ciclo-37-resultado.json`.

| Campo | Valor |
| :--- | :--- |
| Comando (argumentos do pytest) | `data-pipeline/tests -q -rs -p no:cacheprovider` |
| Início e fim (UTC) | 19:00:04 a 19:00:15 |
| Arquivos antes e depois | 465 e 465 |
| Criados, removidos, alterados | 0, 0, 0 |
| `preservado` | `true`, somente no escopo parcial |
| `integral` | `false` |

A medição compara o início e o fim de uma execução da suíte. Não compara ciclos diferentes.

## Repetição no ciclo 44

```text
./.venv-equipes-testes/Scripts/python.exe -m pytest data-pipeline/tests/test_workspace.py data-pipeline/tests/test_regras_exclusao.py data-pipeline/tests/test_privacidade.py::test_gitignore_com_git_check_ignore -q -rs -p no:cacheprovider
```

Resultado: 66 passaram, nenhum ignorado. `workspace-ciclo-38-resultado.json` foi regravado com 470 arquivos antes e depois, zero diferenças e `integral: false`. Os nomes `ciclo-38` são fixos em `data-pipeline/tests/workspace.py`, e cada execução da suíte os sobrescreve.

## O que ficou fora da medição parcial

Lista copiada do campo `exclusoes` dos resultados. Mudanças nestes itens não são detectadas.

- Diretórios: `.aws`, `.cache`, `.codex`, `.expo`, `.git`, `.metro-cache`, `.pytest_cache`, `.tmp`, `.venv`, `.venv-equipes-testes`, `ENV`, `__pycache__`, `dist`, `env`, `htmlcov`, `node_modules`, `venv`, `web-build`.
- Caminhos: `backend/media`, `backend/staticfiles`, `data-pipeline/data`.
- Sufixos: `.db`, `.key`, `.log`, `.pem`, `.pyc`, `.pyo`, `.sqlite3`.
- Outros: `.pytest-tmp*`, `*.egg-info`, `fb_cookies.json`, `.env*` (exceto `.env.example`).
- As três saídas JSON da própria medição.

## Regras de exclusão do Git verificadas

`test_gitignore_com_git_check_ignore` (`data-pipeline/tests/test_privacidade.py`) passou. Ele confere os caminhos abaixo com o verificador de `data-pipeline/tests/regras_exclusao.py`, que não depende do Git. Quando o executável `git` é encontrado, o teste também compara com `git check-ignore`; a saída do teste não informa se essa segunda comparação rodou.

| Esperado | Caminhos (relativos a `data-pipeline/`) |
| :--- | :--- |
| Ignorado | `data/raw/social/facebook_dump_dom.json`, `data/raw/legacy/avaliacoes.csv`, `data/raw/whatsapp/exportacao/conversa.txt`, `data/processed/legacy_reviews.json`, `data/processed/social_parsed.json`, `data/processed/sub/relatos.json`, `data/entrada/relatos.json`, `data/entrada/.gitkeep`, `data/entrada/sub/conversa.txt`, `fb_cookies.json`, `.env` |
| Versionável | `data/raw/.gitkeep`, `data/raw/social/.gitkeep`, `data/raw/whatsapp/exportacao/.gitkeep`, `data/processed/.gitkeep`, `.env.example`, `tests/fixture.csv`, `tests/sub/fixture.csv`, `tests/test_privacidade.py` |

## Tentativas de verificação integral

Comando do ciclo 44:

```text
./.venv-equipes-testes/Scripts/python.exe -m pytest data-pipeline/tests/test_workspace.py --workspace-integral -q --tb=short -p no:cacheprovider
```

Falhou na preparação de todos os testes, antes de comparar qualquer arquivo:

```text
PermissionError: [WinError 5] Acesso negado: 'C:\\Portfolio\\unbook-2\\data-pipeline\\tests\\.pytest-tmp'
```

Em uma tentativa anterior, o implementador da equipe Codex registrou o mesmo erro em outra pasta:

```text
PermissionError: [WinError 5] Acesso negado: 'C:\\Portfolio\\unbook-2\\.venv-equipes-testes\\pytest-tmp'
```

A auditoria integral não omite pastas sem acesso, por desenho. Ela só termina em um ambiente com leitura dessas pastas. Nenhuma permissão foi alterada e nenhuma pasta foi apagada.
