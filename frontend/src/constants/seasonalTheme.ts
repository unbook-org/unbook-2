import { Platform } from 'react-native';
import { theme } from './theme';

export type SeasonalThemeId = 'ano-novo' | 'natal';

export interface SeasonalThemeConfig {
  id: SeasonalThemeId;
  label: string;
  toggleLabel: string;
  pillText: string;
  pillTextMobile: string;
  bulbColors: readonly string[];
}

const STORAGE_KEY = 'unbook_seasonal_hero_disabled';

const SEASONAL_THEMES: Record<SeasonalThemeId, SeasonalThemeConfig> = {
  'ano-novo': {
    id: 'ano-novo',
    label: 'Ano Novo 2027',
    toggleLabel: '2027',
    pillText: 'FELIZ 2027 • BEM-VINDO AO SEMESTRE 2027.1',
    pillTextMobile: 'FELIZ 2027 • 2027.1',
    bulbColors: [
      theme.colors.warning,
      theme.colors.primary,
      theme.colors.secondary,
      theme.colors.danger,
      theme.colors.cream,
    ],
  },
  natal: {
    id: 'natal',
    label: 'Natal UnBook',
    toggleLabel: 'Natal',
    pillText: 'BOAS FESTAS • BEM-VINDO AO SEMESTRE 2027.1',
    pillTextMobile: 'BOAS FESTAS • 2027.1',
    bulbColors: [
      theme.colors.danger,
      theme.colors.secondary,
      theme.colors.warning,
      theme.colors.white,
      theme.colors.primary,
    ],
  },
};

export function resolveSeasonalTheme(now: Date = new Date()): SeasonalThemeConfig | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search)
      .get('tema')
      ?.trim()
      .toLowerCase();
    if (param === 'off' || param === 'none' || param === 'desligado') {
      return null;
    }
    if (
      param === 'ano-novo' ||
      param === 'reveillon' ||
      param === '2027' ||
      param === 'fim-de-ano'
    ) {
      return SEASONAL_THEMES['ano-novo'];
    }
    if (param === 'natal' || param === 'christmas') {
      return SEASONAL_THEMES.natal;
    }
  }

  const month = now.getMonth() + 1;
  const day = now.getDate();

  if (month === 12 && day >= 15 && day <= 26) {
    return SEASONAL_THEMES.natal;
  }
  if ((month === 12 && day >= 27) || (month === 1 && day <= 5)) {
    return SEASONAL_THEMES['ano-novo'];
  }
  return null;
}

export function readSeasonalDisabled(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeSeasonalDisabled(disabled: boolean): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return;
  }
  try {
    if (disabled) {
      window.localStorage.setItem(STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignora falhas de storage (ex.: aba anônima restrita)
  }
}
