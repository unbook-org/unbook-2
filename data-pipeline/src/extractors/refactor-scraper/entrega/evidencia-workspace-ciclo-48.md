# Evidência do workspace, ciclo 48

Registro de 2026-12-24, feito em um ambiente com Git. A preservação **integral** do workspace continua **NÃO VERIFICADA**.

## O que o Git confirma

- `git rev-parse HEAD`: `cacec83b84c0b09b1fdc63c97ff71d01bd4a044a`, igual ao registrado no ciclo 31.
- `git diff HEAD --name-only --diff-filter=D`: nenhum arquivo versionado foi apagado.
- `git diff HEAD --stat`: 25 arquivos versionados alterados, 703 inserções e 228 remoções. O `git status` não mostra mudança em `frontend/`.
- Comparação de `git status --porcelain` com a lista do ciclo 31 (`evidencia-workspace-ciclo-31.md`): nenhuma entrada saiu. As entradas novas em `data-pipeline/tests/` são `regras_exclusao.py`, `test_regras_exclusao.py`, `test_workspace.py` e `workspace.py`.

## Limites

- A comparação com o ciclo 31 é por lista de arquivos, não por conteúdo.
- O Git não detecta mudança em arquivo ignorado (`.env`, dados locais, dependências) nem tem versão anterior dos arquivos não versionados.

## Auditoria integral

```text
./.venv-equipes-testes/Scripts/python.exe -m pytest data-pipeline/tests/test_workspace.py --workspace-integral -q --tb=short -p no:cacheprovider
```

Falhou na preparação, antes de comparar qualquer arquivo:

```text
PermissionError: [WinError 5] Acesso negado: 'C:\\Portfolio\\unbook-2\\data-pipeline\\tests\\.pytest-tmp'
```

Mesmo quando roda até o fim, a auditoria compara apenas o início e o fim de uma execução da suíte. Ela não prova a preservação entre ciclos anteriores.

Nenhuma permissão foi alterada e nenhuma pasta foi apagada.
