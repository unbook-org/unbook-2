import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AnimatedCounter } from '../../../components/AnimatedCounter';
import { CartoonButton } from '../../../components/CartoonButton';
import { CubeTransition } from '../../../components/CubeTransition';
import { FeaturesTornPaper } from '../../../components/FeaturesTornPaper';
import { getTransitionHeight } from '../../../components/HeroTornPaper';
import { curva, curvaCss } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useInView } from '../../../hooks/useInView';
import { useReducedMotion } from '../../../hooks/useReducedMotion';

const SOM_RASGAR_PAPEL = require('../../../../assets/rasgar-papel.mp3') as
  | string
  | { uri?: string; default?: string };

function tocarSomRasgarPapel() {
  if (Platform.OS !== 'web' || typeof Audio === 'undefined') return;
  const src =
    typeof SOM_RASGAR_PAPEL === 'string'
      ? SOM_RASGAR_PAPEL
      : SOM_RASGAR_PAPEL?.default ?? SOM_RASGAR_PAPEL?.uri;
  if (!src) return;
  try {
    const audio = new Audio(src);
    audio.volume = 0.55;
    void audio.play().catch(() => {
      // Navegador pode bloquear autoplay sem interação prévia do usuário
    });
  } catch {
    // Ignora falha silenciosa de áudio
  }
}

interface StatCardProps {
  endNumber: number;
  prefix?: string;
  tag: string;
  title: string;
  subtitle: string;
  captureDetails: string[];
  pillText: string;
  cardBg: string;
  accentColor: string;
  baseHeight: number;
  expandedHeight: number;
  isVisible: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
}

function StatCard({
  endNumber,
  prefix = '',
  tag,
  title,
  subtitle,
  captureDetails,
  pillText,
  cardBg,
  accentColor,
  baseHeight,
  expandedHeight,
  isVisible,
  isMobile,
  reducedMotion,
}: StatCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [expandAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(expandAnim, {
      toValue: isHovered ? 1 : 0,
      duration: reducedMotion ? 0 : 240,
      easing: curva.saida,
      useNativeDriver: false,
    }).start();
  }, [isHovered, expandAnim, reducedMotion]);

  const animatedHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [baseHeight, expandedHeight],
  });

  return (
    <Animated.View
      style={[
        styles.dockCardWrap,
        isMobile ? styles.dockCardWrapMobile : { height: animatedHeight },
      ]}
    >
      <Pressable
        onPress={() => setIsHovered((v) => !v)}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        style={({ pressed }) => [
          styles.dockCard,
          { backgroundColor: cardBg },
          isHovered && styles.dockCardHovered,
          pressed && styles.dockCardPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${title} - passe o mouse ou toque para ver detalhes da captura`}
      >
        <View style={styles.dockCardContent}>
          <Text style={styles.dockTag}>{tag}</Text>

          <View style={styles.numberRow}>
            <AnimatedCounter
              end={endNumber}
              prefix={prefix}
              trigger={isVisible}
              duration={reducedMotion ? 0 : 1800}
              style={styles.dockNumber}
            />
          </View>

          <Text style={styles.dockTitle}>{title}</Text>
          <Text style={styles.dockSubtitle}>{subtitle}</Text>

          {isHovered && (
            <View style={styles.captureBox}>
              <Text style={styles.captureHeader}>DETALHES DA CAPTURA:</Text>
              {captureDetails.map((item, i) => (
                <Text key={i} style={styles.captureItem}>
                  + {item}
                </Text>
              ))}
            </View>
          )}
        </View>

        <View style={[styles.dockPill, { backgroundColor: accentColor }]}>
          <Text style={styles.dockPillText}>
            {isHovered ? pillText.toUpperCase() : '[ VER CAPTURA ]'}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export interface FeaturesSectionProps {
  isPageReady?: boolean;
  cortinaAberta?: boolean;
}

export function FeaturesSection({
  isPageReady: _isPageReady,
  cortinaAberta = true,
}: FeaturesSectionProps = {}) {
  const { width } = useWindowDimensions();
  const [sectionRef, isVisible] = useInView<View>({ threshold: 0.05 });
  const reducedMotion = useReducedMotion();

  const activeColor = theme.colors.secondary;

  const [tearAnim] = useState(() => new Animated.Value(0));
  const [isTornDone, setIsTornDone] = useState(false);
  const hasStartedTearRef = useRef(false);
  const [overlayHeight, setOverlayHeight] = useState(920);

  const isMobile = width < 768;
  const isTablet = width >= 640 && width < 1024;

  const transitionHeight = getTransitionHeight(width);
  const transitionMarginTop = -transitionHeight;

  useEffect(() => {
    if (reducedMotion || !cortinaAberta || !isVisible || hasStartedTearRef.current) return;
    hasStartedTearRef.current = true;

    const sfxTimer = setTimeout(() => {
      tocarSomRasgarPapel();
    }, 80);

    const anim = Animated.sequence([
      Animated.delay(80),
      Animated.timing(tearAnim, {
        toValue: 1,
        duration: 980,
        easing: Easing.bezier(0.35, 0.05, 0.2, 1),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]);
    anim.start(({ finished }) => {
      if (finished) setIsTornDone(true);
    });
    return () => {
      clearTimeout(sfxTimer);
      anim.stop();
    };
  }, [cortinaAberta, isVisible, reducedMotion, tearAnim]);

  const tossDistanceX = -Math.max(Math.round(width * 0.95), 900);
  const tearTranslateY = tearAnim.interpolate({
    inputRange: [0, 0.25, 0.58, 0.78, 1],
    outputRange: [
      0,
      4,
      28,
      Math.min(Math.round(overlayHeight * 0.28), 220),
      Math.min(Math.round(overlayHeight * 0.52), 420),
    ],
  });
  const tearTranslateX = tearAnim.interpolate({
    inputRange: [0, 0.25, 0.58, 1],
    outputRange: [0, -10, -64, tossDistanceX],
  });
  const tearRotate = tearAnim.interpolate({
    inputRange: [0, 0.12, 0.25, 0.45, 0.58, 0.82, 1],
    outputRange: ['0deg', '2.5deg', '6deg', '13.5deg', '18.5deg', '25deg', '30deg'],
  });
  const tearOpacity = tearAnim.interpolate({
    inputRange: [0, 0.65, 0.88, 1],
    outputRange: [1, 1, 0.5, 0],
  });

  const handleOpenRepo = () => {
    const url = 'https://github.com/unbook-org/unbook-2';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(url).catch(() => {});
    }
  };

  return (
    <View
      ref={sectionRef}
      nativeID="features-section"
      // @ts-ignore - ID para ancoragem suave na web
      id="features-section"
      style={[styles.container, { marginTop: transitionMarginTop }]}
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 150 && Math.abs(h - overlayHeight) > 10) {
          setOverlayHeight(h);
        }
      }}
    >
      {!isTornDone && !reducedMotion && (
        <Animated.View
          nativeID="paper-tear-overlay"
          // @ts-ignore - ID usado pelos estilos globais na web
          id="paper-tear-overlay"
          style={[
            styles.paperTearOverlay,
            {
              height: overlayHeight,
              opacity: tearOpacity,
              transform: [
                { translateY: tearTranslateY },
                { translateX: tearTranslateX },
                { rotate: tearRotate },
              ],
            },
            Platform.OS === 'web' && ({
              transformOrigin: 'top left',
              WebkitTransformOrigin: 'top left',
              filter: 'drop-shadow(0px -8px 18px rgba(0, 0, 0, 0.16))',
            } as object),
          ]}
          pointerEvents="none"
        >
          <FeaturesTornPaper
            height={overlayHeight}
            transitionHeight={transitionHeight}
            hasTornBorder={false}
            hasShadow={false}
          />
        </Animated.View>
      )}

      <View
        style={[
          styles.section,
          { backgroundColor: activeColor },
          isMobile && styles.sectionMobile,
          isTablet && styles.sectionTablet,
          { paddingTop: transitionHeight + (isMobile ? 36 : 64) },
        ]}
      >
        <View style={styles.contentWrapper}>
          <View style={styles.badgeWrapper}>
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText}>DADOS TRANSPARENTES AO VIVO DA UNB</Text>
            </View>
          </View>

          <Text style={[styles.mainTitle, isMobile && styles.mainTitleMobile]}>
            A UnB em Números Reais e Atualizados.
          </Text>
          <Text style={[styles.mainSubtitle, isMobile && styles.mainSubtitleMobile]}>
            {isMobile
              ? 'Toque nos blocos abaixo para ver os detalhes da captura direta do SIGAA.'
              : 'Passe o mouse sobre os blocos abaixo para expandir e ver os detalhes da captura direta do SIGAA.'}
          </Text>

          <View style={[styles.stageContainer, isMobile && styles.stageContainerMobile]}>
            <View style={styles.stageTopBar}>
              <Text style={styles.stageBrand}>UNBOOK • DATA PIPELINE</Text>
              <View style={styles.stageChipsRow}>
                {['DARCY', 'FGA', 'FCE', 'FUP'].map((campus) => (
                  <View key={campus} style={styles.stageChip}>
                    <Text style={styles.stageChipText}>{campus}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.dockGrid, isMobile && styles.dockGridMobile]}>
              <StatCard
                endNumber={100}
                prefix="+"
                tag="Departamentos"
                title="unidades acadêmicas."
                subtitle="Faculdades, institutos e centros de todos os 4 campi da UnB."
                captureDetails={[
                  'Mapeamento completo via busca_componentes.jsf',
                  'Siglas e códigos oficiais sincronizados',
                  'Separação automática entre Graduação e Pós',
                ]}
                pillText="4 campi integrados"
                cardBg="#9EEFB8"
                accentColor={theme.colors.dark}
                baseHeight={250}
                expandedHeight={345}
                isVisible={isVisible}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
              />

              <StatCard
                endNumber={16000}
                prefix="+"
                tag="Disciplinas"
                title="matérias cadastradas."
                subtitle="Ementas, créditos, pré-requisitos e turmas ofertadas em 2027.1."
                captureDetails={[
                  'Leitura de vagas ofertadas e ocupadas ao vivo',
                  'Histórico preservado (2026.2 + 2027.1)',
                  'Árvore de pré-requisitos e equivalências',
                ]}
                pillText="Catálogo SIGAA 2027.1"
                cardBg="#C7B8FF"
                accentColor={theme.colors.dark}
                baseHeight={280}
                expandedHeight={375}
                isVisible={isVisible}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
              />

              <StatCard
                endNumber={2800}
                prefix="+"
                tag="Docentes"
                title="professores ativos."
                subtitle="Vínculos reais por turma (incluindo turmas com 2+ professores)."
                captureDetails={[
                  'Tabela N:N turmas_professores sincronizada',
                  'Avaliações atemporais ligadas ao docente',
                  'Zero-Knowledge HMAC-SHA256 nas reviews',
                ]}
                pillText="Comunidade avaliada"
                cardBg="#FF6B2B"
                accentColor={theme.colors.dark}
                baseHeight={315}
                expandedHeight={405}
                isVisible={isVisible}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
              />
            </View>
          </View>

          <View style={styles.syncRow}>
            <View style={styles.syncDot} />
            <Text style={styles.syncText}>
              Sincronização contínua com os servidores do SIGAA • Semestre Letivo 2027.1
            </Text>
          </View>

          <View style={[styles.infoBanner, isMobile && styles.infoBannerMobile]}>
            <View style={[styles.infoBannerLeft, isMobile && styles.infoBannerLeftMobile]}>
              <Text style={[styles.infoBannerTitle, isMobile && styles.infoBannerTextMobile]}>
                Transparência Total e Código Aberto
              </Text>
              <Text style={[styles.infoBannerDesc, isMobile && styles.infoBannerTextMobile]}>
                Todos os scripts de extração, higienização e contagem estão disponíveis no repositório oficial do UnBook para auditoria da comunidade.
              </Text>
            </View>
            <CartoonButton
              variant="primary"
              size="md"
              fullWidth={isMobile}
              showSlideArrow
              onPress={handleOpenRepo}
            >
              VER REPOSITÓRIO
            </CartoonButton>
          </View>
        </View>
      </View>

      <CubeTransition
        color={activeColor}
        targetBgColor="#FAF9F5"
        direction="down"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    overflow: 'visible',
    zIndex: 10,
  },
  paperTearOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 25,
  },
  section: {
    paddingHorizontal: 24,
    paddingBottom: 76,
    paddingTop: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -1,
    width: '100%',
    position: 'relative',
  },
  sectionMobile: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 56,
    paddingTop: theme.spacing.xs,
  },
  sectionTablet: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 80,
  },
  contentWrapper: {
    maxWidth: 1180,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  badgeWrapper: {
    marginBottom: 14,
  },
  badgePill: {
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as object) : {}),
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    color: theme.colors.secondary,
  },
  mainTitle: {
    fontSize: 38,
    fontWeight: '900',
    color: theme.colors.white,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.6,
  },
  mainTitleMobile: {
    fontSize: 25,
    lineHeight: 31,
  },
  mainSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
    maxWidth: 660,
    lineHeight: 22,
    marginBottom: 36,
  },
  mainSubtitleMobile: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  stageContainer: {
    width: '100%',
    // backgroundColor: theme.colors.secondary,
    backgroundColor: '#00784a',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    paddingTop: 22,
    paddingHorizontal: 24,
    paddingBottom: 0,
    minHeight: 450,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  stageContainerMobile: {
    paddingHorizontal: 14,
    minHeight: 'auto' as unknown as number,
  },
  stageTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  stageBrand: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  stageChipsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  stageChip: {
    backgroundColor: '#F4F4F0',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  stageChipText: {
    color: theme.colors.dark,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  dockGrid: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    width: '100%',
  },
  dockGridMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    paddingBottom: 16,
  },
  dockCardWrap: {
    flex: 1,
  },
  dockCardWrapMobile: {
    width: '100%',
  },
  dockCard: {
    flex: 1,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    padding: 22,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: theme.colors.dark,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, filter',
          transitionDuration: '180ms',
          transitionTimingFunction: curvaCss.saida,
        } as object)
      : {}),
  },
  dockCardContent: {
    zIndex: 2,
  },
  dockCardHovered: {
    zIndex: 4,
  },
  dockCardPressed: {
    transform: [{ scale: 0.985 }],
  },
  dockTag: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.dark,
    marginBottom: 4,
  },
  numberRow: {
    marginBottom: 4,
  },
  dockNumber: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -1,
  },
  dockTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.dark,
    marginBottom: 6,
  },
  dockSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: 'rgba(31, 31, 31, 0.82)',
    fontWeight: '600',
  },
  captureBox: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(31, 31, 31, 0.25)',
    gap: 4,
  },
  captureHeader: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: theme.colors.dark,
    marginBottom: 2,
  },
  captureItem: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.dark,
    lineHeight: 17,
  },
  dockPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 16,
  },
  dockPillText: {
    color: theme.colors.white,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 22,
    marginBottom: 28,
  },
  syncDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FAE100',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  syncText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.95)',
  },
  infoBanner: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
    ...(Platform.OS === 'web' ? ({ boxShadow: '6px 6px 0px #1F1F1F' } as object) : {}),
  },
  infoBannerMobile: {
    flexDirection: 'column',
    alignItems: 'center',
    padding: 18,
  },
  infoBannerLeft: {
    flex: 1,
    gap: 4,
  },
  infoBannerLeftMobile: {
    width: '100%',
    alignItems: 'center',
  },
  infoBannerTextMobile: {
    textAlign: 'center',
  },
  infoBannerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  infoBannerDesc: {
    fontSize: 13.5,
    color: theme.colors.darkCharcoal,
    lineHeight: 20,
  },
});
