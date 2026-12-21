---
name: unbook-ui-design
description: >-
  Use this skill when designing, building, refactoring, or reviewing any UI,
  screen, component, animation, or visual flow in the UnBook 2.0 frontend
  (Expo / React Native / React Native Web). Enforces the project's cartoon/notebook
  visual identity, design tokens, component hierarchy, and screen transitions.
---

# UnBook 2.0 — UI, Design & Visual Hierarchy

O UnBook 2.0 é um app **Expo + React Native + React Native Web** com identidade visual própria: **caderno universitário / cartoon editorial** (bordas escuras marcantes `#1F1F1F`, papéis rasgados, superfícies quentes em creme/areia e microinterações expressivas).

Sempre consulte [design-tokens.md](./references/design-tokens.md) para valores exatos de cores, tipografia, espaçamentos e raios de borda antes de criar ou alterar estilos.

---

## 1. Hierarquia de Arquivos e Componentes

Respeite a separação estrita dentro de `frontend/src/`:

1. **Design Tokens (`src/constants/`)**:
   - **Nunca** use cores, tamanhos de fonte ou espaçamentos mágicos soltos (`#1349EB`, `16`, etc.) se houver token em `theme` (`colors`, `spacing`, `typography`, `borderRadius`).
2. **Primitivos Compartilhados (`src/components/`)**:
   - Reutilize componentes existentes antes de criar novos: `CartoonButton`, `Navbar`, `Footer`, `FloatingQuickNav`, `NotebookBackground`, `UnbookIcons`, `UnbookLogo`, `AnimatedCounter`, `SeletorDepartamento`, `vida-universitaria/*`.
   - Novos componentes reutilizáveis em ≥2 telas vão em `src/components/` e são exportados em `src/components/index.ts`.
3. **Telas e Subcomponentes (`src/screens/<feature>/`)**:
   - Cada tela mantém sua própria pasta com `<Feature>Screen.tsx`, e quando crescer, separa `estilos.ts` e `icones.tsx` (como em `screens/materia/` e `screens/professor/`).
   - Componentes exclusivos de uma única tela ficam dentro da pasta dessa tela.

---

## 2. Hierarquia Visual, Paleta e Tipografia

- **Fundo e Superfícies**:
  - Fundo base claro (`colors.background` `#F6F6F5`) ou papel pautado (`NotebookBackground`).
  - Cards e blocos de destaque usam superfícies quentes (`surface.default` `#FFFFFF`, `surface.card` `#EFEDE1`, `surface.cardAlt` `#F3EBE4`, `surface.cardWarm` `#FCFAEC`) com contraste forte de borda (`colors.dark` `#1F1F1F` no estilo cartoon, ou `colors.border` `#D9D9D9` para divisórias sutis).
- **Acento e Semântica**:
  - **Ação primária**: `colors.primary` (`#1349EB`).
  - **Identidade UnB / Sucesso**: `colors.secondary` (`#009A5E`).
  - **Destaque / Avaliação**: `colors.warning` (`#F1C321`) — use texto escuro (`colors.dark`) sobre fundo amarelo para garantir contraste.
  - **Erro / Alerta**: `colors.danger` (`#FE4141`).
- **Tipografia**:
  - Use a escala de `typography.fontSizes` (`xs: 12` até `hero: 34`) e `typography.lineHeights` (`tight: 1.2` para títulos, `normal: 1.4` para UI/cards, `relaxed: 1.6` para leitura longa).
  - Estabeleça **3 níveis claros de leitura** por tela: Título (`title`/`hero`, `bold`), Subtítulo/Seção (`lg`/`xl`, `semiBold`), Corpo/Meta (`sm`/`md`, `regular` + `text.secondary`).

---

## 3. Animações, Microinterações e Fluxo de Telas

- **Compatibilidade Web + Native**:
  - O projeto roda em **Web (`react-native-web`) e Mobile (Expo)**.
  - Animações CSS em `CartoonAnimationStyles.tsx` (`cartoonPopIn`, `cartoonFadeUp`, `buttonSlideShine`, `cartoonMarqueeLeft/Right`) são aplicadas condicionalmente com `Platform.OS === 'web'`. Nunca quebre o bundle nativo usando APIs exclusivas de DOM sem checar `Platform.OS === 'web'`.
  - Use `useInView` (`src/hooks/useInView.ts`) para revelar seções no scroll de forma progressiva.
- **Estilo Cartoon de Movimento**:
  - Prefira curvas com leve *overshoot* (ex: escala `0.82 -> 1.05 -> 0.98 -> 1`) e feedback tátil/visual imediato em `Pressable` (hover + press state, como em `CartoonButton`).
  - Evite animações lentas (> 500ms) em controles de ação frequente (botões, filtros, modais).
- **Fluxo entre Telas (`App.tsx`)**:
  - Toda nova tela ou rota deve ser registrada em `TipoTela` e `lerRotaAtual()` em `frontend/App.tsx`, mantendo suporte às transições existentes (`CubeTransition`, `TransitionCube`, `TransitionPaper`) e navegação consistente via `Navbar` / `FloatingQuickNav`.
  - Toda tela assíncrona deve tratar explicitamente os 4 estados: **loading**, **erro** (com ação de tentar novamente), **vazio** (empty state amigável) e **sucesso**.

---

## 4. Checklist de Verificação (Antes de Concluir)

1. Todos os textos legíveis têm contraste adequado e respeitam `theme.colors`?
2. O layout funciona tanto em **desktop/web** quanto em **telas estreitas (mobile)** sem overflow horizontal?
3. Há estados de loading, erro e vazio tratados?
4. Rode o lint do frontend para garantir zero erros de TypeScript/ESLint:
   ```bash
   cd frontend && npm run lint
   ```
