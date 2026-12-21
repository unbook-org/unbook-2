import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { theme } from '../constants/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface CurtainsStaggerWipeProps {
  /** Cor principal das cortinas (padrão: azul primário do UnBook). */
  cor?: string;
  /** Quantidade de faixas verticais da cortina. */
  colunas?: number;
  /** Duração (ms) da subida de cada faixa. */
  duracaoMs?: number;
  /** Atraso (ms) entre o início de cada faixa. */
  staggerMs?: number;
  /** Chamado quando todas as faixas terminam de abrir. */
  onFinish?: () => void;
}

/**
 * Efeito de cortina (Curtains: Stagger wipe) ao carregar a página:
 * faixas verticais cobrem a tela e sobem em cascata revelando o conteúdo.
 */
export function CurtainsStaggerWipe({
  cor = theme.colors.primary,
  colunas,
  duracaoMs = 520,
  staggerMs = 65,
  onFinish,
}: CurtainsStaggerWipeProps) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const totalColunas = colunas ?? (width < 640 ? 6 : 8);
  const [concluido, setConcluido] = useState(reducedMotion);

  const [valores] = useState<Animated.Value[]>(() =>
    Array.from({ length: 12 }, () => new Animated.Value(0)),
  );
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (reducedMotion) {
      onFinishRef.current?.();
      return;
    }

    const ativas = valores.slice(0, totalColunas);
    const animacoes = ativas.map((valor) =>
      Animated.timing(valor, {
        toValue: 1,
        duration: duracaoMs,
        easing: Easing.bezier(0.76, 0, 0.24, 1),
        useNativeDriver: Platform.OS !== 'web',
      }),
    );

    const composicao = Animated.stagger(staggerMs, animacoes);
    composicao.start(({ finished }) => {
      if (finished) {
        setConcluido(true);
        onFinishRef.current?.();
      }
    });

    return () => {
      composicao.stop();
    };
  }, [valores, totalColunas, duracaoMs, staggerMs, reducedMotion]);

  if (concluido || reducedMotion) {
    return null;
  }

  const alturaDeslocamento = -(Math.max(height, 900) + 40);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.overlay,
        Platform.OS === 'web'
          ? ({ position: 'fixed', top: 0, right: 0, bottom: 0, left: 0 } as object)
          : null,
      ]}
    >
      {valores.slice(0, totalColunas).map((valor, idx) => {
        const translateY = valor.interpolate({
          inputRange: [0, 1],
          outputRange: [0, alturaDeslocamento],
        });

        return (
          <Animated.View
            key={idx}
            style={[
              styles.faixa,
              {
                backgroundColor: cor,
                transform: [{ translateY }],
              },
              idx < totalColunas - 1 && styles.divisoriaLateral,
            ]}
          >
            <View style={styles.bordaInferior} />
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  faixa: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  divisoriaLateral: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.14)',
  },
  bordaInferior: {
    width: '100%',
    height: 4,
    backgroundColor: theme.colors.dark,
  },
});
