/**
 * Níveis de ensino do SIGAA. O código de uma matéria só é único dentro do nível
 * (ex.: CIC0004 existe em Graduação e em Lato Sensu - Especialização), então a matéria
 * é identificada por código + nível.
 */

export const NIVEIS_ENSINO = [
  'graduacao',
  'formacao-complementar',
  'lato-sensu-especializacao',
  'lato-sensu-residencia',
  'stricto-sensu',
] as const;

export type NivelEnsino = (typeof NIVEIS_ENSINO)[number];

// Graduação é o nível padrão quando a origem não informa o nível (ex.: busca).
export const NIVEL_PADRAO: NivelEnsino = 'graduacao';

export interface EstiloNivelEnsino {
  slug: string;
  rotulo: string;
  bg: string;
  corTexto: string;
  borda: string;
  corSolida: string;
}

const ESTILOS_POR_NIVEL: Record<string, EstiloNivelEnsino> = {
  graduacao: {
    slug: 'graduacao',
    rotulo: 'GRADUAÇÃO',
    bg: '#D1FAE5',
    corTexto: '#065F46',
    borda: '#009A5E',
    corSolida: '#009A5E',
  },
  'stricto-sensu': {
    slug: 'stricto-sensu',
    rotulo: 'STRICTO SENSU',
    bg: '#EDE9FE',
    corTexto: '#5B21B6',
    borda: '#7C3AED',
    corSolida: '#7C3AED',
  },
  'lato-sensu-especializacao': {
    slug: 'lato-sensu-especializacao',
    rotulo: 'ESPECIALIZAÇÃO',
    bg: '#DBEAFE',
    corTexto: '#1E40AF',
    borda: '#1349EB',
    corSolida: '#1349EB',
  },
  'lato-sensu-residencia': {
    slug: 'lato-sensu-residencia',
    rotulo: 'RESIDÊNCIA',
    bg: '#FCE7F3',
    corTexto: '#9D174D',
    borda: '#DB2777',
    corSolida: '#DB2777',
  },
  'formacao-complementar': {
    slug: 'formacao-complementar',
    rotulo: 'COMPLEMENTAR',
    bg: '#FFEDD5',
    corTexto: '#9A3412',
    borda: '#EA580C',
    corSolida: '#EA580C',
  },
  monitoria: {
    slug: 'monitoria',
    rotulo: 'MONITORIA',
    bg: '#FEF08A',
    corTexto: '#854D0E',
    borda: '#CA8A04',
    corSolida: '#EAB308',
  },
};

/** Converte o nível vindo da API (ex.: "LATO SENSU - ESPECIALIZAÇÃO") para o valor enviado no `?nivel=`. */
export function nivelDaApi(nivel: string | null | undefined): NivelEnsino | null {
  if (!nivel) {
    return null;
  }
  const normalizado = nivel
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return NIVEIS_ENSINO.find((opcao) => opcao === normalizado) ?? null;
}

/** Retorna rótulo curto e paleta visual de destaque para o nível de ensino (ou monitoria). */
export function estiloNivelEnsino(
  nivelBruto?: string | null,
  nomeMateria?: string | null,
): EstiloNivelEnsino {
  if (/monitoria/i.test(nivelBruto ?? '') || /\bmonitoria\b/i.test(nomeMateria ?? '')) {
    return ESTILOS_POR_NIVEL.monitoria;
  }
  const slug = nivelDaApi(nivelBruto);
  if (slug && ESTILOS_POR_NIVEL[slug]) {
    return ESTILOS_POR_NIVEL[slug];
  }
  return ESTILOS_POR_NIVEL.graduacao;
}
