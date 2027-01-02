import React from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Ellipse, Path, Polygon } from 'react-native-svg';
import { ArrowDown, BookOpen } from 'lucide-react-native';
import { CartoonButton } from '../../components/CartoonButton';
import { SEMESTRE_BUSCA_ATUAL } from '../../constants/filtrosBusca';
import { curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { sombra } from '../materia/estilos';

const BCE_FUNDO = require('../../../assets/bce_fundo.jpeg');

interface LombadaHero {
  titulo: string;
  cor: string;
  textoCor: string;
  altura: number;
  largura: number;
  rotacao?: string;
}

const LOMBADAS_ESQ: LombadaHero[] = [
  { titulo: 'FÍSICA', cor: '#1F1F1F', textoCor: '#F24444', altura: 112, largura: 28 },
  { titulo: 'CÁLCULO', cor: '#CFA30D', textoCor: '#1F1F1F', altura: 92, largura: 22 },
  { titulo: 'HISTÓRIA', cor: '#334155', textoCor: '#FFFFFF', altura: 98, largura: 25 },
  { titulo: 'SAÚDE', cor: '#F24444', textoCor: '#FFFFFF', altura: 78, largura: 22 },
  { titulo: 'MAT', cor: '#009A5E', textoCor: '#FFFFFF', altura: 88, largura: 26 },
  { titulo: 'ARTES', cor: '#F5C724', textoCor: '#1F1F1F', altura: 96, largura: 22 },
  { titulo: 'FCTE', cor: '#1D5BFF', textoCor: '#FFFFFF', altura: 102, largura: 22, rotacao: '-7deg' },
];

const LOMBADAS_DIR: LombadaHero[] = [
  { titulo: 'LETRAS', cor: '#7C3AED', textoCor: '#FFFFFF', altura: 90, largura: 22 },
  { titulo: 'BIO', cor: '#0F766E', textoCor: '#FFFFFF', altura: 84, largura: 22, rotacao: '6deg' },
  { titulo: 'DIREITO', cor: '#1F1F1F', textoCor: '#F5C724', altura: 110, largura: 28 },
  { titulo: 'DESIGN', cor: '#F27121', textoCor: '#FFFFFF', altura: 94, largura: 24 },
  { titulo: 'QUÍMICA', cor: '#1D5BFF', textoCor: '#FFFFFF', altura: 102, largura: 24 },
  { titulo: 'ECON', cor: '#F24444', textoCor: '#FFFFFF', altura: 88, largura: 22 },
  { titulo: 'CIC', cor: '#009A5E', textoCor: '#FFFFFF', altura: 106, largura: 26 },
];

function VasinhoCartoon() {
  return (
    <View style={styles.vasoWrap} accessible={false}>
      <Svg width={78} height={92} viewBox="0 0 78 92">
        {/* Folhas */}
        <Path
          d="M39 54 C24 38, 12 24, 15 10 C28 18, 36 32, 39 54 Z"
          fill="#009A5E"
          stroke="#1F1F1F"
          strokeWidth="2"
        />
        <Path
          d="M39 54 C54 38, 66 24, 63 10 C50 18, 42 32, 39 54 Z"
          fill="#16A34A"
          stroke="#1F1F1F"
          strokeWidth="2"
        />
        <Path
          d="M39 54 C30 34, 30 14, 39 3 C48 14, 48 34, 39 54 Z"
          fill="#22C55E"
          stroke="#1F1F1F"
          strokeWidth="2"
        />
        <Path
          d="M38 54 C20 46, 8 40, 4 28 C18 30, 30 40, 38 54 Z"
          fill="#15803D"
          stroke="#1F1F1F"
          strokeWidth="2"
        />
        <Path
          d="M40 54 C58 46, 70 40, 74 28 C60 30, 48 40, 40 54 Z"
          fill="#009A5E"
          stroke="#1F1F1F"
          strokeWidth="2"
        />
        {/* Vaso */}
        <Polygon
          points="18,54 60,54 53,90 25,90"
          fill="#C26D2D"
          stroke="#1F1F1F"
          strokeWidth="2.2"
        />
        <Polygon
          points="14,49 64,49 62,58 16,58"
          fill="#D97D38"
          stroke="#1F1F1F"
          strokeWidth="2.2"
        />
        <Ellipse cx="39" cy="50" rx="18" ry="2.2" fill="rgba(0,0,0,0.18)" />
      </Svg>
    </View>
  );
}

function LombadaVertical({ item, idx, reduced }: { item: LombadaHero; idx: number; reduced: boolean }) {
  return (
    <View
      style={[
        styles.lombadaBase,
        {
          height: item.altura,
          width: item.largura,
          backgroundColor: item.cor,
          transform: item.rotacao ? [{ rotate: item.rotacao }] : undefined,
        },
        Platform.OS === 'web' && !reduced
          ? ({
              animationName: 'cartoonFadeUp',
              animationDuration: '360ms',
              animationTimingFunction: curvaCss.saida,
              animationFillMode: 'both',
              animationDelay: `${Math.min(idx * 35, 320)}ms`,
            } as object)
          : null,
      ]}
    >
      <View style={styles.lombadaLinhaTopo} />
      <Text
        style={[
          styles.lombadaTexto,
          { color: item.textoCor },
          Platform.OS === 'web'
            ? ({ writingMode: 'vertical-rl', textOrientation: 'mixed' } as object)
            : null,
        ]}
        numberOfLines={1}
      >
        {item.titulo}
      </Text>
      <View style={styles.lombadaLinhaBase} />
    </View>
  );
}

export interface HeroBibliotecaBceProps {
  totalCursos: number;
  onExplorar: () => void;
}

export function HeroBibliotecaBce({ totalCursos, onExplorar }: HeroBibliotecaBceProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 720;
  const isTablet = width < 1040;
  const reduced = useReducedMotion();

  const esqVisiveis = isMobile
    ? LOMBADAS_ESQ.slice(0, 3)
    : isTablet
      ? LOMBADAS_ESQ.slice(0, 5)
      : LOMBADAS_ESQ;
  const dirVisiveis = isMobile
    ? LOMBADAS_DIR.slice(-3)
    : isTablet
      ? LOMBADAS_DIR.slice(-5)
      : LOMBADAS_DIR;

  return (
    <View style={styles.heroOuter}>
      {/* Foto real da BCE com opacidade suave */}
      <Image
        source={BCE_FUNDO}
        style={styles.bgImage}
        resizeMode="cover"
        accessible={false}
      />
      <View style={styles.bgWash} pointerEvents="none" />

      {/* Conteúdo central sobre hero azul */}
      <View style={[styles.centerBlock, isMobile && styles.centerBlockMobile]}>
        <View style={styles.badge}>
          <BookOpen size={12} color={theme.colors.primary} strokeWidth={2.5} />
          <Text style={styles.badgeTxt}>
            BIBLIOTECA CENTRAL UNBOOK · {SEMESTRE_BUSCA_ATUAL}
          </Text>
        </View>

        <Text style={[styles.title, isMobile && styles.titleMobile]}>
          Encontre sua próxima{'\n'}matéria ou curso aqui.
        </Text>

        <Text style={[styles.subtitle, isMobile && styles.subtitleMobile]}>
          Explore estantes organizadas por área e campus: livros trazem disciplinas com avaliações e os cards de curso abrem o fluxograma completo dos {totalCursos || 152} cursos da UnB.
        </Text>

        <CartoonButton
          variant="white"
          size="md"
          rightIcon={<ArrowDown size={15} color={theme.colors.dark} strokeWidth={2.6} />}
          onPress={onExplorar}
        >
          Explorar prateleiras
        </CartoonButton>
      </View>

      {/* Prateleira ilustrada com livros verticais, pilha e vasinho na base do Hero */}
      <View style={styles.shelfScene}>
        <View style={styles.shelfItemsRow}>
          <View style={styles.groupSide}>
            {esqVisiveis.map((item, idx) => (
              <LombadaVertical key={`e-${item.titulo}`} item={item} idx={idx} reduced={reduced} />
            ))}
          </View>

          {!isMobile ? (
            <View style={styles.pilhaHorizontal}>
              <View style={[styles.livroDeitado, styles.livroDeitadoTop]}>
                <Text style={styles.livroDeitadoTxt}>GRADE 2027.1</Text>
              </View>
              <View style={[styles.livroDeitado, styles.livroDeitadoBase]}>
                <Text style={styles.livroDeitadoTxt}>FLUXO UNB</Text>
              </View>
            </View>
          ) : null}

          <VasinhoCartoon />

          {!isMobile ? (
            <View style={styles.livroDeitadoSimples}>
              <View style={styles.livroDeitadoVerde} />
            </View>
          ) : null}

          <View style={styles.groupSide}>
            {dirVisiveis.map((item, idx) => (
              <LombadaVertical key={`d-${item.titulo}`} item={item} idx={idx} reduced={reduced} />
            ))}
          </View>
        </View>

        <View style={styles.prateleiraMadeira}>
          <View style={styles.prateleiraMadeiraTopo} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroOuter: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    position: 'relative',
    overflow: 'hidden',
    borderBottomWidth: 3,
    borderBottomColor: theme.colors.dark,
  },
  bgImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    opacity: 0.72,
  },
  bgWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(19, 73, 235, 0.78)',
  },
  centerBlock: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 28,
    gap: 14,
    zIndex: 2,
  },
  centerBlockMobile: {
    paddingTop: 32,
    paddingBottom: 20,
    paddingHorizontal: 18,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 11,
    paddingVertical: 5,
    ...sombra(2),
  },
  badgeTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 42,
    lineHeight: 47,
    fontWeight: '900',
    color: theme.colors.white,
    textAlign: 'center',
    letterSpacing: -0.8,
  },
  titleMobile: {
    fontSize: 30,
    lineHeight: 35,
  },
  subtitle: {
    maxWidth: 540,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  subtitleMobile: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  shelfScene: {
    width: '100%',
    maxWidth: 1220,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    zIndex: 2,
  },
  shelfItemsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 8,
    marginBottom: -2,
  },
  groupSide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
  },
  lombadaBase: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },
  lombadaLinhaTopo: {
    width: '72%',
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  lombadaLinhaBase: {
    width: '72%',
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  lombadaTexto: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.7,
    maxHeight: 68,
  },
  pilhaHorizontal: {
    alignItems: 'center',
    marginHorizontal: 6,
  },
  livroDeitado: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livroDeitadoTop: {
    width: 78,
    height: 18,
    backgroundColor: theme.colors.primary,
    marginBottom: -2,
  },
  livroDeitadoBase: {
    width: 96,
    height: 22,
    backgroundColor: '#F24444',
  },
  livroDeitadoTxt: {
    fontSize: 7.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  livroDeitadoSimples: {
    marginHorizontal: 4,
  },
  livroDeitadoVerde: {
    width: 76,
    height: 17,
    backgroundColor: '#84CC16',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
  },
  vasoWrap: {
    marginBottom: -2,
    marginHorizontal: 4,
  },
  prateleiraMadeira: {
    height: 16,
    width: '100%',
    backgroundColor: '#B57B45',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    overflow: 'hidden',
    ...sombra(3),
  },
  prateleiraMadeiraTopo: {
    height: 5,
    width: '100%',
    backgroundColor: '#D49A62',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(31,31,31,0.2)',
  },
});
