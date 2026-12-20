import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { theme } from '../constants/theme';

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
  const [pulse] = useState(() => new Animated.Value(0.45));
  const useNative = Platform.OS !== 'web';

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.92,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: useNative,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: useNative,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, useNative]);

  return (
    <Animated.View
      style={[
        styles.block,
        { width, height, borderRadius, opacity: pulse },
        style,
      ]}
    />
  );
}

export function SkeletonTelaDetalhes() {
  return (
    <View style={styles.pageWrap}>
      <SkeletonBlock width="100%" height={160} borderRadius={0} />
      <View style={styles.container}>
        <View style={styles.row}>
          <View style={styles.colLeft}>
            <SkeletonBlock width={160} height={22} />
            <SkeletonBlock width="85%" height={38} />
            <SkeletonBlock width="65%" height={54} />
            <SkeletonBlock width="90%" height={76} />
          </View>
          <View style={styles.colRight}>
            <SkeletonBlock width="100%" height={66} />
            <SkeletonBlock width="100%" height={66} />
            <SkeletonBlock width="100%" height={66} />
            <SkeletonBlock width="100%" height={46} />
          </View>
        </View>

        <View style={styles.cardsRow}>
          <SkeletonBlock width="48%" height={220} borderRadius={10} />
          <SkeletonBlock width="48%" height={220} borderRadius={10} />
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
          <SkeletonBlock width="45%" height={20} />
          <SkeletonBlock width="100%" height={34} />
          <SkeletonBlock width="75%" height={16} />
          <SkeletonBlock width="100%" height={38} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: '#E5E7EB',
    borderWidth: 1.5,
    borderColor: 'rgba(31, 31, 31, 0.14)',
  },
  pageWrap: {
    width: '100%',
    backgroundColor: theme.colors.background,
    paddingBottom: 40,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 24,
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
    gap: 12,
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
    borderColor: 'rgba(31, 31, 31, 0.18)',
    borderRadius: 8,
    padding: 16,
    gap: 12,
  },
});
