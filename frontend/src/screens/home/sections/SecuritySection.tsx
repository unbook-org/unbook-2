import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { theme } from '../../../constants';
import { useInView } from '../../../hooks/useInView';

const IMG_ANONYMOUS = require('../../../../assets/anonymous.jpeg');

function ShieldLockIcon({ color = '#009A5E' }: { color?: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
        fill={color}
        stroke="#1F1F1F"
        strokeWidth="2"
      />
      <Rect x="9" y="11" width="6" height="5" rx="1" fill="#FFFFFF" />
      <Path d="M10 11V9.5a2 2 0 1 1 4 0V11" stroke="#FFFFFF" strokeWidth="1.8" />
    </Svg>
  );
}

const PROCESSO_SEGURIDADE = [
  {
    numero: '01',
    cor: '#009A5E',
    titulo: 'Zero Identidade Pessoal',
    desc: 'Nenhum nome, e-mail institucional ou matrícula fica salvo junto ao comentário ou às notas.',
  },
  {
    numero: '02',
    cor: '#1349EB',
    titulo: 'Hash HMAC-SHA256 Unidirecional',
    desc: 'Geramos apenas um hash anônimo para evitar votos duplicados na mesma matéria, sem volta possível.',
  },
  {
    numero: '03',
    cor: '#FAE100',
    titulo: 'Sem Rastro de Dispositivo ou IP',
    desc: 'A requisição passa por sanitização no backend antes de gravar, garantindo anonimato real.',
  },
];

export function SecuritySection() {
  const { width } = useWindowDimensions();
  const [sectionRef] = useInView<View>({ threshold: 0.1 });
  const isCompact = width < 920;
  const isMobile = width < 640;
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  return (
    <View ref={sectionRef} style={[styles.section, isMobile && styles.sectionMobile]}>
      <View style={styles.container}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>ANONIMATO ZERO-KNOWLEDGE</Text>
        </View>

        <Text style={[styles.title, isCompact && styles.titleMobile]}>
          Avalie sem medo de retaliação.
        </Text>
        <Text style={[styles.subtitle, isMobile && styles.subtitleMobile]}>
          Mesmo inspecionando cada avaliação no banco, não há rosto, nome ou matrícula vinculados ao autor.
        </Text>

        <View style={[styles.splitRow, isCompact && styles.splitRowCompact]}>
          {/* Lado Esquerdo: Apenas a imagem (sem borda) */}
          <View
            style={[
              styles.imageOnlyCol,
              !isCompact && styles.imageOnlyColDesktop,
              isCompact && styles.imageOnlyColCompact,
            ]}
          >
            <Image
              source={IMG_ANONYMOUS}
              style={[styles.hackerImage, isCompact && styles.hackerImageCompact]}
              resizeMode="cover"
              accessibilityLabel="Ilustração de segurança e anonimato no UnBook"
            />
          </View>

          {/* Lado Direito: 3 cards informando o processo de seguridade */}
          <View style={[styles.stepsCol, !isCompact && styles.stepsColDesktop]}>
            {PROCESSO_SEGURIDADE.map((step, idx) => {
              const ativo = hoveredStep === idx;
              return (
                <Pressable
                  key={step.numero}
                  onHoverIn={() => setHoveredStep(idx)}
                  onHoverOut={() => setHoveredStep(null)}
                  style={[
                    styles.stepCard,
                    !isCompact && styles.stepCardDesktop,
                    ativo && styles.stepCardHover,
                  ]}
                >
                  <View style={[styles.stepBadge, { backgroundColor: step.cor }]}>
                    <ShieldLockIcon color={step.cor === '#FAE100' ? '#1F1F1F' : '#FFFFFF'} />
                  </View>
                  <View style={styles.stepTexts}>
                    <Text style={styles.stepLabel}>PASSO {step.numero}</Text>
                    <Text style={styles.stepTitle}>{step.titulo}</Text>
                    <Text style={styles.stepDesc}>{step.desc}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    paddingVertical: 76,
    paddingHorizontal: 24,
  },
  sectionMobile: {
    paddingVertical: 52,
    paddingHorizontal: 16,
  },
  container: {
    maxWidth: 1180,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: '#FAE100',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginBottom: 14,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as object) : {}),
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#1F1F1F',
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  titleMobile: {
    fontSize: 25,
    lineHeight: 31,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    maxWidth: 660,
    lineHeight: 22,
    marginBottom: 38,
  },
  subtitleMobile: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 26,
  },
  splitRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 28,
  },
  splitRowCompact: {
    flexDirection: 'column',
  },
  imageOnlyCol: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  imageOnlyColDesktop: {
    flex: 1,
    minHeight: 320,
  },
  imageOnlyColCompact: {
    width: '100%',
    height: 200,
    minHeight: 200,
  },
  hackerImage: {
    width: '100%',
    height: '100%',
    minHeight: 320,
  },
  hackerImageCompact: {
    minHeight: 200,
  },
  stepsCol: {
    gap: 14,
    justifyContent: 'space-between',
  },
  stepsColDesktop: {
    flex: 1.05,
  },
  stepCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 10,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '4px 4px 0px #1F1F1F',
          transition: 'transform 0.18s ease, box-shadow 0.18s ease',
        } as object)
      : {}),
  },
  stepCardDesktop: {
    flex: 1,
  },
  stepCardHover: {
    transform: [{ translateY: -4 }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '6px 6px 0px #1F1F1F' } as object) : {}),
  },
  stepBadge: {
    width: 46,
    height: 46,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepTexts: {
    flex: 1,
    gap: 2,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#707070',
    letterSpacing: 0.8,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  stepDesc: {
    fontSize: 13.5,
    color: '#4B5563',
    lineHeight: 19.5,
  },
});
