import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Award,
  CheckCircle2,
  Clock,
  LogIn,
  Timer,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import type { ResumoProgressoFluxo } from '../../../components/fluxograma/FluxogramaHelpers';
import { theme } from '../../../constants/theme';
import type { FluxogramaCurso } from '../../../services/api';
import { sombra } from '../../materia/estilos';

export interface ProgressoPrazosSectionProps {
  fluxo: FluxogramaCurso;
  progresso: ResumoProgressoFluxo;
  autenticado: boolean;
  ehCursoDoUsuario: boolean;
  salvandoCurso: boolean;
  onDefinirMeuCurso: () => void;
  onNavigateLogin?: () => void;
}

function pct(parte: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((parte / total) * 100);
}

function formatarAnos(semestres: number): string {
  if (!semestres || semestres <= 0) return '—';
  const anos = semestres / 2;
  return `~${Number.isInteger(anos) ? anos : anos.toFixed(1).replace('.', ',')} anos`;
}

export function ProgressoPrazosSection({
  fluxo,
  progresso,
  autenticado,
  ehCursoDoUsuario,
  salvandoCurso,
  onDefinirMeuCurso,
  onNavigateLogin,
}: ProgressoPrazosSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isTwoCol = width >= 920;

  const { curso } = fluxo;
  const chObrig = Math.max(0, curso.ch_obrigatoria || 0);
  const chOpt = Math.max(0, curso.ch_optativa_minima || 0);
  const chComp = Math.max(0, curso.ch_complementar_minima || 0);
  const chSoma = chObrig + chOpt + chComp;
  const chBase = chSoma > 0 ? chSoma : Math.max(1, curso.ch_total_minima || 1);

  return (
    <View nativeID="curso-prazos-progresso" style={styles.faixa}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <View style={styles.headerSecao}>
          <View style={styles.kickerRow}>
            <View style={styles.kickerBadge}>
              <Text style={styles.kickerTxt}>03</Text>
            </View>
            <Text style={styles.kickerLabel}>PRAZOS & PROGRESSO</Text>
          </View>
          <Text style={[styles.tituloSecao, isMobile && styles.tituloSecaoMobile]}>
            Prazos de conclusão e seu progresso
          </Text>
        </View>

        <View style={[styles.grid, isTwoCol && styles.gridTwoCol]}>
          {/* Coluna Esquerda: Carga Horária + Linha do Tempo */}
          <View style={[styles.colEsq, isTwoCol && styles.colHalf]}>
            <View style={styles.card}>
              <View style={styles.cardTopo}>
                <View style={[styles.cardIconBox, { backgroundColor: theme.colors.warning }]}>
                  <Clock size={16} color={theme.colors.dark} strokeWidth={2.5} />
                </View>
                <View style={styles.cardTituloWrap}>
                  <Text style={styles.cardTitulo}>Distribuição da Carga Horária</Text>
                  <Text style={styles.cardSub}>
                    Total mínimo exigido: {curso.ch_total_minima || chSoma}h
                  </Text>
                </View>
              </View>

              <View style={styles.barraSegmentada}>
                {chObrig > 0 ? <View style={[styles.segObrig, { flex: chObrig }]} /> : null}
                {chOpt > 0 ? <View style={[styles.segOpt, { flex: chOpt }]} /> : null}
                {chComp > 0 ? <View style={[styles.segComp, { flex: chComp }]} /> : null}
                {chSoma === 0 ? <View style={styles.segVazio} /> : null}
              </View>

              <View style={styles.legendaStack}>
                <View style={styles.legendaLinha}>
                  <View style={styles.legendaEsq}>
                    <View style={[styles.dot, { backgroundColor: theme.colors.secondary }]} />
                    <Text style={styles.legendaNome}>Obrigatórias</Text>
                  </View>
                  <Text style={styles.legendaValor}>
                    {chObrig}h ({pct(chObrig, chBase)}%)
                  </Text>
                </View>

                <View style={styles.legendaLinha}>
                  <View style={styles.legendaEsq}>
                    <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} />
                    <Text style={styles.legendaNome}>Optativas</Text>
                  </View>
                  <Text style={styles.legendaValor}>
                    {chOpt}h ({pct(chOpt, chBase)}%)
                  </Text>
                </View>

                {chComp > 0 ? (
                  <View style={styles.legendaLinha}>
                    <View style={styles.legendaEsq}>
                      <View style={[styles.dot, { backgroundColor: theme.colors.warning }]} />
                      <Text style={styles.legendaNome}>Complementares</Text>
                    </View>
                    <Text style={styles.legendaValor}>
                      {chComp}h ({pct(chComp, chBase)}%)
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardTopo}>
                <View style={[styles.cardIconBox, { backgroundColor: '#DBEAFE' }]}>
                  <Timer size={16} color={theme.colors.primary} strokeWidth={2.5} />
                </View>
                <View style={styles.cardTituloWrap}>
                  <Text style={styles.cardTitulo}>Linha do Tempo de Prazos</Text>
                  <Text style={styles.cardSub}>Duração em semestres e estimativa em anos</Text>
                </View>
              </View>

              <View style={styles.timelineWrap}>
                <View style={[styles.timelineLinhaFundo, isMobile && styles.timelineLinhaMobile]} />
                <View style={styles.timelineMarcos}>
                  <View style={styles.marco}>
                    <View style={[styles.marcoDot, isMobile && styles.marcoDotMobile]}>
                      <Text style={[styles.marcoNumero, isMobile && styles.marcoNumeroMobile]}>
                        {curso.prazo_minimo || '—'}
                      </Text>
                    </View>
                    <Text style={styles.marcoTag}>MÍNIMO</Text>
                    <Text style={styles.marcoAnos}>{formatarAnos(curso.prazo_minimo)}</Text>
                  </View>

                  <View style={styles.marco}>
                    <View style={[styles.marcoDot, styles.marcoDotIdeal, isMobile && styles.marcoDotMobile]}>
                      <Text style={[styles.marcoNumero, styles.marcoNumeroIdeal, isMobile && styles.marcoNumeroMobile]}>
                        {curso.prazo_medio || '—'}
                      </Text>
                    </View>
                    <Text style={styles.marcoTag}>IDEAL / MÉDIO</Text>
                    <Text style={styles.marcoAnos}>{formatarAnos(curso.prazo_medio)}</Text>
                  </View>

                  <View style={styles.marco}>
                    <View style={[styles.marcoDot, styles.marcoDotMax, isMobile && styles.marcoDotMobile]}>
                      <Text style={[styles.marcoNumero, isMobile && styles.marcoNumeroMobile]}>
                        {curso.prazo_maximo || '—'}
                      </Text>
                    </View>
                    <Text style={styles.marcoTag}>MÁXIMO</Text>
                    <Text style={styles.marcoAnos}>{formatarAnos(curso.prazo_maximo)}</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Coluna Direita: Seu Progresso no Curso */}
          <View style={[styles.card, styles.cardProgresso, isTwoCol && styles.colHalf]}>
            <View style={styles.cardTopo}>
              <View style={[styles.cardIconBox, { backgroundColor: theme.colors.secondary }]}>
                <Award size={16} color={theme.colors.white} strokeWidth={2.5} />
              </View>
              <View style={styles.cardTituloWrap}>
                <Text style={styles.cardTitulo}>Seu Progresso no Curso</Text>
                <Text style={styles.cardSub}>
                  {autenticado
                    ? 'Calculado pelas suas matérias avaliadas e concluídas'
                    : 'Conecte sua conta para acompanhar sua integralização'}
                </Text>
              </View>
            </View>

            {autenticado ? (
              <View style={styles.progressoBody}>
                <View style={styles.pctDestaqueWrap}>
                  <Text style={styles.pctDestaque}>{progresso.percentualObrig}%</Text>
                  <Text style={styles.pctDestaqueSub}>das obrigatórias concluídas</Text>
                </View>

                <View style={styles.progressoTrilho}>
                  <View
                    style={[
                      styles.progressoFill,
                      { width: `${Math.min(100, Math.max(0, progresso.percentualObrig))}%` },
                    ]}
                  />
                </View>

                <View style={styles.progressoMiniStats}>
                  <View style={styles.miniStatBox}>
                    <Text style={styles.miniStatVal}>
                      {progresso.obrigFeitas}/{progresso.obrigTotal}
                    </Text>
                    <Text style={styles.miniStatLbl}>Obrigatórias</Text>
                  </View>
                  <View style={styles.miniStatBox}>
                    <Text style={styles.miniStatVal}>{progresso.creditosObrigFeitos}</Text>
                    <Text style={styles.miniStatLbl}>Cr. obrigatórios</Text>
                  </View>
                  <View style={styles.miniStatBox}>
                    <Text style={styles.miniStatVal}>{progresso.optFeitas}</Text>
                    <Text style={styles.miniStatLbl}>Optativas feitas</Text>
                  </View>
                </View>

                {ehCursoDoUsuario ? (
                  <View style={styles.badgeMeuCurso}>
                    <CheckCircle2 size={15} color={theme.colors.secondary} strokeWidth={2.7} />
                    <Text style={styles.badgeMeuCursoTxt}>
                      ESTE É O SEU CURSO NO PERFIL
                    </Text>
                  </View>
                ) : (
                  <CartoonButton
                    variant="secondary"
                    size="md"
                    loading={salvandoCurso}
                    onPress={onDefinirMeuCurso}
                  >
                    Definir como meu curso
                  </CartoonButton>
                )}
              </View>
            ) : (
              <View style={styles.deslogadoBody}>
                <Text style={styles.deslogadoTxt}>
                  Marque as disciplinas que você já cursou ou avaliou para ver sua porcentagem
                  de conclusão, créditos faltantes e quais matérias já estão liberadas na sua
                  matriz curricular.
                </Text>
                <CartoonButton
                  variant="dark"
                  size="md"
                  leftIcon={<LogIn size={15} color={theme.colors.white} strokeWidth={2.5} />}
                  onPress={onNavigateLogin}
                >
                  Entrar para acompanhar
                </CartoonButton>
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    width: '100%',
    backgroundColor: theme.colors.secondary,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 50,
    gap: 24,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 34,
    gap: 18,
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
  tituloSecao: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.white,
  },
  tituloSecaoMobile: {
    fontSize: 23,
  },
  grid: {
    gap: 18,
  },
  gridTwoCol: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 20,
  },
  colEsq: {
    gap: 18,
  },
  colHalf: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 22,
    gap: 16,
    ...sombra(4),
  },
  cardProgresso: {
    justifyContent: 'space-between',
  },
  cardTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardIconBox: {
    width: 34,
    height: 34,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardTituloWrap: {
    flex: 1,
    minWidth: 0,
  },
  cardTitulo: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  cardSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  barraSegmentada: {
    height: 18,
    width: '100%',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  segObrig: {
    backgroundColor: theme.colors.secondary,
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.dark,
  },
  segOpt: {
    backgroundColor: theme.colors.primary,
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.dark,
  },
  segComp: {
    backgroundColor: theme.colors.warning,
  },
  segVazio: {
    flex: 1,
    backgroundColor: '#D1D5DB',
  },
  legendaStack: {
    gap: 8,
  },
  legendaLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  legendaEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  legendaNome: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  legendaValor: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  timelineWrap: {
    position: 'relative',
    paddingTop: 6,
    paddingBottom: 4,
    justifyContent: 'center',
  },
  timelineLinhaFundo: {
    position: 'absolute',
    left: '14%',
    right: '14%',
    top: 32,
    height: 4,
    backgroundColor: theme.colors.dark,
  },
  timelineLinhaMobile: {
    top: 28,
  },
  timelineMarcos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  marco: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  marcoDot: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.surface.card,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(2),
  },
  marcoDotMobile: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  marcoDotIdeal: {
    backgroundColor: theme.colors.primary,
    transform: [{ scale: 1.08 }],
  },
  marcoDotMax: {
    backgroundColor: '#FEF3C7',
  },
  marcoNumero: {
    fontSize: 19,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  marcoNumeroMobile: {
    fontSize: 16,
  },
  marcoNumeroIdeal: {
    color: theme.colors.white,
  },
  marcoTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#4B5563',
    letterSpacing: 0.5,
  },
  marcoAnos: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  progressoBody: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    alignItems: 'flex-start',
  },
  pctDestaqueWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    flexWrap: 'wrap',
  },
  pctDestaque: {
    fontSize: 44,
    fontWeight: '900',
    color: theme.colors.secondary,
    letterSpacing: -1,
  },
  pctDestaqueSub: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B5563',
  },
  progressoTrilho: {
    width: '100%',
    height: 16,
    backgroundColor: '#E5E7EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressoFill: {
    height: '100%',
    backgroundColor: theme.colors.secondary,
  },
  progressoMiniStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    width: '100%',
  },
  miniStatBox: {
    flex: 1,
    minWidth: 96,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  miniStatVal: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  miniStatLbl: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  badgeMeuCurso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D1FAE5',
    borderWidth: 2,
    borderColor: theme.colors.secondary,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  badgeMeuCursoTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.5,
  },
  deslogadoBody: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    alignItems: 'flex-start',
  },
  deslogadoTxt: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    color: '#4B5563',
  },
});
