import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { Search } from 'lucide-react-native';
import { theme } from '../../../constants/theme';
import { CartoonButton } from '../../../components/CartoonButton';
import { NotebookBackground } from '../../../components/NotebookBackground';
import { UnbookLogo } from '../../../components/UnbookLogo';
import { HeroTornPaper, getTransitionHeight } from '../../../components/HeroTornPaper';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
  readSeasonalDisabled,
  resolveSeasonalTheme,
  writeSeasonalDisabled,
} from '../../../constants/seasonalTheme';
import {
  HeroSeasonalToggle,
  HeroStringLights,
} from './HeroSeasonalDecor';

export interface HeroSectionProps {
  onPressStart?: () => void;
  onPressAbout?: () => void;
}

export function HeroSection({ onPressStart, onPressAbout }: HeroSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;

  // Largura responsiva do logo para ocupar presença nobre sem estourar em smartphones
  const logoWidth = isMobile
    ? Math.min(width - 96, 240)
    : isTablet
    ? Math.min(width - 64, 520)
    : 660;

  const trustItems = useMemo(
    () => [
      '100% Anônimo & Seguro',
      'Sincronizado com SIGAA',
      '+12.400 Estudantes da UnB',
    ],
    []
  );
  const reducedMotion = useReducedMotion();
  const [trustIndex, setTrustIndex] = useState(0);
  const [trustOpacity] = useState(() => new Animated.Value(1));
  const [trustTranslateY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!isMobile) return;
    const interval = setInterval(() => {
      if (reducedMotion) {
        setTrustIndex((prev) => (prev + 1) % trustItems.length);
        return;
      }
      Animated.parallel([
        Animated.timing(trustOpacity, {
          toValue: 0,
          duration: 160,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(trustTranslateY, {
          toValue: -6,
          duration: 160,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start(() => {
        setTrustIndex((prev) => (prev + 1) % trustItems.length);
        trustTranslateY.setValue(8);
        Animated.parallel([
          Animated.timing(trustOpacity, {
            toValue: 1,
            duration: 240,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(trustTranslateY, {
            toValue: 0,
            duration: 240,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]).start();
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [isMobile, reducedMotion, trustItems.length, trustOpacity, trustTranslateY]);

  const transitionHeight = getTransitionHeight(width);

  const seasonalTheme = useMemo(() => resolveSeasonalTheme(), []);
  const [seasonalEnabled, setSeasonalEnabled] = useState<boolean>(
    () => !readSeasonalDisabled()
  );

  const showSeasonal = Boolean(seasonalTheme && seasonalEnabled);

  const handleToggleSeasonal = useCallback(() => {
    setSeasonalEnabled((prev) => {
      const next = !prev;
      writeSeasonalDisabled(!next);
      return next;
    });
  }, []);

  return (
    <View style={styles.outerContainer}>
      <NotebookBackground
        style={[
          styles.section,
          isMobile && styles.sectionMobile,
          showSeasonal && (isMobile ? styles.sectionSeasonalMobile : styles.sectionSeasonal),
        ]}
      >
        {showSeasonal && seasonalTheme ? (
          <HeroStringLights
            width={width}
            bulbColors={seasonalTheme.bulbColors}
            isMobile={isMobile}
          />
        ) : null}

        <View style={styles.content}>
          {/* Tag superior neo-brutalista de boas-vindas */}
          <View
            nativeID="hero-welcome-pill"
            // @ts-ignore
            id="hero-welcome-pill"
            style={[
              styles.welcomePill,
              showSeasonal && styles.welcomePillSeasonal,
              styles.welcomePillEntrance,
            ]}
          >
            <Text style={[styles.welcomePillText, isMobile && styles.welcomePillTextMobile]}>
              {showSeasonal && seasonalTheme
                ? isMobile
                  ? seasonalTheme.pillTextMobile
                  : seasonalTheme.pillText
                : isMobile
                ? 'SEMESTRE 2027.1'
                : 'BEM-VINDO AO SEMESTRE 2027.1'}
            </Text>
          </View>

          {/* Logo Oficial Vetorial Responsivo */}
          <View
            nativeID="hero-logo-container"
            // @ts-ignore
            id="hero-logo-container"
            style={[styles.logoContainer, styles.logoEntrance]}
          >
            <UnbookLogo
              nativeID="hero-logo-svg"
              // @ts-ignore
              id="hero-logo-svg"
              width={logoWidth}
              style={styles.logoFloat}
            />
          </View>

          {/* Descrição abrangente expandida */}
          <Text
            nativeID="hero-description"
            // @ts-ignore
            id="hero-description"
            style={[styles.description, isMobile && styles.descriptionMobile, styles.descriptionEntrance]}
          >
            {isMobile
              ? 'Monte sua grade, veja ementas reais e avalie matérias da UnB com anonimato.'
              : 'Planeje sua grade semestral, consulte ementas reais e avalie matérias com total anonimato e transparência para toda a comunidade da UnB.'}
          </Text>

          {/* Botões de Ação no molde neo-brutalista */}
          <View
            nativeID="hero-button-group"
            // @ts-ignore
            id="hero-button-group"
            style={[
              styles.buttonGroup,
              isMobile && styles.buttonGroupMobile,
              styles.buttonGroupEntrance,
            ]}
          >
            <CartoonButton
              variant="primary"
              size="lg"
              height={isMobile ? 52 : 54}
              minWidth={isMobile ? Math.min(width - 48, 280) : 280}
              leftIcon={<Search size={isMobile ? 17 : 18} color="#FFFFFF" strokeWidth={2.5} />}
              showSlideArrow
              accessibilityLabel="Começar agora no UnBook"
              onPress={onPressStart}
              style={isMobile ? styles.heroCtaMobile : undefined}
            >
              PESQUISAR AGORA
            </CartoonButton>
          </View>

          {/* Indicadores de Confiança e Comunidade Acadêmica */}
          {isMobile ? (
            <Animated.View
              nativeID="hero-trust-row"
              // @ts-ignore
              id="hero-trust-row"
              style={[
                styles.trustMobileSingle,
                {
                  opacity: trustOpacity,
                  transform: [{ translateY: trustTranslateY }],
                },
              ]}
            >
              <Text style={styles.trustMobileText}>{trustItems[trustIndex]}</Text>
            </Animated.View>
          ) : (
            <View
              nativeID="hero-trust-row"
              // @ts-ignore
              id="hero-trust-row"
              style={[styles.trustRow, styles.trustRowEntrance]}
            >
              <View style={[styles.trustItem, styles.trustItemHoverable]}>
                <Text style={styles.trustItemText}>100% Anônimo & Seguro</Text>
              </View>
              <View style={styles.trustDivider} />
              <View style={[styles.trustItem, styles.trustItemHoverable]}>
                <Text style={styles.trustItemText}>Sincronizado com SIGAA</Text>
              </View>
              <View style={styles.trustDivider} />
              <View style={[styles.trustItem, styles.trustItemHoverable]}>
                <Text style={styles.trustItemText}>+12.400 Estudantes da UnB</Text>
              </View>
            </View>
          )}
        </View>

        {seasonalTheme ? (
          <HeroSeasonalToggle
            label={seasonalTheme.toggleLabel}
            enabled={seasonalEnabled}
            onToggle={handleToggleSeasonal}
            isMobile={isMobile}
          />
        ) : null}
      </NotebookBackground>

      {/* Borda inferior rasgada do Hero (Top-Down rasgado autêntico) */}
      <View style={[styles.tornBottomContainer, { height: transitionHeight }]}>
        <HeroTornPaper height={transitionHeight} hasTornBorder={false} hasShadow={false} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    width: '100%',
    position: 'relative',
    zIndex: 20,
  },
  section: {
    paddingHorizontal: 32,
    paddingTop: theme.spacing.xxxl,
    paddingBottom: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  sectionMobile: {
    paddingHorizontal: 16,
    paddingTop: theme.spacing.lg,
    paddingBottom: 56,
  },
  sectionSeasonal: {
    paddingTop: theme.spacing.xxxl + 42,
  },
  sectionSeasonalMobile: {
    paddingTop: theme.spacing.lg + 18,
  },
  tornBottomContainer: {
    width: '100%',
    position: 'relative',
    overflow: 'visible',
    marginTop: -3,
    zIndex: 20,
  },
  content: {
    width: '100%',
    maxWidth: 1360, // Estendido para respirar da esquerda para a direita
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
    position: 'relative',
    zIndex: 2,
  },
  welcomePillSeasonal: {
    backgroundColor: theme.colors.cream,
  },
  welcomePill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginBottom: theme.spacing.md,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2.5, height: 2.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2.5px 2.5px 0px #1F1F1F',
          cursor: 'default',
        } as any)
      : {}),
  },
  welcomePillEntrance: {
    ...(Platform.OS === 'web'
      ? ({
          animationKeyframes: 'heroPillDropIn',
          animationDuration: '580ms',
          animationTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          animationDelay: '40ms',
          animationFillMode: 'both',
        } as any)
      : {}),
  },
  welcomePillText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 1,
  },
  welcomePillTextMobile: {
    fontSize: 11,
    letterSpacing: 0.7,
  },
  logoContainer: {
    marginBottom: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  logoEntrance: {
    ...(Platform.OS === 'web'
      ? ({
          animationKeyframes: 'heroLogoPopIn',
          animationDuration: '850ms',
          animationTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          animationDelay: '80ms',
          animationFillMode: 'both',
        } as any)
      : {}),
  },
  logoFloat: {
    ...(Platform.OS === 'web'
      ? ({
          animationKeyframes: 'heroLogoFloat',
          animationDuration: '4000ms',
          animationTimingFunction: 'ease-in-out',
          animationDelay: '950ms',
          animationIterationCount: 'infinite',
        } as any)
      : {}),
  },
  description: {
    fontSize: 17,
    color: '#4B5563',
    textAlign: 'center',
    marginBottom: 36,
    lineHeight: 26,
    maxWidth: 680,
  },
  descriptionMobile: {
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 320,
    marginBottom: 24,
    paddingHorizontal: theme.spacing.xs,
  },
  descriptionEntrance: {
    ...(Platform.OS === 'web'
      ? ({
          animationKeyframes: 'heroTextSlideUp',
          animationDuration: '720ms',
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationDelay: '280ms',
          animationFillMode: 'both',
        } as any)
      : {}),
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    width: '100%',
    flexWrap: 'wrap',
  },
  buttonGroupMobile: {
    flexDirection: 'column',
    flexWrap: 'nowrap',
    justifyContent: 'center',
    alignItems: 'center',
    alignContent: 'center',
    alignSelf: 'center',
    width: '100%',
    gap: 12,
  },
  heroCtaMobile: {
    alignSelf: 'center',
  },
  buttonGroupEntrance: {
    ...(Platform.OS === 'web'
      ? ({
          animationKeyframes: 'heroButtonPunchIn',
          animationDuration: '760ms',
          animationTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          animationDelay: '440ms',
          animationFillMode: 'both',
        } as any)
      : {}),
  },

  // Molde fiel ao botão "Doe um Café" do Footer:
  // Fundo azul oficial #1349EB, borda de 2px, sombra sólida neo-brutalista 4px 4px,
  // e animação tátil de "empurrar o botão" (translate 3px 3px no pressed).
  primaryButton: {
    backgroundColor: theme.colors.primary, // #1349EB original
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingVertical: 14,
    paddingHorizontal: 64,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '4px 4px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease, background-color 0.18s ease',
        } as any)
      : {}),
  },
  primaryButtonHovered: {
    backgroundColor: '#1E56F5',
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateY(-3px) scale(1.025)',
          boxShadow: '6.5px 6.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  primaryButtonPressed: {
    shadowOffset: { width: 1, height: 1 },
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translate(3px, 3px)',
          boxShadow: '1px 1px 0px #1F1F1F',
        } as any)
      : {}),
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '4px 4px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease, background-color 0.18s ease',
        } as any)
      : {}),
  },
  secondaryButtonMobile: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  secondaryButtonHovered: {
    backgroundColor: '#FAF9F5',
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateY(-3px) scale(1.025)',
          boxShadow: '6.5px 6.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  secondaryButtonPressed: {
    shadowOffset: { width: 1, height: 1 },
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translate(3px, 3px)',
          boxShadow: '1px 1px 0px #1F1F1F',
        } as any)
      : {}),
  },
  primaryButtonMobile: {
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 13,
  },
  arrowIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'web'
      ? ({
          transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)',
        } as any)
      : {}),
  },
  arrowIconHovered: {
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateY(3px)',
        } as any)
      : {}),
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  primaryButtonTextMobile: {
    fontSize: 13,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  secondaryButtonTextMobile: {
    fontSize: 12.5,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    gap: 16,
    flexWrap: 'wrap',
  },
  trustMobileSingle: {
    marginTop: 20,
    minHeight: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  trustMobileText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#4B5563',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  trustRowEntrance: {
    ...(Platform.OS === 'web'
      ? ({
          animationKeyframes: 'heroTrustFadeUp',
          animationDuration: '650ms',
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationDelay: '580ms',
          animationFillMode: 'both',
        } as any)
      : {}),
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trustItemHoverable: {
    ...(Platform.OS === 'web'
      ? ({
          transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)',
          cursor: 'default',
        } as any)
      : {}),
  },
  trustItemDot: {
    fontSize: 12,
  },
  trustItemText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
  },
  trustDivider: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
  },
});
