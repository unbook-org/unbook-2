# AGENTS.md — Guia de Engenharia e Design do UnBook 2.0

Este arquivo define as regras e convenções para qualquer agente de IA ou desenvolvedor trabalhando no repositório `unbook-2`.

## Estrutura do Projeto

- `frontend/` — App **Expo + React Native + React Native Web** (TypeScript).
- `backend/` — API **Django** e painel admin.
- `docs/` — Documentação **MkDocs**.
- `.agents/skills/` — Skills modulares carregadas sob demanda pelos agentes.

## Skills Disponíveis (`.agents/skills/`)

Ative a skill apropriada conforme a tarefa:

- **`unbook-ui-design`**: Obrigatória ao criar, editar ou revisar telas, componentes, animações, cores, tipografia, hierarquia visual ou fluxo de navegação no `frontend/`.
- **`frontend-design`**: Complemento de direção estética para interfaces com alto acabamento visual.
- **`systematic-debugging`**: Use antes de propor correções para bugs ou comportamentos inesperados (investigue a causa raiz primeiro).
- **`brainstorming` / `writing-plans`**: Use antes de implementar features novas ou refatorações amplas.
- **`verification-before-completion`**: Use antes de declarar qualquer tarefa concluída — sempre execute verificações reais.

## Regras de Código e Interface (`frontend/`)

1. **Design System Centralizado**:
   - Sempre importe tokens de `frontend/src/constants/theme.ts` (`colors`, `spacing`, `typography`, `borderRadius`). Evite cores ou medidas hardcoded.
2. **Hierarquia de Componentes**:
   - Reutilize primitivos de `frontend/src/components/` (`CartoonButton`, `Navbar`, `Footer`, `FloatingQuickNav`, `NotebookBackground`, `UnbookIcons`, etc.) antes de criar novos.
   - Componentes compartilhados por 2+ telas vão em `src/components/` (exportados em `src/components/index.ts`).
   - Telas ficam em `src/screens/<feature>/` com seus subcomponentes, `estilos.ts` e `icones.tsx` locais.
3. **Compatibilidade Web + Mobile**:
   - O projeto roda em Web (`react-native-web`) e Mobile (Expo). Qualquer CSS/DOM específico (como keyframes em `CartoonAnimationStyles.tsx`) deve ser protegido por `Platform.OS === 'web'`.
4. **Fluxo de Telas e Estados**:
   - Novas rotas devem ser registradas em `TipoTela` e `lerRotaAtual()` em `frontend/App.tsx`.
   - Toda tela/componente com dados assíncronos deve tratar **loading**, **erro**, **vazio** e **sucesso**.
5. **Verificação Obrigatória**:
   - Após alterações no `frontend/`, rode:
     ```bash
     cd frontend && npm run lint
     ```
