import React, { useEffect, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  MapPin,
  Sparkles,
} from 'lucide-react-native';
import { curva } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';

export interface GradeHeroSectionProps {
  onPressStartBuilding: () => void;
  onPressExploreCatalog: () => void;
}

interface SemesterCardData {
  id: string;
  semestre: string;
  titulo: string;
  bg: string;
  accent: string;
  chips: string[];
  disciplinasPreview: string;
  destaqueRodape: string;
  campus: string;
  rotateDeg: string;
  offsetY: number;
  zIndex: number;
}

const DIAS_CALENDARIO = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'] as const;

const CARDS_SEMESTRES_ANTERIORES: SemesterCardData[] = [
  {
    id: '2026-2',
    semestre: '2026.2',
    titulo: 'Grade 2026.2\nEng. de Software',
    bg: '#FDE7F3',
    accent: '#9D174D',
    chips: ['Matutino', '24 Créditos', '6 Matérias'],
    disciplinasPreview: 'CIC0004 • MAT0025 • FGA0158',
    destaqueRodape: '0 choques',
    campus: 'Darcy & FGA',
    rotateDeg: '-3.5deg',
    offsetY: 16,
    zIndex: 1,
  },
  {
    id: '2026-1',
    semestre: '2026.1',
    titulo: 'Grade 2026.1\nCiência da Comp.',
    bg: '#DBEAFE',
    accent: '#1349EB',
    chips: ['Integral', '22 Créditos', '5 Matérias'],
    disciplinasPreview: 'CIC0090 • MAT0026 • EST0023',
    destaqueRodape: 'Média 4.8★',
    campus: 'Darcy Ribeiro',
    rotateDeg: '-1.8deg',
    offsetY: -8,
    zIndex: 3,
  },
  {
    id: '2025-2',
    semestre: '2025.2',
    titulo: 'Grade 2025.2\nCiclo Básico',
    bg: '#FEF3C7',
    accent: '#92400E',
    chips: ['Vespertino', '20 Créditos', '5 Matérias'],
    disciplinasPreview: 'IFD0171 • MAT0027 • CIC0007',
    destaqueRodape: 'Sexta livre',
    campus: 'ICC & PAT',
    rotateDeg: '2.2deg',
    offsetY: 10,
    zIndex: 2,
  },
  {
    id: '2025-1',
    semestre: '2025.1',
    titulo: 'Grade 2025.1\nSaúde & FCE',
    bg: '#DCFCE7',
    accent: '#009A5E',
    chips: ['Matutino', '26 Créditos', '6 Matérias'],
    disciplinasPreview: 'DSC0014 • FAR0032 • ENF0041',
    destaqueRodape: 'Sem janelas',
    campus: 'Ceilândia (FCE)',
    rotateDeg: '-2.8deg',
    offsetY: 18,
    zIndex: 1,
  },
];

function LargeCalendarBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern
            id="grade-large-calendar-grid"
            width="112"
            height="92"
            patternUnits="userSpaceOnUse"
          >
            <Path
              d="M 112 0 L 0 0 0 92"
              fill="none"
              stroke="rgba(31, 31, 31, 0.075)"
              strokeWidth="1"
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="#FAF9F5" />
        <Rect width="100%" height="100%" fill="url(#grade-large-calendar-grid)" />
      </Svg>
    </View>
  );
}

function SemesterFannedCard({
  card,
  index,
  isDesktop,
  reducedMotion,
  onPress,
}: {
  card: SemesterCardData;
  index: number;
  isDesktop: boolean;
  reducedMotion: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [enterAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      enterAnim.setValue(1);
      return;
    }
    enterAnim.setValue(0);
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 280,
      delay: index * 65,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [enterAnim, index, reducedMotion]);

  const baseTranslateY = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [reducedMotion ? 0 : 18, isDesktop ? card.offsetY : 0],
  });

  const renderCardIcon = () => {
    if (index === 0) return <Sparkles size={17} color={card.accent} strokeWidth={2.4} />;
    if (index === 2) return <BookOpen size={17} color={card.accent} strokeWidth={2.4} />;
    return <Calendar size={17} color={card.accent} strokeWidth={2.4} />;
  };

  return (
    <Animated.View
      style={[
        styles.cardOuter,
        isDesktop ? styles.cardOuterDesktop : styles.cardOuterCompact,
        isDesktop && index > 0 && styles.cardOuterOverlap,
        {
          zIndex: hovered ? 10 : card.zIndex,
          opacity: enterAnim,
          transform: [
            { translateY: baseTranslateY },
            { rotate: isDesktop && !reducedMotion ? (hovered ? '0deg' : card.rotateDeg) : '0deg' },
          ],
        },
      ]}
    >
      <Pressable
        onPress={onPress}
        onHoverIn={Platform.OS === 'web' ? () => setHovered(true) : undefined}
        onHoverOut={Platform.OS === 'web' ? () => setHovered(false) : undefined}
        accessibilityRole="button"
        accessibilityLabel={`Ver exemplo de ${card.titulo.replace('\n', ' ')}`}
        style={({ pressed }) => [
          styles.semCard,
          { backgroundColor: card.bg },
          hovered && !reducedMotion && styles.semCardHover,
          pressed && styles.semCardPress,
        ]}
      >
        <View style={styles.semCardTop}>
          <View style={styles.semIconTile}>{renderCardIcon()}</View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              setSalvo((v) => !v);
            }}
            accessibilityRole="button"
            accessibilityLabel={salvo ? 'Remover favorito' : 'Salvar grade de referência'}
            hitSlop={8}
            style={styles.bookmarkBtn}
          >
            <Bookmark
              size={18}
              color={salvo ? card.accent : theme.colors.dark}
              fill={salvo ? card.accent : 'none'}
              strokeWidth={2.2}
            />
          </Pressable>
        </View>

        <Text style={styles.semCardTitle}>{card.titulo}</Text>

        <View style={styles.semChipsRow}>
          {card.chips.map((chip) => (
            <View key={chip} style={styles.semChip}>
              <Text style={styles.semChipText}>{chip}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.semPreviewText} numberOfLines={1}>
          {card.disciplinasPreview}
        </Text>

        <View style={styles.semFooter}>
          <Text style={styles.semHighlight}>{card.destaqueRodape}</Text>
          <View style={styles.semCampusRow}>
            <MapPin size={12} color={theme.colors.dark} strokeWidth={2.3} />
            <Text style={styles.semCampusText}>{card.campus}</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function GradeHeroSection({
  onPressStartBuilding,
  onPressExploreCatalog,
}: GradeHeroSectionProps) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const isMobile = width < 640;
  const isDesktop = width >= 960;

  const [ctaHover, setCtaHover] = useState(false);
  const [secHover, setSecHover] = useState(false);
  const [headerAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      headerAnim.setValue(1);
      return;
    }
    headerAnim.setValue(0);
    Animated.timing(headerAnim, {
      toValue: 1,
      duration: 260,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [headerAnim, reducedMotion]);

  return (
    <View style={[styles.heroWrap, isMobile && styles.heroWrapMobile]}>
      {/* Fundo quadriculado grande estilo calendário */}
      <LargeCalendarBackground />

      {/* Faixa superior com dias da semana */}
      <View style={styles.calendarDaysStrip} pointerEvents="none">
        {DIAS_CALENDARIO.map((dia, idx) => (
          <View
            key={dia}
            style={[
              styles.calendarDayCell,
              idx === DIAS_CALENDARIO.length - 1 && styles.calendarDayCellLast,
            ]}
          >
            <Text style={styles.calendarDayText}>{dia}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.container, isMobile && styles.containerMobile]}>
        {/* Cabeçalho alinhado ao Design System UnBook */}
        <Animated.View
          style={[
            styles.topRow,
            !isDesktop && styles.topRowStacked,
            {
              opacity: headerAnim,
              transform: [
                {
                  translateY: headerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [reducedMotion ? 0 : 12, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.titleBlock}>
            <View style={styles.topBadge}>
              <Text style={styles.topBadgeText}>PLANEJADOR DE GRADE • 2027.1</Text>
            </View>
            <Text style={[styles.heroTitle, isMobile && styles.heroTitleMobile]}>
              {'Explore & Monte a '}
              <Text style={styles.heroTitleAccent}>Grade</Text>
              {'\nPerfeita na UnB'}
            </Text>
            <Text style={styles.heroSubtitle}>
              Compare turmas de semestres anteriores, evite choques e organize sua matrícula.
            </Text>
          </View>

          <View style={[styles.ctaBlock, isMobile && styles.ctaBlockMobile]}>
            <Pressable
              onPress={onPressStartBuilding}
              onHoverIn={Platform.OS === 'web' ? () => setCtaHover(true) : undefined}
              onHoverOut={Platform.OS === 'web' ? () => setCtaHover(false) : undefined}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryCta,
                ctaHover && !reducedMotion && styles.btnHoverLift,
                pressed && styles.btnPress,
              ]}
            >
              <Text style={styles.primaryCtaText}>MONTAR MINHA GRADE</Text>
              <ArrowRight size={16} color={theme.colors.dark} strokeWidth={2.6} />
            </Pressable>

            <Pressable
              onPress={onPressExploreCatalog}
              onHoverIn={Platform.OS === 'web' ? () => setSecHover(true) : undefined}
              onHoverOut={Platform.OS === 'web' ? () => setSecHover(false) : undefined}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondaryCta,
                secHover && !reducedMotion && styles.btnHoverLift,
                pressed && styles.btnPress,
              ]}
            >
              <Text style={styles.secondaryCtaText}>VER CATÁLOGO</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Faixa de 4 cards pastéis em leque (semestres anteriores) */}
        <View style={[styles.cardsStage, !isDesktop && styles.cardsStageCompact]}>
          {CARDS_SEMESTRES_ANTERIORES.map((card, idx) => (
            <SemesterFannedCard
              key={card.id}
              card={card}
              index={idx}
              isDesktop={isDesktop}
              reducedMotion={reducedMotion}
              onPress={onPressStartBuilding}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#FAF9F5',
    paddingTop: 68,
    paddingBottom: 60,
  },
  heroWrapMobile: {
    paddingTop: 52,
    paddingBottom: 42,
  },
  calendarDaysStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    zIndex: 2,
  },
  calendarDayCell: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: 'rgba(31, 31, 31, 0.14)',
  },
  calendarDayCellLast: {
    borderRightWidth: 0,
  },
  calendarDayText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 1.1,
    color: theme.colors.dark,
  },
  container: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 32,
    zIndex: 2,
  },
  containerMobile: {
    paddingHorizontal: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 28,
    marginBottom: 48,
  },
  topRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 20,
    marginBottom: 32,
  },
  titleBlock: {
    flexShrink: 1,
    gap: 10,
  },
  topBadge: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web' ? ({ boxShadow: '2px 2px 0px #1F1F1F' } as object) : {}),
  },
  topBadgeText: {
    color: theme.colors.white,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 42,
    lineHeight: 50,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.8,
  },
  heroTitleMobile: {
    fontSize: 28,
    lineHeight: 35,
  },
  heroTitleAccent: {
    color: theme.colors.secondary,
  },
  heroSubtitle: {
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: '500',
    color: '#4B5563',
    maxWidth: 500,
  },
  ctaBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 0,
  },
  ctaBlockMobile: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 20,
    height: 48,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 3.5, height: 3.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          boxShadow: '3.5px 3.5px 0px #1F1F1F',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '160ms',
        } as object)
      : {}),
  },
  secondaryCta: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 20,
    height: 48,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 3.5, height: 3.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          boxShadow: '3.5px 3.5px 0px #1F1F1F',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '160ms',
        } as object)
      : {}),
  },
  btnHoverLift: {
    transform: [{ translateY: -2 }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '5px 5px 0px #1F1F1F' } as object) : {}),
  },
  btnPress: {
    transform: [{ translateY: 1 }, { scale: 0.97 }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '1.5px 1.5px 0px #1F1F1F' } as object) : {}),
  },
  primaryCtaText: {
    color: theme.colors.dark,
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  secondaryCtaText: {
    color: theme.colors.dark,
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  cardsStage: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  cardsStageCompact: {
    flexWrap: 'wrap',
    gap: 14,
    paddingVertical: 4,
  },
  cardOuter: {
    position: 'relative',
  },
  cardOuterDesktop: {
    flex: 1,
    maxWidth: 300,
    minWidth: 235,
  },
  cardOuterOverlap: {
    marginLeft: -16,
  },
  cardOuterCompact: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 220,
  },
  semCard: {
    borderRadius: 4,
    paddingHorizontal: 20,
    paddingVertical: 20,
    minHeight: 242,
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          boxShadow: '5px 5px 0px #1F1F1F',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '180ms',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        } as object)
      : {}),
  },
  semCardHover: {
    transform: [{ translateY: -10 }],
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '7px 7px 0px #1F1F1F' } as object)
      : {}),
  },
  semCardPress: {
    transform: [{ scale: 0.97 }],
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F' } as object)
      : {}),
  },
  semCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  semIconTile: {
    width: 38,
    height: 38,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookmarkBtn: {
    padding: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  semCardTitle: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  semChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  semChip: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  semChipText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  semPreviewText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
    marginBottom: 14,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  semFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(31, 31, 31, 0.2)',
    paddingTop: 10,
  },
  semHighlight: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  semCampusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  semCampusText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
});
