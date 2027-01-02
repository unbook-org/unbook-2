import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { GitBranch } from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { curvaCss } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import type { FluxogramaCurso } from '../../../services/api';
import { sombra } from '../../materia/estilos';

type MetricaSemestre = 'ch' | 'creditos' | 'materias';

const OPCOES_METRICA: { id: MetricaSemestre; label: string; sufixo: string }[] = [
  { id: 'ch', label: 'Carga (h)', sufixo: 'h' },
  { id: 'creditos', label: 'Créditos', sufixo: ' cr.' },
  { id: 'materias', label: 'Matérias', sufixo: ' mat.' },
];

const BARRA_MAX_H = 148;

interface TemaBarra {
  fill: string;
  bg: string;
  text: string;
}

function temaPorIntensidade(ratio: number, ehPico: boolean): TemaBarra {
  if (ehPico || ratio >= 0.9) {
    return { fill: '#FE4141', bg: '#FEE2E2', text: '#B91C1C' };
  }
  if (ratio >= 0.72) {
    return { fill: '#F27121', bg: '#FFEDD5', text: '#C2410C' };
  }
  if (ratio >= 0.5) {
    return { fill: '#1349EB', bg: '#DBEAFE', text: '#1D4ED8' };
  }
  return { fill: '#009A5E', bg: '#D1FAE5', text: '#047857' };
}

const LEGENDA_INTENSIDADE = [
  { cor: '#009A5E', label: 'Leve' },
  { cor: '#1349EB', label: 'Moderado' },
  { cor: '#F27121', label: 'Pesado' },
  { cor: '#FE4141', label: 'Pico' },
];

export interface RitmoSemestreSectionProps {
  fluxo: FluxogramaCurso;
  onAbrirFluxograma: () => void;
  onSelecionarSemestre?: (semestre: number) => void;
}

export function RitmoSemestreSection({
  fluxo,
  onAbrirFluxograma,
  onSelecionarSemestre,
}: RitmoSemestreSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 960;
  const reduced = useReducedMotion();

  const [metrica, setMetrica] = useState<MetricaSemestre>('ch');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const { curso, semestres } = fluxo;

  const dadosBarras = useMemo(() => {
    return semestres.map((sem) => {
      const valor =
        metrica === 'ch'
          ? sem.total_ch
          : metrica === 'creditos'
            ? sem.total_creditos
            : sem.materias.length;
      return {
        semestre: sem.semestre,
        valor,
      };
    });
  }, [semestres, metrica]);

  const maxValor = useMemo(
    () => Math.max(1, ...dadosBarras.map((d) => d.valor)),
    [dadosBarras],
  );

  const picoItem = useMemo(() => {
    if (dadosBarras.length === 0) return null;
    return dadosBarras.reduce((acc, item) => (item.valor > acc.valor ? item : acc), dadosBarras[0]);
  }, [dadosBarras]);

  const opcaoAtiva = OPCOES_METRICA.find((o) => o.id === metrica) ?? OPCOES_METRICA[0];
  const precisaScroll = semestres.length > (isMobile ? 6 : 10);

  const barrasConteudo = (
    <View style={[styles.chartBarsRow, precisaScroll && styles.chartBarsRowScroll]}>
      {dadosBarras.map((item, idx) => {
        const ehPico = picoItem !== null && item.semestre === picoItem.semestre;
        const ehHover = hoverIdx === idx;
        const ratio = item.valor / maxValor;
        const pct = Math.max(0.08, ratio);
        const tema = temaPorIntensidade(ratio, ehPico);
        const alturaFundo = Math.round(BARRA_MAX_H * (0.48 + pct * 0.52));
        const alturaCheia = Math.max(14, Math.round(BARRA_MAX_H * pct * (ehHover ? 0.96 : 0.78)));

        return (
          <Pressable
            key={item.semestre}
            onPress={() => onSelecionarSemestre?.(item.semestre)}
            onHoverIn={() => setHoverIdx(idx)}
            onHoverOut={() => setHoverIdx(null)}
            accessibilityRole="button"
            accessibilityLabel={`Ver matérias do ${item.semestre}º semestre (${item.valor}${opcaoAtiva.sufixo})`}
            {...(Platform.OS === 'web'
              ? ({
                  onMouseEnter: () => setHoverIdx(idx),
                  onMouseLeave: () => setHoverIdx(null),
                } as object)
              : {})}
            style={({ pressed }) => [
              styles.barCol,
              precisaScroll && styles.barColFixed,
              pressed && styles.barColPressed,
            ]}
          >
            <View style={styles.barValueSlot}>
              {ehHover || ehPico ? (
                <Text style={[styles.barValueTxt, { color: tema.text }]}>
                  {item.valor}
                  {metrica === 'ch' ? 'h' : ''}
                </Text>
              ) : null}
            </View>

            <View style={styles.barTrackArea}>
              <View
                style={[
                  styles.barBg,
                  { height: alturaFundo, backgroundColor: tema.bg },
                  ehHover && !reduced && styles.barBgHover,
                  Platform.OS === 'web' && !reduced
                    ? ({
                        transitionProperty: 'height, transform',
                        transitionDuration: '240ms',
                        transitionTimingFunction: curvaCss.saida,
                      } as object)
                    : null,
                ]}
              >
                <View
                  style={[
                    styles.barFill,
                    {
                      height: Math.min(alturaFundo, alturaCheia),
                      backgroundColor: tema.fill,
                    },
                    Platform.OS === 'web' && !reduced
                      ? ({
                          transitionProperty: 'height, background-color',
                          transitionDuration: '240ms',
                          transitionTimingFunction: curvaCss.saida,
                        } as object)
                      : null,
                  ]}
                />
              </View>
            </View>

            <Text style={[styles.barSemLabel, (ehPico || ehHover) && styles.barSemLabelAtivo]}>
              {item.semestre}º
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View nativeID="curso-ritmo" style={styles.faixa}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <View style={[styles.split, isDesktop && styles.splitDesktop]}>
          {/* Coluna Esquerda: Card branco interativo inspirado no anexo */}
          <View style={[styles.chartCard, isDesktop && styles.chartCardDesktop]}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitulo}>
                Ritmo por semestre em {curso.nome}
              </Text>
              <Text style={styles.chartMeta}>
                Matriz {curso.codigo} · {semestres.length} períodos regulares
              </Text>
              {picoItem ? (
                <Text style={styles.chartPico}>
                  ● Pico no {picoItem.semestre}º sem: {picoItem.valor}
                  {opcaoAtiva.sufixo}
                </Text>
              ) : null}
              <View style={styles.intensidadeRow}>
                {LEGENDA_INTENSIDADE.map((item) => (
                  <View key={item.label} style={styles.intensidadeItem}>
                    <View style={[styles.intensidadeDot, { backgroundColor: item.cor }]} />
                    <Text style={styles.intensidadeTxt}>{item.label}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.chartDicaClique}>
                Clique em um semestre para ir direto às matérias
              </Text>
            </View>

            {semestres.length === 0 ? (
              <View style={styles.chartEmpty}>
                <Text style={styles.chartEmptyTxt}>
                  Sem semestres regulares cadastrados para exibir o gráfico.
                </Text>
              </View>
            ) : precisaScroll ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chartScrollContent}
              >
                {barrasConteudo}
              </ScrollView>
            ) : (
              barrasConteudo
            )}

            {/* 3 botões de alternância na base do card */}
            <View style={styles.toggleRow}>
              {OPCOES_METRICA.map((op) => {
                const ativo = metrica === op.id;
                return (
                  <Pressable
                    key={op.id}
                    onPress={() => setMetrica(op.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: ativo }}
                    style={({ pressed }) => [
                      styles.toggleBtn,
                      ativo && styles.toggleBtnAtivo,
                      pressed && styles.toggleBtnPress,
                    ]}
                  >
                    <Text style={[styles.toggleTxt, ativo && styles.toggleTxtAtivo]}>
                      {op.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Coluna Direita: Narrativa editorial + CTA + 3 KPIs grandes */}
          <View style={styles.narrativeCol}>
            <View style={styles.kickerRow}>
              <View style={styles.kickerBadge}>
                <Text style={styles.kickerTxt}>01</Text>
              </View>
              <Text style={styles.kickerLabel}>RITMO DA GRADUAÇÃO</Text>
            </View>

            <Text style={[styles.titulo, isMobile && styles.tituloMobile]}>
              Descubra o ritmo do seu curso semestre a semestre
            </Text>

            <Text style={styles.desc}>
              Compare a carga horária, os créditos e a quantidade de disciplinas ao longo de
              toda a matriz curricular para planejar semestres equilibrados antes da matrícula.
            </Text>

            <View style={styles.ctaWrap}>
              <CartoonButton
                variant="dark"
                size="lg"
                fullWidth={isMobile}
                leftIcon={<GitBranch size={16} color={theme.colors.white} strokeWidth={2.6} />}
                showSlideArrow
                onPress={onAbrirFluxograma}
              >
                Explorar Fluxograma
              </CartoonButton>
            </View>

            <View style={[styles.kpisRow, isMobile && styles.kpisRowMobile]}>
              <View style={styles.kpiItem}>
                <Text style={[styles.kpiValor, isMobile && styles.kpiValorMobile]}>
                  {curso.ch_total_minima || 0}h
                </Text>
                <Text style={styles.kpiLabel}>Carga mínima</Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={[styles.kpiValor, isMobile && styles.kpiValorMobile]}>
                  {curso.total_obrigatorias}
                </Text>
                <Text style={styles.kpiLabel}>Obrigatórias</Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={[styles.kpiValor, isMobile && styles.kpiValorMobile]}>
                  {curso.total_optativas}
                </Text>
                <Text style={styles.kpiLabel}>Optativas</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    width: '100%',
    backgroundColor: theme.colors.primary,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 52,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 36,
  },
  split: {
    gap: 32,
  },
  splitDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 48,
  },
  chartCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 24,
    gap: 18,
    ...sombra(5),
  },
  chartCardDesktop: {
    flex: 1.05,
    minWidth: 0,
  },
  chartHeader: {
    gap: 4,
  },
  chartTitulo: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  chartMeta: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  chartPico: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B91C1C',
    marginTop: 2,
  },
  intensidadeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  intensidadeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  intensidadeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.dark,
  },
  intensidadeTxt: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4B5563',
  },
  chartDicaClique: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    fontStyle: 'italic',
  },
  chartScrollContent: {
    paddingHorizontal: 4,
  },
  chartBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 4,
  },
  chartBarsRowScroll: {
    justifyContent: 'flex-start',
  },
  barCol: {
    flex: 1,
    minWidth: 26,
    alignItems: 'center',
    gap: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  barColFixed: {
    flexGrow: 0,
    width: 42,
  },
  barColPressed: {
    transform: [{ scale: 0.96 }],
  },
  barValueSlot: {
    height: 16,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barValueTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: '#4B5563',
  },
  barTrackArea: {
    height: BARRA_MAX_H,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barBg: {
    width: '82%',
    maxWidth: 42,
    backgroundColor: '#DBEAFE',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barBgHover: {
    transform: [{ translateY: -3 }],
  },
  barFill: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  barSemLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  barSemLabelAtivo: {
    color: theme.colors.dark,
    fontWeight: '900',
  },
  chartEmpty: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F5',
    borderRadius: 6,
    padding: 16,
  },
  chartEmptyTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  toggleBtn: {
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: theme.colors.white,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  toggleBtnAtivo: {
    backgroundColor: '#F3F4F6',
    borderColor: theme.colors.dark,
    borderWidth: 2,
  },
  toggleBtnPress: {
    transform: [{ scale: 0.96 }],
  },
  toggleTxt: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4B5563',
  },
  toggleTxtAtivo: {
    color: theme.colors.dark,
    fontWeight: '900',
  },
  narrativeCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 18,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kickerBadge: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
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
    color: theme.colors.white,
    letterSpacing: 1,
  },
  titulo: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '900',
    color: theme.colors.white,
  },
  tituloMobile: {
    fontSize: 28,
    lineHeight: 34,
  },
  desc: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    maxWidth: 540,
  },
  ctaWrap: {
    marginTop: 4,
    width: '100%',
    alignItems: 'flex-start',
  },
  kpisRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 28,
    marginTop: 8,
    paddingTop: 18,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(255, 255, 255, 0.28)',
    width: '100%',
  },
  kpisRowMobile: {
    gap: 18,
  },
  kpiItem: {
    gap: 2,
    minWidth: 82,
  },
  kpiValor: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: -0.5,
  },
  kpiValorMobile: {
    fontSize: 24,
  },
  kpiLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.85)',
  },
});
