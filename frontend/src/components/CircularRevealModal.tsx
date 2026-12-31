import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

const UNBOOK_FILL_PATHS = [
  'M596.242 263.011C596.242 263.011 597.294 261.891 599.125 261.118C650.719 260.701 700.56 259.328 751.895 261.972C751.895 280.74 751.895 294.269 751.895 303.142C777.867 289.65 803.122 273.364 830.603 262.954C879.027 244.61 928.523 249.969 977.792 265.177C978.287 265.884 979.906 266.5 979.906 266.5C979.906 266.5 981.627 266.308 982.544 266.927C984.848 267.967 986.235 268.389 987.75 268.765C987.879 268.72 988.113 268.581 988.852 269.526C993.877 272.464 998.161 274.456 1002.7 276.502C1002.95 276.557 1003.45 276.653 1004.11 277.665C1013.67 285.11 1022.57 291.541 1031.75 298.865C1032.76 300.897 1033.81 301.505 1035.63 302.731C1040.77 308.473 1045.42 313.069 1050.15 317.27C1050.22 316.875 1049.94 317.626 1050.27 318.92C1084.35 370.591 1094.07 426.448 1086.82 485.799C1034.42 492.83 983.578 499.882 932.141 507.017C930.47 486.368 929.76 470.436 927.771 454.664C924.552 429.134 912.952 408.487 889.37 396.379C838.297 370.155 775.438 398.464 761.758 454.258C757.851 470.192 756.714 486.805 753.757 506.835C701.528 499.617 649.923 492.486 597.807 483.67C596.745 460.178 596.196 438.37 596 414.817C596.189 370.857 596.025 328.642 596.206 284.782C596.449 276.429 596.346 269.72 596.242 263.011Z',
  'M565.538 102.48C565.538 102.48 565.332 104.044 565.267 106.486C564.71 230.691 564.217 352.455 562.306 474.196C510.546 458.556 460.103 443.243 410.027 426.81C405.5 425.324 400.519 416.627 400.501 411.264C400.169 308.035 400.547 204.804 402.568 101.548C458.084 101.843 511.811 102.161 565.538 102.48Z',
  'M1693.84 600.471C1680.58 659.47 1642.13 696.129 1586.33 712.313C1549.89 722.88 1511.35 730.46 1473.57 731.326C1358.34 733.969 1243.02 732.71 1126.99 732.579C1126.24 732.188 1124.56 731.984 1124.44 730.216C1124.1 668.234 1123.9 608.02 1124.13 547.322C1124.58 546.837 1124.5 545.525 1126.04 545.209C1178.9 529.027 1230.21 513.163 1282.66 497.465C1284.58 497.624 1285.35 497.616 1286.26 499.408C1286.38 535.525 1286.38 569.842 1286.38 605.47C1342.35 605.47 1395.36 605.686 1448.36 605.291C1459.12 605.211 1470.06 603.68 1480.59 601.349C1514.39 593.869 1528.22 577.728 1528.64 546.625C1529.07 513.859 1514.14 493.648 1481.82 485.965C1468.93 482.903 1455.33 482.07 1442.02 481.782C1404.3 480.965 1366.57 480.954 1329.97 479.829C1331.65 478.31 1332.22 477.589 1334.18 476.485C1454.71 427.377 1564.82 362.662 1670.55 283.624C1667.55 341.419 1640.38 380.255 1598.7 406.793C1598.7 406.793 1645.29 443.273 1675.14 466.647C1679.91 470.375 1690.16 505.995 1693.84 532.46C1697.49 558.767 1693.84 600.471 1693.84 600.471Z',
  'M1662 208.445C1609.76 245.181 1557.52 281.916 1502.71 320.457C1502.71 313.412 1502.39 311.569 1502.76 309.875C1512.99 262.44 1494.26 232.392 1446.76 229.542C1394.49 226.407 1341.88 228.828 1288.22 228.828C1288.22 267.261 1288.22 304.729 1288.22 343.546C1343.05 343.546 1396.57 343.546 1450.1 343.546C1348.33 402.974 1241.13 447.313 1124.05 476.551C1124.05 353.104 1124.05 232.816 1123.73 110.742C1124.23 106.665 1125.04 104.372 1128.66 101.698C1234.4 101.331 1337.36 99.9344 1440.25 102.075C1479.88 102.899 1520.41 107.753 1558.59 117.99C1606.09 130.726 1644.16 159.304 1662 208.445Z',
  'M165.266 101.712C164.972 166.981 164.972 232.041 164.972 300.464C150.707 291.251 138.273 283.853 126.511 275.507C90.0385 249.629 53.9611 223.194 17.4296 197.401C4.82263 188.5 -0.961587 177.793 0.13 161.9C1.43839 142.852 0.439022 123.644 0.439022 101.744C54.8191 101.744 108.213 101.744 163.36 101.907C165.113 102.07 165.561 101.502 165.266 101.712Z',
  'M397.605 496.189C449.297 511.952 501.01 529.252 554.062 547C538.305 618.243 500.896 666.327 434.949 708.891C328.787 777.411 216.065 759.515 111.608 697.286C44.9276 657.562 10.5434 592.406 5.17619 516.553C-0.510267 436.19 1.95149 355.249 1.05469 272.792C22.7486 285.801 44.0639 300.848 65.7781 315.295C97.7416 336.561 129.99 357.399 163.381 378.686C165.128 412.798 163.128 446.926 166.928 480.396C169.648 504.359 176.34 529.553 187.975 550.462C210.029 590.096 260.867 607.245 309.764 596.767C362.131 585.546 387.83 556.577 397.605 496.189Z',
  'M596.761 557.251C596.914 555.457 598.83 555.354 599.72 554.996C646.662 560.276 692.761 565.582 738.71 571.962C744.663 572.789 754.58 579.056 754.668 582.982C755.766 632.069 755.387 681.188 755.387 731.43C702.039 731.43 650.527 731.43 596.609 731.43C596.609 673.713 596.609 616.379 596.761 557.251Z',
  'M1089.57 730.486C1038 732.257 986.684 732.248 933.572 732.255C931.419 680.865 931.061 629.458 931.133 576.282C983.142 568.079 1034.72 561.645 1087.9 555.261C1089.61 613.11 1089.72 670.909 1089.57 730.486Z',
  'M1948.87 740.789C1890.35 740.789 1838.4 728.952 1793.02 705.278C1747.65 681.605 1711.81 649.053 1685.5 607.624C1659.86 565.538 1647.04 517.533 1647.04 463.609C1647.04 409.686 1659.86 362.01 1685.5 320.581C1711.81 279.152 1747.65 246.93 1793.02 223.913C1838.4 200.24 1890.35 188.403 1948.87 188.403C2007.4 188.403 2059.35 200.24 2104.73 223.913C2150.76 246.93 2186.6 279.152 2212.24 320.581C2237.89 362.01 2250.71 409.686 2250.71 463.609C2250.71 517.533 2237.89 565.538 2212.24 607.624C2186.6 649.053 2150.76 681.605 2104.73 705.278C2059.35 728.952 2007.4 740.789 1948.87 740.789ZM1948.87 591.842C1970.58 591.842 1989.65 586.91 2006.09 577.046C2023.18 567.182 2036.66 552.715 2046.53 533.644C2056.39 513.916 2061.32 490.571 2061.32 463.609C2061.32 436.648 2056.39 413.96 2046.53 395.548C2036.66 376.477 2023.18 362.01 2006.09 352.146C1989.65 342.282 1970.58 337.35 1948.87 337.35C1927.83 337.35 1908.76 342.282 1891.66 352.146C1875.22 362.01 1861.74 376.477 1851.22 395.548C1841.36 413.96 1836.42 436.648 1836.42 463.609C1836.42 490.571 1841.36 513.916 1851.22 533.644C1861.74 552.715 1875.22 567.182 1891.66 577.046C1908.76 586.91 1927.83 591.842 1948.87 591.842ZM2507.19 740.789C2448.67 740.789 2396.72 728.952 2351.34 705.278C2305.97 681.605 2270.13 649.053 2243.82 607.624C2218.18 565.538 2205.35 517.533 2205.35 463.609C2205.35 409.686 2218.18 362.01 2243.82 320.581C2270.13 279.152 2305.97 246.93 2351.34 223.913C2396.72 200.24 2448.67 188.403 2507.19 188.403C2565.72 188.403 2617.67 200.24 2663.05 223.913C2709.08 246.93 2744.92 279.152 2770.56 320.581C2796.21 362.01 2809.03 409.686 2809.03 463.609C2809.03 517.533 2796.21 565.538 2770.56 607.624C2744.92 649.053 2709.08 681.605 2663.05 705.278C2617.67 728.952 2565.72 740.789 2507.19 740.789ZM2507.19 591.842C2528.9 591.842 2547.97 586.91 2564.41 577.046C2581.5 567.182 2594.98 552.715 2604.85 533.644C2614.71 513.916 2619.64 490.571 2619.64 463.609C2619.64 436.648 2614.71 413.96 2604.85 395.548C2594.98 376.477 2581.5 362.01 2564.41 352.146C2547.97 342.282 2528.9 337.35 2507.19 337.35C2486.15 337.35 2467.08 342.282 2449.98 352.146C2433.54 362.01 2420.06 376.477 2409.54 395.548C2399.68 413.96 2394.74 436.648 2394.74 463.609C2394.74 490.571 2399.68 513.916 2409.54 533.644C2420.06 552.715 2433.54 567.182 2449.98 577.046C2467.08 586.91 2486.15 591.842 2507.19 591.842ZM2953.06 633.271L2958 409.357L3175.99 197.281H3397.93L3156.26 446.841L3060.58 523.78L2953.06 633.271ZM2797.21 731.911V-8.39233e-05H2984.63V731.911H2797.21ZM3189.8 731.911L3026.06 526.739L3142.45 382.724L3416.67 731.911H3189.8Z',
];

export function criarDataUriPadraoUnbook(color: string): string {
  const pathsSvg = UNBOOK_FILL_PATHS.map((d) => `<path d="${d}" fill="${color}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="90" viewBox="0 0 240 90"><g transform="translate(26, 22) rotate(-14) scale(0.052)">${pathsSvg}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function UnbookLogoWatermark({ color, width = 186 }: { color: string; width?: number }) {
  const height = Math.round(width * (753 / 3417));
  return (
    <Svg width={width} height={height} viewBox="0 0 3417 753" fill="none">
      {UNBOOK_FILL_PATHS.map((d, idx) => (
        <Path key={idx} d={d} fill={color} />
      ))}
    </Svg>
  );
}

export interface OriginRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CircularRevealModalProps {
  visible: boolean;
  color: string;
  onClose: () => void;
  children: React.ReactNode;
  /** 'fade' (padrão suave), 'slide' ou 'flip' (giro 3D do crachá) */
  contentAnimation?: 'fade' | 'slide' | 'flip';
  /** Largura máxima do conteúdo dentro do modal */
  contentMaxWidth?: number;
  /** Posição/dimensão do card original na tela para expandir como extensão dele */
  originRect?: OriginRect | null;
  /** Rótulo exibido ao lado do botão fechar fixo no canto superior direito */
  headerLabel?: string;
  /** Conteúdo opcional fixo no canto superior esquerdo da prévia */
  topLeftSlot?: React.ReactNode;
  /** Conteúdo opcional centralizado na barra superior da prévia */
  topCenterSlot?: React.ReactNode;
  /** Elemento extra exibido antes do rótulo e botão fechar no canto superior direito */
  topRightExtra?: React.ReactNode;
  /** Faz o conteúdo ocupar toda a altura útil da prévia */
  fullHeight?: boolean;
  /** Exibe marca d'água animada com a logo do UnBook repetida no fundo */
  showPattern?: boolean;
  /** Cor da logo na marca d'água de fundo */
  patternColor?: string;
}

/**
 * Modal com fundo circular expansivo que preenche toda a tela na cor da seção
 * e retrai de volta ao centro (ou à origem) ao fechar.
 */
export function CircularRevealModal({
  visible,
  color,
  onClose,
  children,
  contentAnimation = 'fade',
  contentMaxWidth = 760,
  originRect = null,
  headerLabel,
  topLeftSlot,
  topCenterSlot,
  topRightExtra,
  fullHeight = false,
  showPattern = true,
  patternColor = '#1F1F1F',
}: CircularRevealModalProps) {
  const { width, height } = useWindowDimensions();
  const isMobile = width < 768;
  const [circleAnim] = useState(() => new Animated.Value(0));
  const [contentAnim] = useState(() => new Animated.Value(0));
  const [patternAnim] = useState(() => new Animated.Value(0));
  const fechandoRef = useRef(false);

  const diagonal = Math.ceil(
    Math.hypot(Math.max(width, 360), Math.max(height, 640)) * (originRect ? 2.1 : 1.15),
  );
  const useNative = Platform.OS !== 'web';

  useEffect(() => {
    if (!visible) return;
    fechandoRef.current = false;
    circleAnim.setValue(0);
    contentAnim.setValue(0);
    Animated.parallel([
      Animated.timing(circleAnim, {
        toValue: 1,
        duration: 360,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: useNative,
      }),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: contentAnimation === 'flip' ? 460 : 360,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [visible, circleAnim, contentAnim, contentAnimation, useNative]);

  useEffect(() => {
    if (!visible || !showPattern) return;
    patternAnim.setValue(0);
    const loop = Animated.loop(
      Animated.timing(patternAnim, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: useNative,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, showPattern, patternAnim, useNative]);

  const fecharComAnimacao = useCallback(() => {
    if (fechandoRef.current) return;
    fechandoRef.current = true;
    Animated.parallel([
      Animated.timing(contentAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.timing(circleAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: useNative,
      }),
    ]).start(() => {
      fechandoRef.current = false;
      onClose();
    });
  }, [circleAnim, contentAnim, onClose, useNative]);

  if (!visible) return null;

  const originCenterX = originRect ? originRect.x + originRect.width / 2 : width / 2;
  const originCenterY = originRect ? originRect.y + originRect.height / 2 : height / 2;

  const targetWidth = Math.min(contentMaxWidth, Math.max(280, width - 36));
  const finalTop = originRect
    ? Math.max(headerLabel ? 64 : 24, Math.min(originRect.y, Math.max(64, height - 560)))
    : headerLabel
      ? (isMobile ? 64 : 56)
      : 32;

  const deltaX = originRect ? originCenterX - width / 2 : 0;
  const deltaY = originRect ? originRect.y - finalTop : 0;
  const startScaleX = originRect
    ? Math.max(0.35, Math.min(1, originRect.width / targetWidth))
    : 1;
  const startScaleY = originRect
    ? Math.max(0.35, Math.min(1, originRect.height / Math.min(height - 64, 540)))
    : 1;

  const contentAnimatedStyle = originRect
    ? {
        opacity: contentAnim.interpolate({
          inputRange: [0, 0.15, 1],
          outputRange: [0.35, 1, 1],
        }),
        transform: [
          {
            translateX: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [deltaX, 0],
            }),
          },
          {
            translateY: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [deltaY, 0],
            }),
          },
          {
            scaleX: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [startScaleX, 1],
            }),
          },
          {
            scaleY: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [startScaleY, 1],
            }),
          },
        ],
      }
    : contentAnimation === 'flip'
      ? {
          opacity: contentAnim.interpolate({
            inputRange: [0, 0.2, 1],
            outputRange: [0, 1, 1],
          }),
          transform: [
            { perspective: 1200 },
            {
              rotateY: contentAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['-180deg', '0deg'],
              }),
            },
            {
              scale: contentAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.86, 1],
              }),
            },
            {
              translateY: contentAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [14, 0],
              }),
            },
          ],
        }
      : contentAnimation === 'slide'
        ? {
            opacity: contentAnim,
            transform: [
              {
                translateY: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [18, 0],
                }),
              },
            ],
          }
        : {
            opacity: contentAnim,
            transform: [
              {
                scale: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.975, 1],
                }),
              },
            ],
          };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={fecharComAnimacao}
      statusBarTranslucent
    >
      <View style={styles.root}>
        {/* Camada de fundo atrás de todo o conteúdo */}
        <View style={styles.backgroundLayer} pointerEvents="none">
          <View style={styles.circleCenter}>
            <Animated.View
              style={[
                styles.circle,
                {
                  width: diagonal,
                  height: diagonal,
                  borderRadius: diagonal / 2,
                  left: originCenterX - diagonal / 2,
                  top: originCenterY - diagonal / 2,
                  backgroundColor: color,
                  transform: [{ scale: circleAnim }],
                  ...(Platform.OS === 'web'
                    ? ({ transition: 'background-color 320ms ease' } as object)
                    : {}),
                },
              ]}
            />
          </View>

          {/* Marca d'água diagonal animada leve (1 único tile CSS na web para 60fps) */}
          {showPattern ? (
            <Animated.View
              style={[
                styles.patternLayer,
                Platform.OS === 'web'
                  ? ({
                      backgroundImage: criarDataUriPadraoUnbook(patternColor),
                      backgroundRepeat: 'repeat',
                      backgroundSize: '240px 90px',
                    } as object)
                  : null,
                {
                  opacity: circleAnim.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, 0.1, 0.16],
                  }),
                  transform: [
                    {
                      translateX: patternAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -240],
                      }),
                    },
                    {
                      translateY: patternAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -90],
                      }),
                    },
                  ],
                },
              ]}
            >
              {Platform.OS !== 'web' ? (
                <View style={styles.patternNativeFallback}>
                  <UnbookLogoWatermark color={patternColor} width={186} />
                </View>
              ) : null}
            </Animated.View>
          ) : null}
        </View>

        {/* Barra superior unificada (esquerda + centro + direita) */}
        {headerLabel || topLeftSlot || topCenterSlot || topRightExtra ? (
          <Animated.View
            style={[
              styles.topHeaderBar,
              isMobile && styles.topHeaderBarMobile,
              { opacity: contentAnim },
            ]}
          >
            <View style={styles.topHeaderLeft}>{topLeftSlot}</View>

            {topCenterSlot && !isMobile ? (
              <View style={styles.topHeaderCenter}>{topCenterSlot}</View>
            ) : null}

            <View style={styles.topHeaderRight}>
              {topRightExtra}
              {headerLabel && !(isMobile && topLeftSlot) ? (
                <Text style={styles.topRightLabel}>{headerLabel}</Text>
              ) : null}
              {headerLabel ? (
                <Pressable
                  onPress={fecharComAnimacao}
                  style={({ pressed }) => [
                    styles.topRightCloseBtn,
                    pressed && styles.topRightCloseBtnPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Fechar prévia"
                >
                  <Text style={styles.topRightCloseTxt}>✕</Text>
                </Pressable>
              ) : null}
            </View>
          </Animated.View>
        ) : null}

        {/* Conteúdo centralizado ou ancorado à posição do card original */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            isMobile && styles.scrollContentMobile,
            headerLabel || topLeftSlot || topCenterSlot
              ? {
                  paddingTop: isMobile ? 64 : 68,
                  paddingBottom: isMobile ? 56 : 68,
                }
              : null,
            fullHeight ? styles.scrollContentFullHeight : null,
            originRect
              ? {
                  justifyContent: 'flex-start',
                  paddingTop: finalTop,
                }
              : null,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Pressable style={styles.backdropDismiss} onPress={fecharComAnimacao} />
          <Animated.View
            style={[
              styles.contentCardWrap,
              fullHeight ? styles.contentCardWrapFullHeight : null,
              { maxWidth: contentMaxWidth },
              contentAnimatedStyle,
            ]}
          >
            {children}
          </Animated.View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  backgroundLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
    overflow: 'hidden',
  },
  circleCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
  },
  scroll: {
    flex: 1,
    position: 'relative',
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 18,
  },
  scrollContentMobile: {
    paddingHorizontal: 14,
  },
  scrollContentFullHeight: {
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  contentCardWrap: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    zIndex: 2,
  },
  contentCardWrapFullHeight: {
    flex: 1,
    justifyContent: 'space-between',
  },
  patternLayer: {
    position: 'absolute',
    top: -90,
    left: -240,
    right: -240,
    bottom: -90,
    zIndex: 1,
  },
  patternNativeFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topHeaderBar: {
    position: 'absolute',
    top: 18,
    left: 24,
    right: 24,
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  topHeaderBarMobile: {
    top: 12,
    left: 14,
    right: 14,
    gap: 8,
  },
  topHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  topHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  topHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  topRightLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 0.7,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
  },
  topRightCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', boxShadow: '3px 3px 0px #1F1F1F' } as object)
      : {}),
  },
  topRightCloseBtnPressed: {
    transform: [{ translateY: 1 }],
  },
  topRightCloseTxt: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1F1F1F',
  },
});
