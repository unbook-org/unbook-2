import React, { useState } from 'react';
import {
  Animated,
  Platform,
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { theme } from '../../../constants/theme';
import Svg, {
  Path,
  Rect,
  Defs,
  LinearGradient,
  Stop,
  Pattern,
  G,
  Line,
} from 'react-native-svg';
import {
  FONTE_MANUSCRITA,
  MigalhaClassPaths,
} from '../../../components/vida-universitaria';
import { BancadasPerspectiva, CorredorDegraus } from './SalaAulaPerspectiva';

interface ComoFuncionaHeroSectionProps {
  onPressExplore?: () => void;
  scrollY?: Animated.Value;
}

export function ComoFuncionaHeroSection({
  scrollY,
}: ComoFuncionaHeroSectionProps) {
  const { width, height } = useWindowDimensions();
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const [fallbackScrollY] = useState(() => new Animated.Value(0));
  const activeScrollY = scrollY ?? fallbackScrollY;

  // Altura responsiva que preenche toda a tela (hero completo)
  const sceneHeight = isMobile
    ? Math.max(Math.round(height * 0.88), 580)
    : isTablet
    ? Math.max(Math.round(height * 0.9), 680)
    : Math.max(Math.round(height * 0.94), 760);

  // Coordenadas exatas da lousa verde no SVG (viewBox 1440 x 850) após preserveAspectRatio="xMidYMid slice"
  const svgScale = Math.max(width / 1440, sceneHeight / 850);
  const cropY = (850 * svgScale - sceneHeight) / 2;
  const boardHeightPx = 230 * svgScale;
  const boardCenterPx = 193 * svgScale - cropY;

  // Garante que a lousa preencha 100% da tela no início e fique perfeitamente centralizada
  const minScaleToFill = (sceneHeight / Math.max(boardHeightPx, 1)) * 1.12;
  const initialScale = Math.max(isMobile ? 2.2 : isTablet ? 2.6 : 2.9, minScaleToFill);
  const initialTranslateY = Math.round((sceneHeight / 2 - boardCenterPx) * initialScale);

  // Distância de scroll maior para um zoom-out bem mais suave e cinematográfico
  const zoomDistance = isMobile ? 540 : isTablet ? 700 : 880;

  // Curva suave (ease-in-out) com leve pausa inicial no quadro e acomodação no final
  const inputStops = [
    0,
    zoomDistance * 0.08,
    zoomDistance * 0.22,
    zoomDistance * 0.42,
    zoomDistance * 0.62,
    zoomDistance * 0.80,
    zoomDistance * 0.93,
    zoomDistance,
  ];
  const easedProgress = [0, 0.02, 0.14, 0.38, 0.66, 0.88, 0.98, 1];

  const cameraScale = activeScrollY.interpolate({
    inputRange: inputStops,
    outputRange: easedProgress.map((p) => initialScale - (initialScale - 1) * p),
    extrapolate: 'clamp',
  });

  const cameraTranslateY = activeScrollY.interpolate({
    inputRange: inputStops,
    outputRange: easedProgress.map((p) => initialTranslateY * (1 - p)),
    extrapolate: 'clamp',
  });

  // Texto do quadro fica nítido e bem proporcionado no zoom inicial (scale 1)
  // e acompanha o quadro encolhendo suavemente até encaixar no centro da lousa
  const finalTextScale = Math.min(
    isMobile ? 0.54 : 0.5,
    (boardHeightPx * 0.76) / (isMobile ? 140 : 185)
  );
  const initialTextOffsetY = isMobile ? -28 : -44;
  const finalTextOffsetY = boardCenterPx - sceneHeight / 2 - (isMobile ? 6 : 10);

  const textScale = activeScrollY.interpolate({
    inputRange: inputStops,
    outputRange: easedProgress.map((p) => 1 - (1 - finalTextScale) * p),
    extrapolate: 'clamp',
  });

  const textTranslateY = activeScrollY.interpolate({
    inputRange: inputStops,
    outputRange: easedProgress.map(
      (p) => initialTextOffsetY + (finalTextOffsetY - initialTextOffsetY) * p
    ),
    extrapolate: 'clamp',
  });

  const pinTranslateY = activeScrollY.interpolate({
    inputRange: [0, zoomDistance],
    outputRange: [0, zoomDistance],
    extrapolate: 'clamp',
  });

  const scrollCueOpacity = activeScrollY.interpolate({
    inputRange: [0, zoomDistance * 0.22],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.sectionWrapper, { height: sceneHeight + zoomDistance }]}>
      <Animated.View
        style={[
          styles.sceneContainer,
          { height: sceneHeight },
          Platform.OS === 'web'
            ? (styles.stickyWeb as object)
            : { transform: [{ translateY: pinTranslateY }] },
        ]}
      >
        <Animated.View
          style={[
            styles.cameraLayer,
            {
              transform: [
                { translateY: cameraTranslateY },
                { scale: cameraScale },
              ],
            },
          ]}
        >
        {/* ============================================================== */}
        {/* SVG DA SALA EM PERSPECTIVA UNB - WIDESCREEN TOTAL (1440 x 850) */}
        {/* ============================================================== */}
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 1440 850"
          preserveAspectRatio="xMidYMid slice"
          style={styles.sceneSvg}
        >
          <Defs>
            {/* Padrão de tijolinhos aparentes clássicos da UnB (tons terrosos quentes + argamassa clara) */}
            <Pattern
              id="unbBrickWall"
              width="56"
              height="22"
              patternUnits="userSpaceOnUse"
            >
              <Rect width="56" height="22" fill="#CFC8BC" />
              {/* Tijolos da fiada 1 */}
              <Rect x="1" y="1.5" width="25.5" height="8.8" fill="#A9704C" rx="0.6" />
              <Rect x="28.5" y="1.5" width="26" height="8.8" fill="#B57B56" rx="0.6" />
              {/* Tijolos da fiada 2 (deslocada) */}
              <Rect x="-12" y="12.2" width="25.5" height="8.8" fill="#9E6644" rx="0.6" />
              <Rect x="15.5" y="12.2" width="26" height="8.8" fill="#B07652" rx="0.6" />
              <Rect x="43.5" y="12.2" width="25.5" height="8.8" fill="#A46B48" rx="0.6" />
            </Pattern>

            {/* Gradiente da madeira dos tampos das bancadas (Faia / Mel claro UnB) */}
            <LinearGradient id="woodTopGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#F9E2BE" />
              <Stop offset="40%" stopColor="#F0CE97" />
              <Stop offset="100%" stopColor="#E2BD82" />
            </LinearGradient>

            {/* Gradiente do chanfro frontal da madeira */}
            <LinearGradient id="woodFrontEdge" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#D8A567" />
              <Stop offset="100%" stopColor="#BE894B" />
            </LinearGradient>

            {/* Gradiente do painel frontal de modéstia (saiote sob a mesa) */}
            <LinearGradient id="modestyPanelGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#D29F6C" />
              <Stop offset="100%" stopColor="#B37F4C" />
            </LinearGradient>

            {/* Gradiente dos tubos de aço brancos icônicos da UnB */}
            <LinearGradient id="whiteTubeGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#E2E8F0" />
              <Stop offset="40%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#CBD5E1" />
            </LinearGradient>
          </Defs>

          {/* ============================================================ */}
          {/* 1. PAREDE DO FUNDO DE TIJOLINHOS UNB (SEM TETO, COMO NA FOTO) */}
          {/* ============================================================ */}
          <Rect x="140" y="0" width="1160" height="358" fill="url(#unbBrickWall)" />

          {/* Tela de projeção enrolada acima do quadro (detalhe clássico do ICC) */}
          <Rect
            x="575"
            y="0"
            width="290"
            height="48"
            fill="#F4F2EC"
            stroke="#C7C1B5"
            strokeWidth="1.8"
          />

          {/* ============================================================ */}
          {/* 2. PAREDES LATERAIS ANGULADAS EM PERSPECTIVA                 */}
          {/* ============================================================ */}
          {/* Parede lateral esquerda angulada */}
          <Path
            d="M 0 0 L 140 0 L 140 358 L 0 430 Z"
            fill="url(#unbBrickWall)"
          />
          <Path
            d="M 0 0 L 140 0 L 140 358 L 0 430 Z"
            fill="#1F1F1F"
            opacity={0.14}
          />
          <Line x1="140" y1="0" x2="140" y2="358" stroke="#5A3925" strokeWidth="2.5" />

          {/* Parede lateral direita angulada */}
          <Path
            d="M 1440 0 L 1300 0 L 1300 358 L 1440 430 Z"
            fill="url(#unbBrickWall)"
          />
          <Path
            d="M 1440 0 L 1300 0 L 1300 358 L 1440 430 Z"
            fill="#1F1F1F"
            opacity={0.14}
          />
          <Line x1="1300" y1="0" x2="1300" y2="358" stroke="#5A3925" strokeWidth="2.5" />

          {/* ============================================================ */}
          {/* 3. PISO DO ANFITEATRO COM PONTO DE FUGA E DEGRAUS DE CONCRETO */}
          {/* ============================================================ */}
          <Path
            d="M 0 430 L 140 358 L 1300 358 L 1440 430 L 1440 850 L 0 850 Z"
            fill="#E2E6E2"
          />
          {/* Rodapé / eletroduto metálico acompanhando a perspectiva das paredes */}
          <Path
            d="M 0 430 L 140 358 L 1300 358 L 1440 430"
            fill="none"
            stroke="#59625D"
            strokeWidth="3.2"
          />
          <Path
            d="M 0 416 L 140 347 L 1300 347 L 1440 416"
            fill="none"
            stroke="#8B918D"
            strokeWidth="2"
          />

          {/* Corredor central com degraus em perspectiva */}
          <CorredorDegraus />

          {/* ============================================================ */}
          {/* 3B. ELEMENTOS DE CENÁRIO DA UNB (VENTILAÇÃO, CONDUÍTES, CADEIRA) */}
          {/* ============================================================ */}
          {/* Grelhas de ventilação metálicas abaixo do quadro (foto 2) */}
          <G>
            <Rect x="235" y="330" width="145" height="22" rx="2" fill="#B8C0BC" stroke="#4D5551" strokeWidth="1.6" />
            <Line x1="245" y1="335" x2="370" y2="335" stroke="#6D7671" strokeWidth="1.4" />
            <Line x1="245" y1="341" x2="370" y2="341" stroke="#6D7671" strokeWidth="1.4" />
            <Line x1="245" y1="347" x2="370" y2="347" stroke="#6D7671" strokeWidth="1.4" />

            <Rect x="1060" y="330" width="145" height="22" rx="2" fill="#B8C0BC" stroke="#4D5551" strokeWidth="1.6" />
            <Line x1="1070" y1="335" x2="1195" y2="335" stroke="#6D7671" strokeWidth="1.4" />
            <Line x1="1070" y1="341" x2="1195" y2="341" stroke="#6D7671" strokeWidth="1.4" />
            <Line x1="1070" y1="347" x2="1195" y2="347" stroke="#6D7671" strokeWidth="1.4" />
          </G>

          {/* Eletrodutos e caixa de interruptores na parede direita (foto 2) */}
          <G>
            <Line x1="1348" y1="0" x2="1348" y2="380" stroke="#636B67" strokeWidth="4" />
            <Line x1="1364" y1="0" x2="1364" y2="388" stroke="#7A827E" strokeWidth="3.5" />
            <Rect x="1338" y="218" width="22" height="16" rx="2" fill="#8C9490" stroke="#2C1E14" strokeWidth="1.4" />
          </G>

          {/* ============================================================ */}
          {/* 4. O GRANDE QUADRO VERDE (LIMPO E CLÁSSICO)                  */}
          {/* ============================================================ */}
          {/* Caixa metálica do suporte de tela/projetor acima do quadro */}
          <Rect
            x="510"
            y="53"
            width="420"
            height="13"
            rx="3"
            fill="#475569"
            stroke="#1F1F1F"
            strokeWidth="2.2"
          />

          {/* Moldura de madeira maciça */}
          <Rect
            x="210"
            y="66"
            width="1020"
            height="254"
            rx="5"
            fill="#D4A373"
            stroke="#2C1E14"
            strokeWidth="3.4"
          />
          {/* Bisel interno de madeira */}
          <Rect
            x="219"
            y="74"
            width="1002"
            height="238"
            rx="3.5"
            fill="#C29162"
          />

          {/* Superfície da Lousa Verde Escolar */}
          <Rect
            x="223"
            y="78"
            width="994"
            height="230"
            rx="2.5"
            fill="#2E6B4F"
            stroke="#1B4332"
            strokeWidth="2.5"
          />

          {/* Calha de giz (Chalk tray) ao longo da borda inferior */}
          <Rect
            x="205"
            y="316"
            width="1030"
            height="12"
            rx="2.5"
            fill="#C29162"
            stroke="#2C1E14"
            strokeWidth="2.4"
          />
          {/* Apagador de madeira + giz na calha */}
          <Rect x="680" y="309" width="42" height="9" rx="2" fill="#8B5A2B" stroke="#2C1E14" strokeWidth="1.4" />
          <Rect x="1120" y="319" width="22" height="5" rx="1.5" fill="#FFFFFF" stroke="#2C1E14" strokeWidth="0.8" />
          <Rect x="1150" y="319" width="22" height="5" rx="1.5" fill="#FDF0A6" stroke="#2C1E14" strokeWidth="0.8" />

          {/* ============================================================ */}
          {/* 5. MESA DO PROFESSOR CENTRALIZADA + MASCOTE MIGALHA          */}
          {/* ============================================================ */}
          <G>
            {/* Cadeira do professor atrás da mesa */}
            <Rect x="698" y="346" width="44" height="24" rx="4" fill="#D4A373" stroke="#2C1E14" strokeWidth="2" />
            <Line x1="706" y1="370" x2="706" y2="416" stroke="#2C1E14" strokeWidth="2.4" />
            <Line x1="734" y1="370" x2="734" y2="416" stroke="#2C1E14" strokeWidth="2.4" />

            {/* Pernas metálicas da mesa do professor */}
            <Rect x="646" y="392" width="8" height="50" fill="#2C1E14" />
            <Rect x="786" y="392" width="8" height="50" fill="#2C1E14" />
            {/* Painel frontal da mesa */}
            <Rect x="648" y="388" width="144" height="32" fill="url(#modestyPanelGrad)" stroke="#2C1E14" strokeWidth="2.2" />
            {/* Tampo da mesa do professor */}
            <Path
              d="M 636 374 L 804 374 L 796 390 L 644 390 Z"
              fill="url(#woodTopGradient)"
              stroke="#2C1E14"
              strokeWidth="2.4"
            />
            {/* Papéis e caderno sobre a mesa do professor */}
            <Rect x="664" y="376" width="28" height="10" rx="1.5" fill="#FFFFFF" stroke="#2C1E14" strokeWidth="1.2" />
            <Rect x="748" y="376" width="22" height="10" rx="1.5" fill={theme.colors.warning} stroke="#2C1E14" strokeWidth="1.2" />
          </G>

          {/* Mascote Migalha oficial reduzido ao lado da mesa apontando para o quadro */}
          <G transform="translate(808, 306) scale(0.056)">
            <MigalhaClassPaths />
          </G>

          {/* 6. BANCADAS EM PERSPECTIVA (1 PONTO DE FUGA, COMO NAS FOTOS) */}
          <BancadasPerspectiva />
        </Svg>
        </Animated.View>

        {/* ============================================================== */}
        {/* TEXTO CENTRALIZADO NO QUADRO (NÍTIDO NO ZOOM E ACOMPANHA A LOUSA) */}
        {/* ============================================================== */}
        <Animated.View
          style={[
            styles.blackboardContentOverlay,
            {
              transform: [
                { translateY: textTranslateY },
                { scale: textScale },
              ],
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.chalkTextContainer}>
            {/* Badge superior da lousa */}
            <View style={styles.chalkBadge}>
              <Text style={styles.chalkBadgeText}>
                COMO FUNCIONA O UNBOOK
              </Text>
            </View>

            {/* Título principal */}
            <Text style={[styles.chalkTitle, isMobile && styles.chalkTitleMobile]}>
              Como o UnBook funciona{' '}
              <Text style={styles.chalkTitleHighlight}>
                por trás das telas?
              </Text>
            </Text>

            {/* Subtítulo equilibrado */}
            <Text style={[styles.chalkSubtitle, isMobile && styles.chalkSubtitleMobile]}>
              Transparência, anonimato e dados reais da UnB em um só lugar.
            </Text>
          </View>
        </Animated.View>

        {/* Indicador sutil de scroll enquanto a câmera está com zoom no quadro */}
        <Animated.View
          pointerEvents="none"
          style={[styles.scrollCueWrapper, { opacity: scrollCueOpacity }]}
        >
          <View style={styles.scrollCuePill}>
            <Text style={styles.scrollCueText}>
              Role para explorar a sala ↓
            </Text>
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    backgroundColor: theme.colors.white,
    width: '100%',
    position: 'relative',
    borderBottomWidth: 3,
    borderColor: theme.colors.dark,
  },
  sceneContainer: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: theme.colors.white,
  },
  stickyWeb: {
    position: 'sticky' as 'relative',
    top: 0,
  },
  cameraLayer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ willChange: 'transform' } as object) : {}),
  },
  scrollCueWrapper: {
    position: 'absolute',
    bottom: theme.spacing.lg,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  scrollCuePill: {
    backgroundColor: 'rgba(20, 50, 38, 0.88)',
    borderWidth: 1.5,
    borderColor: '#FDF0A6',
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
  },
  scrollCueText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.bold,
    color: '#FDF0A6',
    letterSpacing: 0.6,
  },
  sceneSvg: {
    width: '100%',
    height: '100%',
  },

  /* Conteúdo centralizado na tela no zoom inicial e acompanhando a lousa no zoom-out */
  blackboardContentOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    zIndex: 10,
    ...(Platform.OS === 'web' ? ({ willChange: 'transform' } as object) : {}),
  },
  chalkTextContainer: {
    alignItems: 'center',
    maxWidth: 640,
  },
  chalkBadge: {
    borderWidth: 1.5,
    borderColor: 'rgba(253, 240, 166, 0.85)',
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginBottom: 16,
    backgroundColor: 'rgba(20, 50, 38, 0.72)',
  },
  chalkBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FDF0A6',
    letterSpacing: 1.4,
  },
  chalkTitle: {
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 50,
    letterSpacing: -0.8,
  },
  chalkTitleMobile: {
    fontSize: 28,
    lineHeight: 34,
  },
  chalkTitleHighlight: {
    color: '#FDF0A6',
  },
  chalkSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.88)',
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 12,
    maxWidth: 460,
  },
  chalkSubtitleMobile: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  chalkHandwriting: {
    fontFamily: FONTE_MANUSCRITA,
    fontSize: 16,
    color: '#FDF0A6',
  },
});
