import { theme } from '../../constants/theme';

export type TurnoGrupo = 'M' | 'T' | 'N' | 'OUTRO';

export interface EstiloTurno {
  codigo: TurnoGrupo;
  label: string;
  /** Fundo suave do header do card. */
  fundo: string;
  /** Cor forte (pílula / ponto indicador). */
  forte: string;
  textoForte: string;
}

export const ESTILOS_TURNO: Record<TurnoGrupo, EstiloTurno> = {
  M: { codigo: 'M', label: 'MANHÃ', fundo: '#FEF3C7', forte: theme.colors.warning, textoForte: theme.colors.dark },
  T: { codigo: 'T', label: 'TARDE', fundo: '#FFEDD5', forte: '#FB923C', textoForte: theme.colors.dark },
  N: { codigo: 'N', label: 'NOITE', fundo: '#DBEAFE', forte: theme.colors.primary, textoForte: theme.colors.white },
  OUTRO: { codigo: 'OUTRO', label: 'A DEFINIR', fundo: theme.colors.beige, forte: theme.colors.gray, textoForte: theme.colors.white },
};

export function detectarTurno(horarioBruto: string): TurnoGrupo {
  const upper = (horarioBruto || '').toUpperCase();
  if (/\d+M\d+/.test(upper)) return 'M';
  if (/\d+T\d+/.test(upper)) return 'T';
  if (/\d+N\d+/.test(upper)) return 'N';
  return 'OUTRO';
}
