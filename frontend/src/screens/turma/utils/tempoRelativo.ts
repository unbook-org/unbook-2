import { theme } from '../../../constants/theme';

const PALETA_AVATAR: { bg: string; fg: string }[] = [
  { bg: theme.colors.warning, fg: theme.colors.dark },
  { bg: theme.colors.secondary, fg: theme.colors.white },
  { bg: theme.colors.primary, fg: theme.colors.white },
  { bg: '#FDBA74', fg: theme.colors.dark },
  { bg: '#A5F3FC', fg: theme.colors.dark },
  { bg: '#DDD6FE', fg: theme.colors.dark },
  { bg: '#FECDD3', fg: theme.colors.dark },
];

export function obterIniciaisAutor(autor: string): string {
  const limpo = autor.replace(/#[a-zA-Z0-9]+/g, '').trim();
  const partes = limpo.split(/\s+/).filter(Boolean);
  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  }
  if (partes.length === 1 && partes[0].length >= 2) {
    return partes[0].slice(0, 2).toUpperCase();
  }
  if (partes.length === 1 && partes[0].length === 1) {
    return partes[0].toUpperCase();
  }
  return 'UN';
}

export function corAvatarPorAutor(autor: string): { bg: string; fg: string } {
  let hash = 0;
  for (let i = 0; i < autor.length; i += 1) {
    hash = (hash * 31 + autor.charCodeAt(i)) >>> 0;
  }
  return PALETA_AVATAR[hash % PALETA_AVATAR.length];
}

export function formatarTempoRelativo(timestampMs: number, agoraMs = Date.now()): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) {
    return 'recentemente';
  }
  const diffSeg = Math.max(0, Math.floor((agoraMs - timestampMs) / 1000));
  if (diffSeg < 45) return 'agora';

  const diffMin = Math.floor(diffSeg / 60);
  if (diffMin < 60) {
    return diffMin === 1 ? 'há 1 min' : `há ${diffMin} min`;
  }

  const diffHoras = Math.floor(diffMin / 60);
  if (diffHoras < 24) {
    return diffHoras === 1 ? 'há 1 h' : `há ${diffHoras} h`;
  }

  const diffDias = Math.floor(diffHoras / 24);
  if (diffDias < 7) {
    return diffDias === 1 ? 'há 1 dia' : `há ${diffDias} dias`;
  }

  const diffSemanas = Math.floor(diffDias / 7);
  if (diffDias < 30) {
    return diffSemanas === 1 ? 'há 1 semana' : `há ${diffSemanas} semanas`;
  }

  const diffMeses = Math.floor(diffDias / 30);
  if (diffMeses < 12) {
    return diffMeses === 1 ? 'há 1 mês' : `há ${diffMeses} meses`;
  }

  const diffAnos = Math.floor(diffDias / 365);
  return diffAnos === 1 ? 'há 1 ano' : `há ${diffAnos} anos`;
}

export function formatarDataCompleta(timestampMs: number): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) return '';
  try {
    const data = new Date(timestampMs);
    return data.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
