# Evidência do workspace, ciclo 31

Gerada pelo implementador da equipe Claude, em um ambiente com Git. Serve para quem não tem o Git no `PATH`.

## Resultado

- `HEAD`: `cacec83b84c0b09b1fdc63c97ff71d01bd4a044a`.
- A lista de `git status --short` é igual à do início desta sessão: nenhuma entrada nova, nenhuma removida.
- Depois da coleta, este ciclo editou `anexo-revisao-seguranca-fase-0.md` e criou este arquivo. Os dois ficam em `data-pipeline/src/extractors/refactor-scraper/entrega/`, pasta ainda não versionada.

## Limites

- A comparação com o início da sessão é por lista de arquivos, não por conteúdo.
- Não há retrato do conteúdo anterior aos ciclos passados. Para os arquivos versionados, a diferença contra `HEAD` está em `git diff`. Para os não versionados, o Git não tem versão anterior.
- `_edit_tmp.py`, `setup.py` e `unbook_venv_testes.egg-info/`, na raiz, são temporários do preparo da venv ou sem uso (os dois `.py` dizem isso no próprio texto). Não foram apagados. Não devem entrar em commit.

## `git status --short`

```text
 M .gitignore
 M backend/.env.example
 M backend/apps/catalog/management/commands/enrich_materias_ai.py
 M backend/config/settings.py
 M backend/requirements.txt
 M data-pipeline/.env.example
 M data-pipeline/.gitignore
 M data-pipeline/README.md
 M data-pipeline/ide.py
 M data-pipeline/main.py
 M data-pipeline/requirements.txt
 M data-pipeline/src/extractors/base.py
 M data-pipeline/src/extractors/legacy/parser.py
 M data-pipeline/src/extractors/legacy/run.py
 M data-pipeline/src/extractors/sigaa/run.py
 M data-pipeline/src/extractors/sigaa/scrapy_app/settings.py
 M data-pipeline/src/extractors/social/parser.py
 M data-pipeline/src/extractors/social/run.py
 M data-pipeline/src/extractors/social/scraper.py
 M data-pipeline/src/loaders/postgres_loader.py
 M data-pipeline/src/utils/paths.py
 M data-pipeline/tests/conftest.py
 M data-pipeline/tests/test_postgres_loader.py
 M docs/architecture/security.md
 M docs/pipeline/contracts.md
?? _edit_tmp.py
?? backend/apps/coleta/
?? backend/conftest.py
?? data-pipeline/src/coleta/
?? data-pipeline/src/contratos/
?? data-pipeline/src/extractors/generico/
?? data-pipeline/src/extractors/legacy/adaptador.py
?? data-pipeline/src/extractors/refactor-scraper/
?? data-pipeline/src/extractors/social/volume.py
?? data-pipeline/src/loaders/coleta_loader.py
?? data-pipeline/src/privacidade/
?? data-pipeline/src/utils/dados_antigos.py
?? data-pipeline/tests/test_avaliacao_privacidade.py
?? data-pipeline/tests/test_coleta.py
?? data-pipeline/tests/test_contrato_legacy.py
?? data-pipeline/tests/test_defeitos_config.py
?? data-pipeline/tests/test_ide_seguranca.py
?? data-pipeline/tests/test_privacidade.py
?? data-pipeline/tests/test_sigaa_run.py
?? data-pipeline/tests/test_social.py
?? data-pipeline/tests/test_social_alertas.py
?? docs/pipeline/prompt-coletor-opinioes.md
?? setup.py
?? unbook_venv_testes.egg-info/
```

## `git diff --stat` (resumo)

25 arquivos versionados alterados, 620 inserções e 228 remoções.

## Testes

| Comando | Resultado |
| :--- | :--- |
| `./.venv-equipes-testes/Scripts/python.exe -m pytest data-pipeline/tests -q -rs -p no:cacheprovider` | 238 passaram, 2 xfailed |
| `./.venv-equipes-testes/Scripts/python.exe -m pytest backend/apps/coleta -q -rs -p no:cacheprovider` | 6 passaram |

Os 2 `xfail` são o vazamento conhecido de nomes raros. Dados reais continuam bloqueados.
