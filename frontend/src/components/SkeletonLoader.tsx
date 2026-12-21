import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { curva, duracao } from '../constants/motion';
import { theme } from '../constants/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';

export function SkeletonBlock({
  width = '100%',
  height = 18,
  borderRadius = 6,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: object;
}) {
  const reducedMotion = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(reducedMotion ? 0.72 : 0.52));
  const useNative = Platform.OS !== 'web';

  useEffect(() => {
    // Na web usamos shimmer CSS por gradiente; no nativo mantemos pulse suave
    if (reducedMotion || Platform.OS === 'web') {
      pulse.setValue(0.75);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.94,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: useNative,
        }),
        Animated.timing(pulse, {
          toValue: 0.52,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: useNative,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion, useNative]);

  const shimmerWebStyle =
    Platform.OS === 'web' && !reducedMotion
      ? ({
          backgroundImage:
            'linear-gradient(90deg, #E5E7EB 25%, #F3F4F6 50%, #E5E7EB 75%)',
          backgroundSize: '200% 100%',
          animationName: 'skeletonShimmer',
          animationDuration: '1.5s',
          animationTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
          animationIterationCount: 'infinite',
        } as object)
      : null;

  return (
    <Animated.View
      style={[
        styles.block,
        { width, height, borderRadius },
        Platform.OS !== 'web' ? { opacity: pulse } : null,
        shimmerWebStyle,
        style,
      ]}
    />
  );
}

/**
 * Faz cross-fade suave de um skeleton para o conteúdo carregado,
 * evitando saltos de layout (CLS) e respeitando `prefers-reduced-motion`.
 */
export function SkeletonCrossFade({
  carregando,
  skeleton,
  children,
}: {
  carregando: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const [fadeAnim] = useState(() => new Animated.Value(carregando || reducedMotion ? 0 : 1));

  useEffect(() => {
    if (carregando) {
      fadeAnim.setValue(0);
      return;
    }
    if (reducedMotion) {
      fadeAnim.setValue(1);
      return;
    }
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: duracao.crossFade,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [carregando, fadeAnim, reducedMotion]);

  if (carregando) {
    return <View style={styles.fullWidth}>{skeleton}</View>;
  }

  return (
    <Animated.View style={[styles.fullWidth, { opacity: fadeAnim }]}>
      {children}
    </Animated.View>
  );
}

export function SkeletonTelaDetalhes() {
  return (
    <View style={styles.pageWrap}>
      <SkeletonBlock width="100%" height={180} borderRadius={0} />
      <View style={styles.container}>
        <View style={styles.row}>
          <View style={styles.colLeft}>
            <SkeletonBlock width={140} height={24} borderRadius={3} />
            <SkeletonBlock width="80%" height={40} borderRadius={4} />
            <SkeletonBlock width="55%" height={20} borderRadius={4} />
            <SkeletonBlock width="95%" height={44} borderRadius={4} />
          </View>
          <View style={styles.colRight}>
            <SkeletonBlock width="100%" height={60} borderRadius={4} />
            <SkeletonBlock width="100%" height={60} borderRadius={4} />
            <SkeletonBlock width="100%" height={60} borderRadius={4} />
          </View>
        </View>

        <View style={styles.cardsRow}>
          <SkeletonBlock width="48%" height={200} borderRadius={6} />
          <SkeletonBlock width="48%" height={200} borderRadius={6} />
        </View>
      </View>
    </View>
  );
}

export function SkeletonCardsLinha({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.cardsRow}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.cardSkeleton}>
          <SkeletonBlock width="45%" height={20} borderRadius={3} />
          <SkeletonBlock width="100%" height={34} borderRadius={4} />
          <SkeletonBlock width="75%" height={16} borderRadius={4} />
          <SkeletonBlock width="100%" height={38} borderRadius={4} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  block: {
    backgroundColor: '#E5E7EB',
    borderWidth: 1.5,
    borderColor: 'rgba(31, 31, 31, 0.12)',
  },
  pageWrap: {
    width: '100%',
    backgroundColor: theme.colors.background,
    paddingBottom: 40,
  },
  container: {
    width: '100%',
    maxWidth: 1500,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingTop: 28,
    gap: 28,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 28,
  },
  colLeft: {
    flex: 1.3,
    minWidth: 280,
    gap: 14,
  },
  colRight: {
    flex: 0.7,
    minWidth: 260,
    gap: 10,
  },
  cardsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'space-between',
  },
  cardSkeleton: {
    flex: 1,
    minWidth: 240,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: 'rgba(31, 31, 31, 0.14)',
    borderRadius: 6,
    padding: 16,
    gap: 12,
  },
});
