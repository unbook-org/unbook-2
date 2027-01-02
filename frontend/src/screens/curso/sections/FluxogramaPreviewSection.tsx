import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import {
  CheckCircle2,
  GitBranch,
  Maximize2,
  Move,
  Sparkles,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { curvaCss } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import type { FluxogramaCurso } from '../../../services/api';
import { temaLivroPorIndice } from '../../catalogo/catalogoData';
import { sombra } from '../../materia/estilos';

export interface FluxogramaPreviewSectionProps {
  fluxo: FluxogramaCurso;
  onAbrirFluxograma: () => void;
}

export function FluxogramaPreviewSection({
  fluxo,
  onAbrirFluxograma,
}: FluxogramaPreviewSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 960;
  const reduced = useReducedMotion();
  const [hoverPreview, setHoverPreview] = useState(false);

  const colunasPreview = fluxo.semestres.slice(0, isMobile ? 3 : 4);

  return (
    <View nativeID="curso-fluxograma-preview" style={styles.faixa}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <View style={styles.headerSecao}>
          <View style={styles.kickerRow}>
            <View style={styles.kickerBadge}>
              <Text style={styles.kickerTxt}>05</Text>
            </View>
            <Text style={styles.kickerLabel}>FLUXOGRAMA INTERATIVO</Text>
          </View>
        </View>

        <View style={[styles.destaqueCard, isDesktop && styles.destaqueCardDesktop]}>
          {/* Coluna esquerda: texto + bullets + CTA */}
          <View style={styles.colunaTexto}>
            <View style={styles.badgeMapa}>
              <GitBranch size={13} color={theme.colors.white} strokeWidth={2.7} />
              <Text style={styles.badgeMapaTxt}>MAPA DE DEPENDÊNCIAS</Text>
            </View>

            <Text style={[styles.titulo, isMobile && styles.tituloMobile]}>
              Explore o fluxograma completo do curso
            </Text>

            <Text style={styles.desc}>
              Visualize todas as disciplinas obrigatórias e optativas conectadas pelos seus
              pré-requisitos em uma tela ampla, interativa e feita para planejar sua graduação.
            </Text>

            <View style={styles.bullets}>
              <View style={styles.bulletRow}>
                <Move size={15} color={theme.colors.primary} strokeWidth={2.6} />
                <Text style={styles.bulletTxt}>Arraste e dê zoom livre por toda a matriz</Text>
              </View>
              <View style={styles.bulletRow}>
                <Sparkles size={15} color="#F27121" strokeWidth={2.6} />
                <Text style={styles.bulletTxt}>Destaque automático de pré-requisitos e desbloqueios</Text>
              </View>
              <View style={styles.bulletRow}>
                <CheckCircle2 size={15} color={theme.colors.secondary} strokeWidth={2.6} />
                <Text style={styles.bulletTxt}>Acompanhe matérias cursadas e optativas liberadas</Text>
              </View>
            </View>

            <View style={styles.ctaWrap}>
              <CartoonButton
                variant="primary"
                size="lg"
                fullWidth={isMobile}
                leftIcon={<Maximize2 size={16} color={theme.colors.white} strokeWidth={2.6} />}
                showSlideArrow
                onPress={onAbrirFluxograma}
              >
                ABRIR FLUXOGRAMA INTERATIVO
              </CartoonButton>
            </View>
          </View>

          {/* Coluna direita: mini-preview visual clicável */}
          <Pressable
            onPress={onAbrirFluxograma}
            onHoverIn={() => setHoverPreview(true)}
            onHoverOut={() => setHoverPreview(false)}
            {...(Platform.OS === 'web'
              ? ({
                  onMouseEnter: () => setHoverPreview(true),
                  onMouseLeave: () => setHoverPreview(false),
                } as object)
              : {})}
            accessibilityRole="button"
            accessibilityLabel="Expandir fluxograma completo em tela cheia"
            style={({ pressed }) => [
              styles.previewCanvas,
              hoverPreview && !reduced && styles.previewCanvasHover,
              pressed && styles.previewCanvasPress,
              Platform.OS === 'web' && !reduced
                ? ({
                    transitionProperty: 'transform, border-color',
                    transitionDuration: '200ms',
                    transitionTimingFunction: curvaCss.saida,
                  } as object)
                : null,
            ]}
          >
            {/* Grade quadriculada sutil no fundo */}
            <View style={styles.previewGridBg} pointerEvents="none">
              <Svg width="100%" height="100%" viewBox="0 0 400 260" preserveAspectRatio="none">
                {[40, 80, 120, 160, 200, 240, 280, 320, 360].map((x) => (
                  <Line key={`v-${x}`} x1={x} y1={0} x2={x} y2={260} stroke="rgba(31,31,31,0.06)" strokeWidth={1} />
                ))}
                {[40, 80, 120, 160, 200, 240].map((y) => (
                  <Line key={`h-${y}`} x1={0} y1={y} x2={400} y2={y} stroke="rgba(31,31,31,0.06)" strokeWidth={1} />
                ))}
                {/* Linhas conectoras estilizadas entre colunas */}
                <Path d="M 88 70 C 110 70, 108 100, 122 100" stroke="#1349EB" strokeWidth={2} fill="none" strokeOpacity={0.55} />
                <Path d="M 88 122 C 110 122, 108 152, 122 152" stroke="#009A5E" strokeWidth={2} fill="none" strokeOpacity={0.55} />
                <Path d="M 192 100 C 210 100, 208 72, 224 72" stroke="#F27121" strokeWidth={2} fill="none" strokeOpacity={0.55} />
                <Path d="M 192 152 C 212 152, 212 124, 224 124" stroke="#1349EB" strokeWidth={2} fill="none" strokeOpacity={0.55} />
                <Path d="M 294 72 C 314 72, 314 100, 328 100" stroke="#009A5E" strokeWidth={2} fill="none" strokeOpacity={0.55} />
                <Path d="M 294 124 C 312 124, 314 152, 328 152" stroke="#7C3AED" strokeWidth={2} fill="none" strokeOpacity={0.55} />
              </Svg>
            </View>

            <View style={styles.miniColsRow}>
              {colunasPreview.map((sem, colIdx) => {
                const cor = temaLivroPorIndice(colIdx).bg;
                return (
                  <View key={sem.semestre} style={styles.miniCol}>
                    <View style={[styles.miniColHeader, { backgroundColor: cor }]}>
                      <Text style={styles.miniColHeaderTxt}>{sem.semestre}º SEM</Text>
                    </View>
                    {sem.materias.slice(0, 4).map((mat) => (
                      <View key={mat.id || mat.codigo_materia} style={styles.miniCard}>
                        <View style={[styles.miniCardBar, { backgroundColor: cor }]} />
                        <Text style={styles.miniCardCod} numberOfLines={1}>
                          {mat.codigo_materia}
                        </Text>
                      </View>
                    ))}
                  </View>
                );
              })}
            </View>

            <View style={styles.previewOverlayBadge}>
              <Maximize2 size={12} color={theme.colors.white} strokeWidth={2.7} />
              <Text style={styles.previewOverlayTxt}>Clique para expandir em tela cheia</Text>
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    width: '100%',
    backgroundColor: theme.colors.warning,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 44,
    gap: 18,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 30,
  },
  headerSecao: {
    gap: 6,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kickerBadge: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  kickerTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.warning,
    letterSpacing: 0.6,
  },
  kickerLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 1,
  },
  destaqueCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 22,
    gap: 24,
    ...sombra(5),
  },
  destaqueCardDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 30,
    gap: 32,
  },
  colunaTexto: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 14,
  },
  badgeMapa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F27121',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeMapaTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.7,
  },
  titulo: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  tituloMobile: {
    fontSize: 22,
    lineHeight: 28,
  },
  desc: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
    color: '#4B5563',
  },
  bullets: {
    gap: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  bulletTxt: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.dark,
    flexShrink: 1,
  },
  ctaWrap: {
    marginTop: 6,
    width: '100%',
    alignItems: 'flex-start',
  },
  previewCanvas: {
    flex: 1,
    minHeight: 250,
    backgroundColor: '#FAF8F2',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 16,
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    ...sombra(3),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  previewCanvasHover: {
    transform: [{ translateY: -4 }],
    borderColor: theme.colors.primary,
  },
  previewCanvasPress: {
    transform: [{ scale: 0.99 }],
  },
  previewGridBg: {
    ...StyleSheet.absoluteFill,
  },
  miniColsRow: {
    flexDirection: 'row',
    gap: 10,
    zIndex: 2,
    justifyContent: 'center',
    paddingBottom: 24,
  },
  miniCol: {
    flex: 1,
    minWidth: 0,
    gap: 7,
  },
  miniColHeader: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingVertical: 3,
    alignItems: 'center',
  },
  miniColHeaderTxt: {
    fontSize: 9,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  miniCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniCardBar: {
    width: 4,
    height: 14,
    borderRadius: 1,
    flexShrink: 0,
  },
  miniCardCod: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.dark,
    flexShrink: 1,
  },
  previewOverlayBadge: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    zIndex: 4,
  },
  previewOverlayTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
});
