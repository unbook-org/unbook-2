import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { CartoonButton } from '../../../components/CartoonButton';
import { theme } from '../../../constants/theme';

type FaseSimulacao = 'estavel' | 'inserindo' | 'conflito' | 'resolvido';

const DIAS_MINI = ['SEG', 'TER', 'QUA', 'QUI'];
const TURNOS_MINI = [
  { codigo: 'M12', hora: '08h' },
  { codigo: 'M34', hora: '10h' },
  { codigo: 'T23', hora: '14h' },
];

const RECURSOS_TAGS = [
  { label: 'Detector Anti-Choque', cor: theme.colors.danger },
  { label: 'Sugestão de Turma Livre', cor: theme.colors.secondary },
  { label: 'Mochila Integrada', cor: theme.colors.primary },
  { label: 'Alerta entre Prédios', cor: '#D97706' },
  { label: 'Termômetro de Peso', cor: '#7C3AED' },
  { label: 'Bloqueio de Janelas', cor: '#0F3528' },
  { label: 'Planos A, B e C', cor: theme.colors.primary },
  { label: 'Códigos p/ Matrícula', cor: theme.colors.secondary },
];

export function PreviaConflitoAnimadaSection() {
  const { width } = useWindowDimensions();
  const isMobile = width < 920;

  const [fase, setFase] = useState<FaseSimulacao>('estavel');
  const [shakeX] = useState(() => new Animated.Value(0));
  const [dropY] = useState(() => new Animated.Value(-26));
  const [dropOpacity] = useState(() => new Animated.Value(0));
  const [alertScale] = useState(() => new Animated.Value(0.95));

  const dispararTremor = useCallback(() => {
    shakeX.setValue(0);
    Animated.sequence([
      Animated.timing(shakeX, { toValue: -11, duration: 55, useNativeDriver: false }),
      Animated.timing(shakeX, { toValue: 11, duration: 55, useNativeDriver: false }),
      Animated.timing(shakeX, { toValue: -9, duration: 55, useNativeDriver: false }),
      Animated.timing(shakeX, { toValue: 9, duration: 55, useNativeDriver: false }),
      Animated.timing(shakeX, { toValue: -6, duration: 50, useNativeDriver: false }),
      Animated.timing(shakeX, { toValue: 6, duration: 50, useNativeDriver: false }),
      Animated.timing(shakeX, { toValue: -3, duration: 45, useNativeDriver: false }),
      Animated.timing(shakeX, { toValue: 0, duration: 45, useNativeDriver: false }),
    ]).start();
  }, [shakeX]);

  useEffect(() => {
    let cancelado = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const rodarCiclo = () => {
      if (cancelado) return;

      // 1. Estado inicial estável
      setFase('estavel');
      dropY.setValue(-28);
      dropOpacity.setValue(0);

      // 2. Ticket descendo da Mochila para Segunda 08h
      timers.push(
        setTimeout(() => {
          if (cancelado) return;
          setFase('inserindo');
          Animated.parallel([
            Animated.timing(dropOpacity, {
              toValue: 1,
              duration: 280,
              useNativeDriver: false,
            }),
            Animated.timing(dropY, {
              toValue: 58,
              duration: 750,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: false,
            }),
          ]).start();
        }, 1500)
      );

      // 3. Impacto -> Gera conflito, treme a grade e acende borda vermelha
      timers.push(
        setTimeout(() => {
          if (cancelado) return;
          setFase('conflito');
          dropOpacity.setValue(0);
          alertScale.setValue(0.94);
          dispararTremor();
          Animated.spring(alertScale, {
            toValue: 1,
            friction: 6,
            tension: 120,
            useNativeDriver: false,
          }).start();
        }, 2350)
      );

      // 4. Auto-sugestão realoca Física 1 para 35T23 sem choque
      timers.push(
        setTimeout(() => {
          if (cancelado) return;
          setFase('resolvido');
        }, 5400)
      );

      // Reinicia o loop
      timers.push(
        setTimeout(() => {
          if (cancelado) return;
          rodarCiclo();
        }, 8200)
      );
    };

    rodarCiclo();

    return () => {
      cancelado = true;
      timers.forEach(clearTimeout);
    };
  }, [alertScale, dispararTremor, dropOpacity, dropY]);

  const forcarConflitoManual = () => {
    setFase('conflito');
    dropOpacity.setValue(0);
    dispararTremor();
  };

  const emConflito = fase === 'conflito';
  const foiResolvido = fase === 'resolvido';

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        <View style={[styles.splitRow, isMobile && styles.splitRowMobile]}>
          {/* ============================================================ */}
          {/* COLUNA ESQUERDA: PRÉVIA ANIMADA COM TREMOR E BORDA VERMELHA  */}
          {/* ============================================================ */}
          <View style={styles.leftVisualCol}>
            {/* Bandeja Superior da Mochila */}
            <View style={styles.mochilaHeaderTray}>
              <View style={styles.trayLeftRow}>
                <View style={styles.trayIconBox}>
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                    <Rect x="4" y="6" width="16" height="14" rx="3" stroke="#FFFFFF" strokeWidth="2.2" />
                    <Path d="M9 6V4a3 3 0 0 1 6 0v2" stroke="#FFFFFF" strokeWidth="2.2" />
                  </Svg>
                </View>
                <Text style={styles.trayLabelText}>MOCHILA DE TURMAS</Text>
              </View>

              <CartoonButton
                variant="warning"
                size="xs"
                leftIcon={<RotateCcw size={13} color={theme.colors.dark} strokeWidth={2.5} />}
                onPress={forcarConflitoManual}
              >
                TESTAR CHOQUE
              </CartoonButton>
            </View>

            {/* Ticket flutuante descendo da mochila durante a fase "inserindo" */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.floatingIncomingTicket,
                {
                  opacity: dropOpacity,
                  transform: [{ translateY: dropY }],
                },
              ]}
            >
              <View style={styles.incomingCodePill}>
                <Text style={styles.incomingCodeText}>IFD0171</Text>
              </View>
              <Text style={styles.incomingNameText}>Física 1 • Turma B (24M12)</Text>
            </Animated.View>

            {/* A GRADE QUE TREME E FICA COM BORDA VERMELHA NO CONFLITO */}
            <Animated.View
              style={[
                styles.animatedScheduleCard,
                emConflito && styles.animatedScheduleCardConflict,
                foiResolvido && styles.animatedScheduleCardResolved,
                { transform: [{ translateX: shakeX }] },
              ]}
            >
              {/* Barra de Status da Grade */}
              <View
                style={[
                  styles.scheduleTopBar,
                  emConflito && styles.scheduleTopBarConflict,
                  foiResolvido && styles.scheduleTopBarResolved,
                ]}
              >
                <View style={styles.statusDotRow}>
                  <View
                    style={[
                      styles.liveStatusDot,
                      emConflito && { backgroundColor: '#FE4141' },
                      foiResolvido && { backgroundColor: '#009A5E' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.scheduleStatusText,
                      emConflito && { color: '#991B1B' },
                      foiResolvido && { color: '#065F46' },
                    ]}
                  >
                    {emConflito
                      ? 'ALERTA: CHOQUE DE HORÁRIO EM 24M12'
                      : foiResolvido
                      ? 'AUTO-AJUSTE: TURMA REALOCADA PARA 35T23'
                      : fase === 'inserindo'
                      ? 'ALOCANDO TICKET IFD0171 NA GRADE...'
                      : 'SIMULADOR ATIVO • MONITORANDO CONFLITOS'}
                  </Text>
                </View>
              </View>

              {/* Cabeçalho da Mini Grade */}
              <View style={styles.miniDaysRow}>
                <View style={styles.miniHourHeader}>
                  <Text style={styles.miniHeaderLabel}>TURNO</Text>
                </View>
                {DIAS_MINI.map((d) => (
                  <View key={d} style={styles.miniDayHeader}>
                    <Text style={styles.miniHeaderLabel}>{d}</Text>
                  </View>
                ))}
              </View>

              {/* Corpo das Células */}
              {TURNOS_MINI.map((turno, rIdx) => (
                <View
                  key={turno.codigo}
                  style={[
                    styles.miniGridRow,
                    rIdx === TURNOS_MINI.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <View style={styles.miniHourSide}>
                    <Text style={styles.miniHourText}>{turno.hora}</Text>
                    <Text style={styles.miniCodeSub}>{turno.codigo}</Text>
                  </View>

                  {DIAS_MINI.map((dia, cIdx) => {
                    // MAT0025 está em Seg(0) e Qua(2) na faixa M12(0)
                    const temCalc1 = rIdx === 0 && (cIdx === 0 || cIdx === 2);
                    // CIC0004 está em Ter(1) e Qui(3) na faixa M34(1)
                    const temApc = rIdx === 1 && (cIdx === 1 || cIdx === 3);
                    // IFD0171 gera choque em Seg(0) e Qua(2) na faixa M12(0) durante 'conflito'
                    const celulaEmChoque = emConflito && rIdx === 0 && (cIdx === 0 || cIdx === 2);
                    // IFD0171 realocado para Ter(1) e Qui(3) na faixa T23(2) durante 'resolvido'
                    const celulaRealocada = foiResolvido && rIdx === 2 && (cIdx === 1 || cIdx === 3);

                    return (
                      <View
                        key={dia}
                        style={[
                          styles.miniCell,
                          celulaEmChoque && styles.miniCellConflictBg,
                        ]}
                      >
                        {celulaEmChoque ? (
                          <View style={styles.conflictStackBox}>
                            <View style={styles.conflictPillTop}>
                              <Text style={styles.conflictPillText}>MAT0025</Text>
                            </View>
                            <View style={styles.conflictPillBottom}>
                              <Text style={styles.conflictPillText}>IFD0171 !</Text>
                            </View>
                          </View>
                        ) : (
                          <>
                            {temCalc1 && (
                              <View style={styles.slotPillBlue}>
                                <Text style={styles.slotPillBlueCode}>MAT0025</Text>
                                <Text style={styles.slotPillSub}>Cálculo 1</Text>
                              </View>
                            )}
                            {temApc && (
                              <View style={styles.slotPillDark}>
                                <Text style={styles.slotPillDarkCode}>CIC0004</Text>
                                <Text style={styles.slotPillDarkSub}>APC</Text>
                              </View>
                            )}
                            {celulaRealocada && (
                              <View style={styles.slotPillGreen}>
                                <Text style={styles.slotPillGreenCode}>IFD0171</Text>
                                <Text style={styles.slotPillGreenSub}>Turma D</Text>
                              </View>
                            )}
                          </>
                        )}
                      </View>
                    );
                  })}
                </View>
              ))}
            </Animated.View>

            {/* Card Inferior de Diagnóstico / Sugestão Automática */}
            <Animated.View
              style={[
                styles.diagnosticFooterCard,
                emConflito && styles.diagnosticFooterConflict,
                foiResolvido && styles.diagnosticFooterResolved,
                emConflito && { transform: [{ scale: alertScale }] },
              ]}
            >
              <View
                style={[
                  styles.diagBadge,
                  emConflito && { backgroundColor: '#FE4141' },
                  foiResolvido && { backgroundColor: '#009A5E' },
                ]}
              >
                <Text style={styles.diagBadgeText}>
                  {emConflito ? 'CONFLITO' : foiResolvido ? 'RESOLVIDO' : 'MONITOR'}
                </Text>
              </View>
              <Text style={styles.diagBodyText}>
                {emConflito
                  ? 'Física 1 (24M12) colide com Cálculo 1. Sugerindo Turma D livre em 35T23...'
                  : foiResolvido
                  ? 'Turma D (35T23) encaixada na Terça e Quinta às 14h sem conflitos.'
                  : 'Arraste qualquer disciplina da Mochila para validar choques instantaneamente.'}
              </Text>
            </Animated.View>
          </View>

          {/* ============================================================ */}
          {/* COLUNA DIREITA: TÍTULO + GRID DE FERRAMENTAS AVANÇADAS       */}
          {/* ============================================================ */}
          <View style={styles.rightTextCol}>
            <View style={styles.kickerRow}>
              <View style={styles.kickerRedSq} />
              <Text style={styles.kickerText}>PREVENÇÃO INTELIGENTE DE CONFLITOS</Text>
            </View>

            <Text style={[styles.title, isMobile && styles.titleMobile]}>
              Muito além de uma tabela:{'\n'}sua grade blindada contra erros
            </Text>

            <Text style={styles.description}>
              Ao puxar uma matéria da Mochila que coincide com outra aula, o calendário alerta imediatamente o choque e aponta turmas alternativas da mesma disciplina que cabem nos seus horários vagos.
            </Text>

            {/* Grid de Tags de Ferramentas (fiel à seção "Workflow Templates" do Aflow) */}
            <View style={styles.tagsWrap}>
              {RECURSOS_TAGS.map((tag) => (
                <View key={tag.label} style={styles.featureTagPill}>
                  <View style={[styles.featureTagDot, { backgroundColor: tag.cor }]} />
                  <Text style={styles.featureTagText}>{tag.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    paddingVertical: 82,
  },
  container: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 48,
  },
  splitRowMobile: {
    flexDirection: 'column-reverse',
    alignItems: 'stretch',
    gap: 32,
  },

  /* Coluna Esquerda Visual */
  leftVisualCol: {
    flex: 1.08,
    position: 'relative',
  },
  mochilaHeaderTray: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#181826',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  trayLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trayIconBox: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: '#2356F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trayLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.7,
  },
  replayBtn: {
    backgroundColor: '#334155',
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  replayBtnText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },

  /* Ticket Flutuante Animado */
  floatingIncomingTicket: {
    position: 'absolute',
    top: 46,
    left: 68,
    zIndex: 35,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FE4141',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 8,
  },
  incomingCodePill: {
    backgroundColor: '#FE4141',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  incomingCodeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  incomingNameText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#181826',
  },

  /* Card da Grade Animada */
  animatedScheduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '5px 5px 0px #1F1F1F',
          transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        } as any)
      : {}),
  },
  animatedScheduleCardConflict: {
    borderColor: '#FE4141',
    borderWidth: 3,
    shadowColor: '#FE4141',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0px 0px 0px 4px rgba(254, 65, 65, 0.22), 6px 6px 0px #FE4141',
        } as any)
      : {}),
  },
  animatedScheduleCardResolved: {
    borderColor: '#009A5E',
    shadowColor: '#009A5E',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '5px 5px 0px #009A5E',
        } as any)
      : {}),
  },

  scheduleTopBar: {
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  scheduleTopBarConflict: {
    backgroundColor: '#FEF2F2',
    borderBottomColor: '#FECACA',
  },
  scheduleTopBarResolved: {
    backgroundColor: '#ECFDF5',
    borderBottomColor: '#A7F3D0',
  },
  statusDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#2356F6',
  },
  scheduleStatusText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#334155',
    letterSpacing: 0.5,
  },

  /* Mini Grade */
  miniDaysRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
  miniHourHeader: {
    width: 64,
    paddingVertical: 8,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  miniDayHeader: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  miniHeaderLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 0.6,
  },
  miniGridRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EAEEF4',
    minHeight: 74,
  },
  miniHourSide: {
    width: 64,
    backgroundColor: '#FAFBFC',
    borderRightWidth: 1,
    borderRightColor: '#EAEEF4',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  miniHourText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#1E293B',
  },
  miniCodeSub: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
  },
  miniCell: {
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: '#EAEEF4',
    padding: 6,
    justifyContent: 'center',
  },
  miniCellConflictBg: {
    backgroundColor: '#FEE2E2',
  },

  /* Blocos Alocados */
  slotPillBlue: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: '#2356F6',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 7,
  },
  slotPillBlueCode: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1E3A8A',
  },
  slotPillSub: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#1E40AF',
  },
  slotPillDark: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#334155',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 7,
  },
  slotPillDarkCode: {
    fontSize: 10,
    fontWeight: '900',
    color: '#181826',
  },
  slotPillDarkSub: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#475569',
  },
  slotPillGreen: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#009A5E',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 7,
  },
  slotPillGreenCode: {
    fontSize: 10,
    fontWeight: '900',
    color: '#065F46',
  },
  slotPillGreenSub: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#047857',
  },

  /* Bloco Empilhado de Conflito */
  conflictStackBox: {
    gap: 3,
  },
  conflictPillTop: {
    backgroundColor: '#FCA5A5',
    borderRadius: 4,
    paddingVertical: 3,
    paddingHorizontal: 5,
  },
  conflictPillBottom: {
    backgroundColor: '#FE4141',
    borderRadius: 4,
    paddingVertical: 3,
    paddingHorizontal: 5,
  },
  conflictPillText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  /* Diagnóstico Inferior */
  diagnosticFooterCard: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.8,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
  },
  diagnosticFooterConflict: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FE4141',
  },
  diagnosticFooterResolved: {
    backgroundColor: '#ECFDF5',
    borderColor: '#009A5E',
  },
  diagBadge: {
    backgroundColor: '#334155',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  diagBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  diagBodyText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    color: '#1E293B',
  },

  /* Coluna Direita Texto & Tags */
  rightTextCol: {
    flex: 1,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  kickerRedSq: {
    width: 9,
    height: 9,
    borderRadius: 2,
    backgroundColor: '#FE4141',
  },
  kickerText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 1,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: '#141529',
    lineHeight: 41,
    letterSpacing: -0.8,
    marginBottom: 14,
  },
  titleMobile: {
    fontSize: 26,
    lineHeight: 32,
  },
  description: {
    fontSize: 14.5,
    lineHeight: 22,
    color: '#525866',
    marginBottom: 24,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  featureTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  featureTagDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  featureTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
  },
});
