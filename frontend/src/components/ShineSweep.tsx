import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface ShineSweepProps {
  /** Controla quando as duas linhas diagonais cruzam o botão da esquerda para a direita. */
  hovered: boolean;
  /** 'light' para fundos escuros/coloridos; 'dark' para fundos claros; 'warning' para amarelo. */
  variant?: 'light' | 'dark' | 'warning';
}

const STRIPE_COLORS = {
  light: {
    main: 'rgba(255, 255, 255, 0.36)',
    thin: 'rgba(255, 255, 255, 0.26)',
  },
  warning: {
    main: 'rgba(255, 255, 255, 0.50)',
    thin: 'rgba(255, 255, 255, 0.35)',
  },
  dark: {
    main: 'rgba(31, 31, 31, 0.09)',
    thin: 'rgba(31, 31, 31, 0.06)',
  },
} as const;

/** Duas faixas diagonais nítidas estilo HQ/cartoon que cruzam o botão no hover. */
export function ShineSweep({ hovered, variant = 'light' }: ShineSweepProps) {
  const reducedMotion = useReducedMotion();

  if (Platform.OS !== 'web' || reducedMotion) return null;

  const colors = STRIPE_COLORS[variant];

  return (
    <View
      pointerEvents="none"
      style={[
        styles.sweepTrack,
        hovered ? styles.sweepTrackActive : styles.sweepTrackIdle,
      ]}
    >
      <View style={styles.stripesGroup}>
        <View style={[styles.stripeMain, { backgroundColor: colors.main }]} />
        <View style={[styles.stripeThin, { backgroundColor: colors.thin }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sweepTrack: {
    position: 'absolute',
    top: '-40%',
    bottom: '-40%',
    left: 0,
    width: '100%',
    zIndex: 1,
    ...(Platform.OS === 'web'
      ? ({
          pointerEvents: 'none',
          willChange: 'transform, opacity',
        } as object)
      : {}),
  },
  sweepTrackIdle: {
    opacity: 0,
  },
  sweepTrackActive: {
    ...(Platform.OS === 'web'
      ? ({
          animationName: 'comicShineSweep',
          animationDuration: '340ms',
          animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          animationFillMode: 'forwards',
        } as object)
      : {}),
  },
  stripesGroup: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: -44,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 5,
    ...(Platform.OS === 'web'
      ? ({
          transform: 'skewX(-22deg)',
        } as object)
      : {}),
  },
  stripeMain: {
    width: 18,
    height: '100%',
  },
  stripeThin: {
    width: 6,
    height: '100%',
  },
});
