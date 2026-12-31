import { colors } from './colors';

export type ButtonVariant = 'primary' | 'secondary' | 'warning' | 'danger' | 'dark' | 'white';
export type ButtonAppearance = 'solid' | 'outline' | 'soft' | 'ghost';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonSizeToken {
  height: number;
  paddingHorizontal: number;
  fontSize: number;
  iconSize: number;
  gap: number;
}

export interface ButtonToneToken {
  bg: string;
  bgHover: string;
  textOnSolid: string;
  outlineText: string;
  outlineBorder: string;
  softBg: string;
  softBgHover: string;
  softText: string;
  ghostHoverBg: string;
  ghostText: string;
  shineMode: 'light' | 'dark' | 'warning';
}

export const BUTTON_GEOMETRY = {
  borderWidth: 2,
  borderRadius: 3,
  shadowColor: colors.dark,
  shadowRest: { x: 3, y: 3 },
  shadowHover: { x: 5, y: 5 },
  shadowPressed: { x: 1, y: 1 },
  softShadowRest: { x: 2, y: 2 },
  softShadowHover: { x: 4, y: 4 },
  pressTranslate: { x: 3, y: 3 },
  pressTranslateNative: { x: 2, y: 2 },
  hoverLiftY: -2,
} as const;

export const BUTTON_SIZES: Record<ButtonSize, ButtonSizeToken> = {
  xs: { height: 32, paddingHorizontal: 12, fontSize: 11.5, iconSize: 14, gap: 6 },
  sm: { height: 38, paddingHorizontal: 16, fontSize: 12.5, iconSize: 15, gap: 7 },
  md: { height: 44, paddingHorizontal: 22, fontSize: 13.5, iconSize: 16, gap: 8 },
  lg: { height: 52, paddingHorizontal: 32, fontSize: 15, iconSize: 18, gap: 9 },
};

export const BUTTON_TONES: Record<ButtonVariant, ButtonToneToken> = {
  primary: {
    bg: colors.primary,
    bgHover: '#1D54F5',
    textOnSolid: colors.white,
    outlineText: colors.primary,
    outlineBorder: colors.primary,
    softBg: '#DBEAFE',
    softBgHover: '#BFDBFE',
    softText: '#1E3A8A',
    ghostHoverBg: '#EFF6FF',
    ghostText: colors.primary,
    shineMode: 'light',
  },
  secondary: {
    bg: colors.secondary,
    bgHover: '#00AD6A',
    textOnSolid: colors.white,
    outlineText: colors.secondary,
    outlineBorder: colors.secondary,
    softBg: '#D1FAE5',
    softBgHover: '#A7F3D0',
    softText: '#065F46',
    ghostHoverBg: '#ECFDF5',
    ghostText: colors.secondary,
    shineMode: 'light',
  },
  warning: {
    bg: colors.warning,
    bgHover: '#F5CD3D',
    textOnSolid: colors.dark,
    outlineText: '#92400E',
    outlineBorder: '#B45309',
    softBg: '#FEF3C7',
    softBgHover: '#FDE68A',
    softText: '#92400E',
    ghostHoverBg: '#FFFBEB',
    ghostText: '#92400E',
    shineMode: 'warning',
  },
  danger: {
    bg: colors.danger,
    bgHover: '#FF5757',
    textOnSolid: colors.white,
    outlineText: '#DC2626',
    outlineBorder: '#DC2626',
    softBg: '#FEE2E2',
    softBgHover: '#FECACA',
    softText: '#991B1B',
    ghostHoverBg: '#FEF2F2',
    ghostText: '#DC2626',
    shineMode: 'light',
  },
  dark: {
    bg: colors.dark,
    bgHover: '#303030',
    textOnSolid: colors.white,
    outlineText: colors.dark,
    outlineBorder: colors.dark,
    softBg: '#E5E7EB',
    softBgHover: '#D1D5DB',
    softText: colors.dark,
    ghostHoverBg: '#F3F4F6',
    ghostText: colors.dark,
    shineMode: 'light',
  },
  white: {
    bg: colors.white,
    bgHover: '#FAF9F5',
    textOnSolid: colors.dark,
    outlineText: colors.dark,
    outlineBorder: colors.dark,
    softBg: '#FAF9F5',
    softBgHover: '#F3F4F6',
    softText: colors.dark,
    ghostHoverBg: '#F3F4F6',
    ghostText: colors.dark,
    shineMode: 'dark',
  },
};

export const buttons = {
  geometry: BUTTON_GEOMETRY,
  sizes: BUTTON_SIZES,
  tones: BUTTON_TONES,
} as const;
