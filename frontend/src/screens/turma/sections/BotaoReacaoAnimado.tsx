import React, { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ThumbsDown, ThumbsUp } from 'lucide-react-native';
import { curva, duracao, transicaoCss } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { sombra } from '../../materia/estilos';

interface ParticulaConfig {
  dx: number;
  dy: number;
  tamanho: number;
  cor: string;
  formato: 'bolinha' | 'losango';
}

const PARTICULAS_LIKE: ParticulaConfig[] = [
  { dx: -18, dy: -16, tamanho: 6, cor: theme.colors.secondary, formato: 'bolinha' },
  { dx: 0, dy: -23, tamanho: 7, cor: theme.colors.warning, formato: 'losango' },
  { dx: 18, dy: -15, tamanho: 6, cor: theme.colors.primary, formato: 'bolinha' },
  { dx: 22, dy: 4, tamanho: 5, cor: '#34D399', formato: 'losango' },
  { dx: -21, dy: 3, tamanho: 5, cor: theme.colors.warning, formato: 'bolinha' },
];

const PARTICULAS_DISLIKE: ParticulaConfig[] = [
  { dx: -17, dy: 14, tamanho: 6, cor: theme.colors.danger, formato: 'losango' },
  { dx: 0, dy: 20, tamanho: 6, cor: '#F97316', formato: 'bolinha' },
  { dx: 17, dy: 14, tamanho: 6, cor: theme.colors.danger, formato: 'losango' },
  { dx: -14, dy: -12, tamanho: 5, cor: theme.colors.dark, formato: 'bolinha' },
  { dx: 14, dy: -12, tamanho: 5, cor: '#FCA5A5', formato: 'bolinha' },
];

interface BotaoReacaoAnimadoProps {
  tipo: 'like' | 'dislike';
  ativo: boolean;
  contagem: number;
  mostrarContagemZerada?: boolean;
  compacto?: boolean;
  accessibilityLabel: string;
  onPress: () => void | Promise<void>;
}

export function BotaoReacaoAnimado({
  tipo,
  ativo,
  contagem,
  mostrarContagemZerada = true,
  compacto = false,
  accessibilityLabel,
  onPress,
}: BotaoReacaoAnimadoProps) {
  const reducedMotion = useReducedMotion();
  const useNative = Platform.OS !== 'web';
  const [hovered, setHovered] = useState(false);

  const [iconScale] = useState(() => new Animated.Value(1));
  const [iconRotate] = useState(() => new Animated.Value(0));
  const [iconTranslateY] = useState(() => new Animated.Value(0));
  const [pillScale] = useState(() => new Animated.Value(1));
  const [pillShakeX] = useState(() => new Animated.Value(0));
  const [burstProgress] = useState(() => new Animated.Value(0));
  const [countPop] = useState(() => new Animated.Value(1));
  const [exibindoBurst, setExibindoBurst] = useState(false);

  const ehLike = tipo === 'like';
  const particulas = ehLike ? PARTICULAS_LIKE : PARTICULAS_DISLIKE;
  const corIcone = ativo
    ? ehLike
      ? theme.colors.secondary
      : theme.colors.danger
    : theme.colors.dark;
  const corFill = ativo ? (ehLike ? '#86EFAC' : '#FCA5A5') : 'none';
  const corAnel = ehLike ? theme.colors.secondary : theme.colors.danger;

  const dispararAnimacaoAtivar = () => {
    if (reducedMotion) return;

    iconScale.stopAnimation();
    iconRotate.stopAnimation();
    iconTranslateY.stopAnimation();
    pillScale.stopAnimation();
    pillShakeX.stopAnimation();
    burstProgress.stopAnimation();
    countPop.stopAnimation();

    burstProgress.setValue(0);
    setExibindoBurst(true);

    const animContagem = Animated.sequence([
      Animated.timing(countPop, {
        toValue: 1.28,
        duration: 130,
        easing: curva.mola,
        useNativeDriver: useNative,
      }),
      Animated.timing(countPop, {
        toValue: 1,
        duration: 180,
        easing: curva.saida,
        useNativeDriver: useNative,
      }),
    ]);

    const animBurst = Animated.timing(burstProgress, {
      toValue: 1,
      duration: 420,
      easing: curva.saida,
      useNativeDriver: useNative,
    });

    if (ehLike) {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(iconScale, {
            toValue: 0.72,
            duration: 70,
            easing: curva.padrao,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconScale, {
            toValue: 1.42,
            duration: 150,
            easing: curva.mola,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconScale, {
            toValue: 0.94,
            duration: 85,
            easing: curva.padrao,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconScale, {
            toValue: 1,
            duration: 95,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(iconRotate, {
            toValue: -20,
            duration: 140,
            easing: curva.mola,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconRotate, {
            toValue: 8,
            duration: 110,
            easing: curva.padrao,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconRotate, {
            toValue: 0,
            duration: 110,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(iconTranslateY, {
            toValue: -5,
            duration: 140,
            easing: curva.mola,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconTranslateY, {
            toValue: 0,
            duration: 180,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pillScale, {
            toValue: 1.09,
            duration: 130,
            easing: curva.mola,
            useNativeDriver: useNative,
          }),
          Animated.timing(pillScale, {
            toValue: 1,
            duration: 180,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ]),
        animContagem,
        animBurst,
      ]).start(({ finished }) => {
        if (finished) setExibindoBurst(false);
      });
    } else {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(iconScale, {
            toValue: 0.78,
            duration: 65,
            easing: curva.padrao,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconScale, {
            toValue: 1.32,
            duration: 135,
            easing: curva.mola,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconScale, {
            toValue: 1,
            duration: 160,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(iconRotate, {
            toValue: 18,
            duration: 85,
            easing: curva.padrao,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconRotate, {
            toValue: -14,
            duration: 85,
            easing: curva.padrao,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconRotate, {
            toValue: 8,
            duration: 75,
            easing: curva.padrao,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconRotate, {
            toValue: 0,
            duration: 85,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(iconTranslateY, {
            toValue: 4,
            duration: 120,
            easing: curva.mola,
            useNativeDriver: useNative,
          }),
          Animated.timing(iconTranslateY, {
            toValue: 0,
            duration: 170,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pillShakeX, { toValue: -4, duration: 55, useNativeDriver: useNative }),
          Animated.timing(pillShakeX, { toValue: 4, duration: 60, useNativeDriver: useNative }),
          Animated.timing(pillShakeX, { toValue: -2, duration: 55, useNativeDriver: useNative }),
          Animated.timing(pillShakeX, { toValue: 0, duration: 65, useNativeDriver: useNative }),
        ]),
        animContagem,
        animBurst,
      ]).start(({ finished }) => {
        if (finished) setExibindoBurst(false);
      });
    }
  };

  const dispararAnimacaoDesativar = () => {
    if (reducedMotion) return;
    Animated.sequence([
      Animated.timing(iconScale, {
        toValue: 0.82,
        duration: 85,
        easing: curva.padrao,
        useNativeDriver: useNative,
      }),
      Animated.timing(iconScale, {
        toValue: 1,
        duration: 130,
        easing: curva.saida,
        useNativeDriver: useNative,
      }),
    ]).start();
  };

  const handlePress = () => {
    if (!ativo) {
      dispararAnimacaoAtivar();
    } else {
      dispararAnimacaoDesativar();
    }
    onPress();
  };

  const rotateInterpolado = iconRotate.interpolate({
    inputRange: [-30, 30],
    outputRange: ['-30deg', '30deg'],
  });

  const ringScale = burstProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 2.05],
  });
  const ringOpacity = burstProgress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.9, 0.65, 0],
  });

  const floatBadgeY = burstProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, ehLike ? -24 : 20],
  });
  const floatBadgeOpacity = burstProgress.interpolate({
    inputRange: [0, 0.2, 0.75, 1],
    outputRange: [0, 1, 1, 0],
  });
  const floatBadgeScale = burstProgress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.6, 1.12, 0.92],
  });

  const exibirNumero = mostrarContagemZerada || contagem > 0;
  const iconSize = compacto ? 13 : 14.5;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          transform: [{ translateX: pillShakeX }, { scale: pillScale }],
        },
      ]}
    >
      <Pressable
        onPress={handlePress}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: ativo }}
        style={({ pressed }) => [
          styles.pill,
          compacto && styles.pillCompacta,
          hovered && !ativo && styles.pillHover,
          ativo && (ehLike ? styles.pillLikeAtiva : styles.pillDislikeAtiva),
          pressed && styles.pillPressed,
        ]}
      >
        <View style={styles.iconStage}>
          {/* Anel de impacto + faíscas cartoon */}
          {exibindoBurst ? (
            <View style={styles.burstLayer} pointerEvents="none">
              <Animated.View
                style={[
                  styles.shockwaveRing,
                  {
                    borderColor: corAnel,
                    opacity: ringOpacity,
                    transform: [{ scale: ringScale }],
                  },
                ]}
              />

              {particulas.map((p, idx) => {
                const tx = burstProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, p.dx],
                });
                const ty = burstProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, p.dy],
                });
                const pScale = burstProgress.interpolate({
                  inputRange: [0, 0.35, 1],
                  outputRange: [0.2, 1.15, 0],
                });
                const pOpacity = burstProgress.interpolate({
                  inputRange: [0, 0.25, 0.8, 1],
                  outputRange: [0, 1, 0.9, 0],
                });
                return (
                  <Animated.View
                    key={idx}
                    style={[
                      styles.particula,
                      {
                        width: p.tamanho,
                        height: p.tamanho,
                        borderRadius: p.formato === 'bolinha' ? p.tamanho / 2 : 1.5,
                        backgroundColor: p.cor,
                        opacity: pOpacity,
                        transform: [
                          { translateX: tx },
                          { translateY: ty },
                          { rotate: p.formato === 'losango' ? '45deg' : '0deg' },
                          { scale: pScale },
                        ],
                      },
                    ]}
                  />
                );
              })}

              <Animated.Text
                style={[
                  styles.floatingBadge,
                  ehLike ? styles.floatingBadgeLike : styles.floatingBadgeDislike,
                  {
                    opacity: floatBadgeOpacity,
                    transform: [{ translateY: floatBadgeY }, { scale: floatBadgeScale }],
                  },
                ]}
              >
                {ehLike ? '+1' : '-1'}
              </Animated.Text>
            </View>
          ) : null}

          <Animated.View
            style={{
              transform: [
                { translateY: iconTranslateY },
                { rotate: rotateInterpolado },
                { scale: iconScale },
              ],
            }}
          >
            {ehLike ? (
              <ThumbsUp size={iconSize} color={corIcone} fill={corFill} strokeWidth={2.3} />
            ) : (
              <ThumbsDown size={iconSize} color={corIcone} fill={corFill} strokeWidth={2.3} />
            )}
          </Animated.View>
        </View>

        {exibirNumero ? (
          <Animated.Text
            style={[
              styles.countTxt,
              compacto && styles.countTxtCompacto,
              ativo && (ehLike ? styles.countLikeAtivo : styles.countDislikeAtivo),
              { transform: [{ scale: countPop }] },
            ]}
          >
            {contagem}
          </Animated.Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'visible',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.8,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: theme.colors.background,
    overflow: 'visible',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          userSelect: 'none',
          transition: transicaoCss(
            ['background-color', 'border-color', 'box-shadow', 'transform'],
            duracao.micro,
            'padrao',
          ),
        } as object)
      : {}),
  },
  pillCompacta: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillHover: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderColor: theme.colors.dark,
  },
  pillLikeAtiva: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.dark,
    ...sombra(2),
  },
  pillDislikeAtiva: {
    backgroundColor: '#FEE2E2',
    borderColor: theme.colors.dark,
    ...sombra(2),
  },
  pillPressed: {
    transform: [{ scale: 0.94 }],
  },
  iconStage: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  burstLayer: {
    position: 'absolute',
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    zIndex: 10,
  },
  shockwaveRing: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
  },
  particula: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: theme.colors.dark,
  },
  floatingBadge: {
    position: 'absolute',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  floatingBadgeLike: {
    color: theme.colors.secondary,
  },
  floatingBadgeDislike: {
    color: theme.colors.danger,
  },
  countTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  countTxtCompacto: {
    fontSize: 11.5,
  },
  countLikeAtivo: {
    color: '#065F46',
    fontWeight: '900',
  },
  countDislikeAtivo: {
    color: '#991B1B',
    fontWeight: '900',
  },
});
