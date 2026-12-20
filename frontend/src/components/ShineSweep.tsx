import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

export interface ShineSweepProps {
  /** Controla quando o feixe de brilho desliza da esquerda para a direita. */
  hovered: boolean;
  /** 'light' para fundos escuros/coloridos; 'dark' para fundos brancos/claros. */
  variant?: 'light' | 'dark';
}

/** Feixe diagonal animado de brilho para botões e cards interativos no UnBook 2.0. */
export function ShineSweep({ hovered, variant = 'light' }: ShineSweepProps) {
  if (Platform.OS !== 'web') return null;

  const gradient =
    variant === 'dark'
      ? 'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(19,73,235,0.08) 45%, rgba(250,225,0,0.22) 55%, rgba(255,255,255,0) 100%)'
      : 'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0) 100%)';

  return (
    <View
      pointerEvents="none"
      style={[
        styles.beam,
        {
          // @ts-ignore - gradiente CSS aceito no react-native-web
          background: gradient,
        },
        hovered && styles.beamHovered,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  beam: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    opacity: 0,
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateX(-115%)',
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease',
          pointerEvents: 'none',
        } as object)
      : {}),
  },
  beamHovered: {
    opacity: 1,
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateX(115%)',
        } as object)
      : {}),
  },
});
