import { Easing } from 'react-native';

/**
 * Sistema de motion do UnBook 2.0.
 *
 * Regras:
 * - Animar apenas `transform` e `opacity` (GPU) para manter 60fps.
 * - Curvas naturais (nada linear) e durações curtas em controles frequentes.
 * - Tudo respeita `prefers-reduced-motion` (ver `useReducedMotion` e CSS global).
 */

/** Durações em milissegundos. */
export const duracao = {
  /** Feedback instantâneo de press/hover. */
  micro: 150,
  /** Transições de estado de botões, chips e links. */
  rapida: 200,
  /** Entrada de elementos no viewport. */
  base: 480,
  /** Modais, drawers e overlays. */
  overlay: 320,
  /** Cross-fade skeleton -> conteúdo. */
  crossFade: 280,
} as const;

/** Atraso entre itens em listas/grades reveladas em cascata. */
export const STAGGER_MS = 60;
/** Limite de itens que recebem atraso incremental (evita esperas longas). */
export const STAGGER_MAX_ITENS = 10;
/** Deslocamento vertical padrão das entradas no viewport. */
export const REVEAL_OFFSET_Y = 16;

/** Curvas como strings CSS (react-native-web). */
export const curvaCss = {
  /** Out-expo suave: entradas e reveals. */
  saida: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** Padrão para mudanças de estado. */
  padrao: 'cubic-bezier(0.2, 0, 0, 1)',
  /** Spring leve com overshoot discreto (modais, pops). */
  mola: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const;

/** Mesmas curvas para a Animated API. */
export const curva = {
  saida: Easing.bezier(0.16, 1, 0.3, 1),
  padrao: Easing.bezier(0.2, 0, 0, 1),
  mola: Easing.bezier(0.34, 1.56, 0.64, 1),
} as const;

/** Atraso de stagger limitado para um índice. */
export function atrasoStagger(indice: number, passoMs: number = STAGGER_MS): number {
  return Math.min(indice, STAGGER_MAX_ITENS) * passoMs;
}

/** Monta uma string de `transition` CSS apenas para propriedades GPU-friendly. */
export function transicaoCss(
  propriedades: ('transform' | 'opacity' | 'box-shadow' | 'background-color' | 'border-color')[] = [
    'transform',
    'opacity',
  ],
  ms: number = duracao.rapida,
  curvaNome: keyof typeof curvaCss = 'padrao',
): string {
  return propriedades.map((p) => `${p} ${ms}ms ${curvaCss[curvaNome]}`).join(', ');
}
