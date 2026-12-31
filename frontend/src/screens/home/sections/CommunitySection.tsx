import React, { useState } from 'react';
import { theme } from '../../../constants';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { UnbookLogo } from '../../../components/UnbookLogo';
import { useInView } from '../../../hooks/useInView';

function UserCubeIcon({ color = '#CBD5E1' }: { color?: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth="2" />
      <Path
        d="M5 20c0-3.3 3.1-5.8 7-5.8s7 2.5 7 5.8"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

interface SourceCube {
  bg: string;
  fg: string;
  label: string;
  fonte: string;
  detalhe: string;
  tipo: 'fb' | 'wa' | 'sigaa' | 'legacy' | 'sheets';
}

function SourceIcon({ tipo, color }: { tipo: SourceCube['tipo']; color: string }) {
  if (tipo === 'fb') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M15 3h-3a4 4 0 0 0-4 4v3H5v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3V3z"
          fill={color}
        />
      </Svg>
    );
  }
  if (tipo === 'wa') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M20 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.2A8.5 8.5 0 1 1 20 11.5z"
          stroke={color}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <Path d="M8.5 11.5h7M8.5 8.5h4" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </Svg>
    );
  }
  if (tipo === 'sigaa') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path d="M12 3L2 8l10 5 10-5-10-5z" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        <Path d="M6 11v5c0 2 2.7 4 6 4s6-2 6-4v-5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      </Svg>
    );
  }
  if (tipo === 'sheets') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path d="M4 4h16v16H4z" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        <Path d="M4 10h16M10 4v16" stroke={color} strokeWidth="2" />
      </Svg>
    );
  }
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth="2.2" />
      <Path d="M12 8v4l3 2" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

const CUBOS_FONTES: Record<number, SourceCube> = {
  2: {
    bg: '#1877F2',
    fg: '#FFFFFF',
    label: 'Facebook',
    fonte: 'Grupos do Facebook UnB',
    detalhe: 'Relatos históricos extraídos via Playwright',
    tipo: 'fb',
  },
  6: {
    bg: '#25D366',
    fg: '#FFFFFF',
    label: 'WhatsApp',
    fonte: 'Grupos de WhatsApp',
    detalhe: 'Dicas e opiniões de turmas anteriores',
    tipo: 'wa',
  },
  10: {
    bg: '#FAE100',
    fg: '#1F1F1F',
    label: 'Planilhas',
    fonte: 'Planilhas da Comunidade',
    detalhe: 'Registros antigos organizados por curso',
    tipo: 'sheets',
  },
  14: {
    bg: '#1877F2',
    fg: '#FFFFFF',
    label: 'Facebook',
    fonte: 'Comunidade UnBook Legacy',
    detalhe: 'Avaliações de semestres passados',
    tipo: 'fb',
  },
  18: {
    bg: '#1349EB',
    fg: '#FFFFFF',
    label: 'SIGAA',
    fonte: 'SIGAA Oficial UnB',
    detalhe: 'Docentes, turmas e horários sincronizados',
    tipo: 'sigaa',
  },
  24: {
    bg: '#25D366',
    fg: '#FFFFFF',
    label: 'WhatsApp',
    fonte: 'Mensagens de Turmas',
    detalhe: 'Experiências reais sobre provas e listas',
    tipo: 'wa',
  },
  28: {
    bg: '#FE4141',
    fg: '#FFFFFF',
    label: 'UnBook 1.0',
    fonte: 'Formulário Histórico',
    detalhe: 'Base original migrada para o UnBook 2.0',
    tipo: 'legacy',
  },
  31: {
    bg: '#25D366',
    fg: '#FFFFFF',
    label: 'WhatsApp',
    fonte: 'Redes de Calouros',
    detalhe: 'Indicações consolidadas por matéria',
    tipo: 'wa',
  },
  35: {
    bg: '#1877F2',
    fg: '#FFFFFF',
    label: 'Facebook',
    fonte: 'Fóruns Acadêmicos',
    detalhe: 'Opiniões centralizadas com segurança',
    tipo: 'fb',
  },
  39: {
    bg: '#FAE100',
    fg: '#1F1F1F',
    label: 'Planilhas',
    fonte: 'Guias Colaborativos',
    detalhe: 'Transformados em métricas estruturadas',
    tipo: 'sheets',
  },
};

const CUBOS_FONTES_MOBILE: Record<number, SourceCube> = {
  0: {
    bg: '#1877F2',
    fg: '#FFFFFF',
    label: 'Facebook',
    fonte: 'Grupos do Facebook UnB',
    detalhe: 'Relatos históricos extraídos via Playwright',
    tipo: 'fb',
  },
  3: {
    bg: '#25D366',
    fg: '#FFFFFF',
    label: 'WhatsApp',
    fonte: 'Grupos de WhatsApp',
    detalhe: 'Dicas e opiniões de turmas anteriores',
    tipo: 'wa',
  },
  4: {
    bg: '#FAE100',
    fg: '#1F1F1F',
    label: 'Planilhas',
    fonte: 'Planilhas da Comunidade',
    detalhe: 'Registros antigos organizados por curso',
    tipo: 'sheets',
  },
  8: {
    bg: '#1349EB',
    fg: '#FFFFFF',
    label: 'SIGAA',
    fonte: 'SIGAA Oficial UnB',
    detalhe: 'Docentes, turmas e horários sincronizados',
    tipo: 'sigaa',
  },
  9: {
    bg: '#FE4141',
    fg: '#FFFFFF',
    label: 'UnBook 1.0',
    fonte: 'Formulário Histórico',
    detalhe: 'Base original migrada para o UnBook 2.0',
    tipo: 'legacy',
  },
  12: {
    bg: '#25D366',
    fg: '#FFFFFF',
    label: 'WhatsApp',
    fonte: 'Mensagens de Turmas',
    detalhe: 'Experiências reais sobre provas e listas',
    tipo: 'wa',
  },
};

const FILEIRAS_DESKTOP = [9, 11, 11, 10, 7];
const FILEIRAS_MOBILE = [4, 5, 4];

const CENTRO_DESKTOP = 20; // centro da 3ª fileira (9+11+5-1 -> 20 na grade 9+11+11)
const CENTRO_MOBILE = 6; // centro da 2ª fileira (4+2)

export function CommunitySection() {
  const { width } = useWindowDimensions();
  const [sectionRef] = useInView<View>({ threshold: 0.1 });
  const isMobile = width < 768;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const fileiras = isMobile ? FILEIRAS_MOBILE : FILEIRAS_DESKTOP;
  const centro = isMobile ? CENTRO_MOBILE : CENTRO_DESKTOP;
  const mapaFontes = isMobile ? CUBOS_FONTES_MOBILE : CUBOS_FONTES;

  const mobileCubeGap = 8;
  const mobileAvailW = Math.max(260, width - 32);
  const mobileCubeSize = Math.min(52, Math.floor((mobileAvailW - mobileCubeGap * 4 - 8) / 5));
  const mobileCenterSize = mobileCubeSize + 8;

  const infoAtiva = hoveredIdx !== null ? mapaFontes[hoveredIdx] : null;

  let globalCursor = 0;

  return (
    <View ref={sectionRef} style={[styles.section, isMobile && styles.sectionMobile]}>
      <View style={styles.container}>
        <View style={styles.headerBlock}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>A UNIÃO FAZ A APROVAÇÃO</Text>
          </View>
          <Text style={[styles.title, isMobile && styles.titleMobile]}>
            Opiniões espalhadas pelo campus.{'\n'}
            <Text style={styles.titleHighlight}>Centralizadas em uma única avaliação.</Text>
          </Text>
          <Text style={[styles.subtitle, isMobile && styles.subtitleMobile]}>
            Unificamos relatos do Facebook, WhatsApp, planilhas antigas e avaliações diretas da comunidade no UnBook.
          </Text>
        </View>

        {/* Grade orgânica com quantidade variada de cubos por fileira */}
        <View style={[styles.cubesRowsWrap, isMobile && { gap: mobileCubeGap }]}>
          {fileiras.map((qtd, rowIdx) => {
            const rowIndices = Array.from({ length: qtd }, () => globalCursor++);
            return (
              <View
                key={rowIdx}
                style={[
                  styles.cubeRow,
                  isMobile && styles.cubeRowMobile,
                  isMobile && { gap: mobileCubeGap },
                ]}
              >
                {rowIndices.map((idx) => {
                  if (idx === centro) {
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.centerUnbookCube,
                          isMobile && {
                            width: mobileCenterSize,
                            height: mobileCenterSize,
                            borderRadius: 12,
                          },
                        ]}
                      >
                        <UnbookLogo
                          width={isMobile ? Math.round(mobileCenterSize * 0.78) : 58}
                          showBadge={false}
                        />
                      </View>
                    );
                  }

                  const source = mapaFontes[idx];
                  const ativo = hoveredIdx === idx;
                  const mobileCubeDim = isMobile
                    ? {
                        width: mobileCubeSize,
                        height: mobileCubeSize,
                        borderRadius: 10,
                      }
                    : null;

                  if (!source) {
                    return (
                      <View
                        key={idx}
                        style={[styles.cube, styles.cubeEmpty, mobileCubeDim]}
                      >
                        <UserCubeIcon color="#94A3B8" />
                      </View>
                    );
                  }

                  return (
                    <Pressable
                      key={idx}
                      onPress={() => setHoveredIdx(ativo ? null : idx)}
                      onHoverIn={() => setHoveredIdx(idx)}
                      onHoverOut={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
                      style={[
                        styles.cube,
                        styles.cubeSource,
                        mobileCubeDim,
                        { backgroundColor: source.bg },
                        ativo && styles.cubeSourceActive,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`${source.fonte}: ${source.detalhe}`}
                    >
                      <SourceIcon tipo={source.tipo} color={source.fg} />
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </View>

        {/* Legenda / detalhe interativo da base selecionada */}
        <View style={styles.legendBar}>
          {infoAtiva ? (
            <View style={styles.activeInfoPill}>
              <View style={[styles.activeDot, { backgroundColor: infoAtiva.bg }]} />
              <Text style={styles.activeInfoText}>
                <Text style={{ fontWeight: '900' }}>{infoAtiva.fonte}:</Text> {infoAtiva.detalhe}
              </Text>
            </View>
          ) : (
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.activeDot, { backgroundColor: '#1877F2' }]} />
                <Text style={styles.legendText}>Facebook</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.activeDot, { backgroundColor: '#25D366' }]} />
                <Text style={styles.legendText}>WhatsApp</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.activeDot, { backgroundColor: '#FAE100' }]} />
                <Text style={styles.legendText}>Planilhas</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.activeDot, { backgroundColor: '#1349EB' }]} />
                <Text style={styles.legendText}>SIGAA</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.activeDot, { backgroundColor: '#FE4141' }]} />
                <Text style={styles.legendText}>UnBook 1.0</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
    backgroundColor: '#ffee58',
    paddingVertical: 76,
    paddingHorizontal: 24,
  },
  sectionMobile: {
    paddingVertical: 52,
    paddingHorizontal: 16,
  },
  container: {
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 28,
  },
  headerBlock: {
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    backgroundColor: '#1F1F1F',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #FFFFFF' } as object) : {}),
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#FAE100',
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: '#1F1F1F',
    textAlign: 'center',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  titleMobile: {
    fontSize: 24,
    lineHeight: 30,
  },
  titleHighlight: {
    color: '#1349EB',
  },
  subtitle: {
    fontSize: 14.5,
    color: '#272725',
    fontWeight: '600',
    textAlign: 'center',
    maxWidth: 620,
    lineHeight: 21,
  },
  subtitleMobile: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  cubesRowsWrap: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  cubeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  cubeRowMobile: {
    flexWrap: 'nowrap',
    maxWidth: '100%',
  },
  cube: {
    width: 64,
    height: 64,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  cubeEmpty: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  cubeSource: {
    borderWidth: 2,
    borderColor: '#1F1F1F',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3px 3px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'transform 0.16s ease, box-shadow 0.16s ease',
        } as object)
      : {}),
  },
  cubeSourceActive: {
    transform: [{ translateY: -5 }, { scale: 1.08 }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '5px 5px 0px #1F1F1F' } as object) : {}),
  },
  centerUnbookCube: {
    width: 78,
    height: 78,
    borderRadius: 14,
    backgroundColor: '#FCFAEC',
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  legendBar: {
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
  },
  legendText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#272725',
  },
  activeInfoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FCFAEC',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  activeInfoText: {
    fontSize: 12.5,
    color: '#1F1F1F',
  },
});
