import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Lock,
  PauseCircle,
  Star,
  XCircle,
} from 'lucide-react-native';
import { CircularRevealModal } from '../../../components/CircularRevealModal';
import { theme } from '../../../constants/theme';
import type { ContextoAvaliacao } from '../../../services/auth';
import type { MateriaDocente, TurmaDocente } from '../../../types/professor';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { avaliarPrerequisitosMateria } from '../../../utils/prerequisitos';
import { sombra } from '../../materia/estilos';

const COR_LARANJA = '#FF5B24';
const COR_LARANJA_PADRAO = '#C93E10';

export interface PreviewMateriaDocenteModalProps {
  materia: MateriaDocente | null;
  professorNome: string;
  turmasNaMateria: TurmaDocente[];
  autenticado: boolean;
  statusAvaliacao?: ContextoAvaliacao | null;
  concluidaManual: boolean;
  naturezaCurso?: 'obrigatoria' | 'optativa' | null;
  codigosConcluidos: Set<string>;
  salvandoCodigo: string | null;
  onAlternarConcluida: (codigoMateria: string, marcarConcluida: boolean) => void;
  onAbrirTurmasDocente: () => void;
  onAbrirMateria: (codigoMateria: string, nivelRaw?: string | null) => void;
  onNavigateLogin?: () => void;
  onClose: () => void;
}

export function PreviewMateriaDocenteModal({
  materia,
  professorNome,
  turmasNaMateria,
  autenticado,
  statusAvaliacao,
  concluidaManual,
  naturezaCurso,
  codigosConcluidos,
  salvandoCodigo,
  onAlternarConcluida,
  onAbrirTurmasDocente,
  onAbrirMateria,
  onNavigateLogin,
  onClose,
}: PreviewMateriaDocenteModalProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 680;
  const [hoverMateria, setHoverMateria] = useState(false);
  const [hoverTurmas, setHoverTurmas] = useState(false);

  if (!materia) {
    return (
      <CircularRevealModal
        visible={false}
        color={COR_LARANJA}
        patternColor={COR_LARANJA_PADRAO}
        contentAnimation="fade"
        contentMaxWidth={820}
        headerLabel="DISCIPLINA DO DOCENTE"
        onClose={onClose}
      >
        <View />
      </CircularRevealModal>
    );
  }

  const codigoUpper = materia.codigo_materia.trim().toUpperCase();
  const nomeMateria = formatarNomeProfessor(materia.nome);
  const prereqs = materia.pre_requisitos ?? [];
  const analisePre = avaliarPrerequisitosMateria(
    prereqs,
    materia.pre_requisito_arvore,
    codigosConcluidos,
  );
  const faltantesSet = new Set(analisePre.faltantes.map((r) => r.codigo.toUpperCase()));

  const statusAv = statusAvaliacao?.status_aprovacao ?? null;
  const jaConcluida = statusAv === 'passei' || concluidaManual;
  const mostrarAlertaPrereq =
    autenticado && !jaConcluida && !statusAv && prereqs.length > 0 && !analisePre.todosAtendidos;
  const salvandoEstaMateria = salvandoCodigo === codigoUpper;

  const turmasResumo =
    turmasNaMateria.length === 0
      ? `Vinculada ao histórico de ${professorNome}`
      : `${turmasNaMateria.length} ${
          turmasNaMateria.length === 1 ? 'turma ofertada' : 'turmas ofertadas'
        } com ${professorNome}`;

  const statusFrase =
    statusAv === 'passei'
      ? statusAvaliacao
        ? `Você já foi aprovado(a) nesta disciplina (Nota ${statusAvaliacao.nota_didatica}/5 ${statusAvaliacao.emoji_vibe}).`
        : 'Você já foi aprovado(a) nesta disciplina.'
      : statusAv === 'reprovei'
        ? 'Você registrou reprovação — veja as turmas para planejar novamente ou atualizar sua avaliação.'
        : statusAv === 'tranquei'
          ? 'Você trancou esta matéria anteriormente — confira os relatos antes de puxar novamente.'
          : concluidaManual
            ? 'Você marcou esta disciplina como cursada. Avalie uma turma para registrar passou ou reprovou.'
            : 'Escolha abaixo se deseja ver as turmas avaliadas ou a ementa completa.';

  return (
    <CircularRevealModal
      visible={Boolean(materia)}
      color={COR_LARANJA}
      patternColor={COR_LARANJA_PADRAO}
      contentAnimation="fade"
      contentMaxWidth={820}
      headerLabel="DISCIPLINA DO DOCENTE"
      onClose={onClose}
    >
      <View style={styles.canvas}>
        {/* Cabeçalho compacto direto no fundo laranja */}
        <View style={styles.headerCenter}>
          <View style={styles.pillsRow}>
            <View style={styles.codigoPill}>
              <Text style={styles.codigoTxt}>{materia.codigo_materia}</Text>
            </View>
            <View style={styles.metaPill}>
              <Text style={styles.metaPillTxt}>
                {materia.creditos} créd. · {materia.carga_horaria}h
              </Text>
            </View>
            {naturezaCurso ? (
              <View
                style={[
                  styles.naturezaPill,
                  naturezaCurso === 'obrigatoria'
                    ? styles.naturezaObrigatoria
                    : styles.naturezaOptativa,
                ]}
              >
                <Text style={styles.naturezaTxt}>
                  {naturezaCurso === 'obrigatoria' ? 'OBRIGATÓRIA' : 'OPTATIVA'}
                </Text>
              </View>
            ) : null}

            {statusAv === 'passei' ? (
              <View style={[styles.statusPill, styles.statusVerde]}>
                <CheckCircle2 size={12} color="#065F46" strokeWidth={2.5} />
                <Text style={styles.statusVerdeTxt}>Aprovada</Text>
              </View>
            ) : statusAv === 'reprovei' ? (
              <View style={[styles.statusPill, styles.statusVermelho]}>
                <XCircle size={12} color="#991B1B" strokeWidth={2.5} />
                <Text style={styles.statusVermelhoTxt}>Reprovada</Text>
              </View>
            ) : statusAv === 'tranquei' ? (
              <View style={[styles.statusPill, styles.statusAmarelo]}>
                <PauseCircle size={12} color="#92400E" strokeWidth={2.5} />
                <Text style={styles.statusAmareloTxt}>Trancada</Text>
              </View>
            ) : concluidaManual ? (
              <View style={[styles.statusPill, styles.statusVerde]}>
                <Check size={12} color="#065F46" strokeWidth={2.6} />
                <Text style={styles.statusVerdeTxt}>Cursada</Text>
              </View>
            ) : null}

            {statusAvaliacao ? (
              <View style={[styles.statusPill, styles.statusAvaliada]}>
                <Star size={11} color="#92400E" fill="#F59E0B" />
                <Text style={styles.statusAmareloTxt}>Já avaliada</Text>
              </View>
            ) : null}
          </View>

          <Text style={[styles.heroTitle, isMobile && styles.heroTitleMobile]}>
            {nomeMateria}
          </Text>

          <Text style={[styles.heroDesc, isMobile && styles.heroDescMobile]}>
            {turmasResumo}. {statusFrase}
          </Text>

          {autenticado && !statusAvaliacao ? (
            <View style={styles.declareInlineRow}>
              <Text style={styles.declareInlineLabel}>Já cursou?</Text>
              <Pressable
                disabled={salvandoEstaMateria}
                onPress={() => onAlternarConcluida(codigoUpper, !concluidaManual)}
                style={({ pressed }) => [
                  styles.declarePillBtn,
                  concluidaManual && styles.declarePillBtnAtivo,
                  pressed && styles.pressScale,
                ]}
              >
                {salvandoEstaMateria ? (
                  <ActivityIndicator size="small" color={theme.colors.dark} />
                ) : (
                  <Text
                    style={[
                      styles.declarePillTxt,
                      concluidaManual && styles.declarePillTxtAtivo,
                    ]}
                  >
                    {concluidaManual ? 'Cursada ✓ · Desmarcar' : 'Marcar como cursada ✓'}
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Pré-requisitos compactos (somente quando relevante) */}
        {mostrarAlertaPrereq ? (
          <View style={styles.prereqBox}>
            <View style={styles.prereqHeader}>
              <AlertTriangle size={15} color="#92400E" strokeWidth={2.5} />
              <Text style={styles.prereqTitle}>
                Pré-requisitos pendentes ({analisePre.faltantes.length})
              </Text>
            </View>
            <View style={styles.prereqList}>
              {prereqs.map((req) => {
                const reqCod = req.codigo.trim().toUpperCase();
                const atendido = codigosConcluidos.has(reqCod);
                const faltante = !atendido && faltantesSet.has(reqCod);
                const salvandoReq = salvandoCodigo === reqCod;
                return (
                  <View
                    key={reqCod}
                    style={[
                      styles.prereqItem,
                      atendido ? styles.prereqItemOk : faltante ? styles.prereqItemFalta : null,
                    ]}
                  >
                    <View style={styles.prereqInfo}>
                      {atendido ? (
                        <CheckCircle2 size={14} color="#065F46" strokeWidth={2.5} />
                      ) : (
                        <Lock size={13} color="#92400E" strokeWidth={2.5} />
                      )}
                      <Text style={styles.prereqCodigo}>{reqCod}</Text>
                      {req.nome ? (
                        <Text style={styles.prereqNome} numberOfLines={1}>
                          {formatarNomeProfessor(req.nome)}
                        </Text>
                      ) : null}
                    </View>

                    {!atendido ? (
                      <View style={styles.prereqActions}>
                        <Pressable
                          disabled={salvandoReq}
                          onPress={() => onAlternarConcluida(reqCod, true)}
                          style={({ pressed }) => [
                            styles.prereqBtnOk,
                            pressed && styles.pressScale,
                          ]}
                        >
                          {salvandoReq ? (
                            <ActivityIndicator size="small" color="#065F46" />
                          ) : (
                            <Text style={styles.prereqBtnOkTxt}>Já fiz ✓</Text>
                          )}
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            onClose();
                            onAbrirMateria(reqCod);
                          }}
                          style={({ pressed }) => [
                            styles.prereqBtnAvaliar,
                            pressed && styles.pressScale,
                          ]}
                        >
                          <Text style={styles.prereqBtnAvaliarTxt}>Avaliar →</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Text style={styles.prereqOkLabel}>Feita ✓</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        ) : !autenticado && prereqs.length > 0 ? (
          <View style={styles.prereqNeutroStrip}>
            <View style={styles.prereqNeutroLeft}>
              <Lock size={14} color={theme.colors.white} strokeWidth={2.4} />
              <Text style={styles.prereqNeutroTxt}>
                Pré-requisitos: {prereqs.map((r) => r.codigo).join(', ')}
              </Text>
            </View>
            {onNavigateLogin ? (
              <Pressable
                onPress={() => {
                  onClose();
                  onNavigateLogin();
                }}
                style={({ pressed }) => [styles.loginLinkBtn, pressed && styles.pressScale]}
              >
                <Text style={styles.loginLinkTxt}>Entrar para acompanhar →</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Dois botões grandes diretos no fundo laranja */}
        <View style={[styles.choicesRow, isMobile && styles.choicesRowMobile]}>
          <Pressable
            onPress={() => {
              onClose();
              onAbrirMateria(materia.codigo_materia, materia.nivel_de_ensino);
            }}
            onHoverIn={() => setHoverMateria(true)}
            onHoverOut={() => setHoverMateria(false)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.bigChoiceBtn,
              !isMobile && styles.bigChoiceBtnDesktop,
              styles.bigChoiceWhite,
              isMobile && styles.bigChoiceBtnMobile,
              hoverMateria && styles.bigChoiceHover,
              pressed && styles.bigChoicePressed,
            ]}
          >
            <View style={styles.choiceTopRow}>
              <View style={[styles.choiceIconBox, styles.choiceIconCream]}>
                <BookOpen size={20} color={theme.colors.dark} strokeWidth={2.5} />
              </View>
              <ArrowRight size={20} color={theme.colors.dark} strokeWidth={2.6} />
            </View>
            <View style={styles.choiceTextBlock}>
              <Text style={[styles.choiceTitle, styles.choiceTitleDark]}>Ver página da matéria</Text>
              <Text style={[styles.choiceSubtitle, styles.choiceSubtitleDark]} numberOfLines={2}>
                Ementa, pré-requisitos e todas as turmas
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              onClose();
              onAbrirTurmasDocente();
            }}
            onHoverIn={() => setHoverTurmas(true)}
            onHoverOut={() => setHoverTurmas(false)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.bigChoiceBtn,
              !isMobile && styles.bigChoiceBtnDesktop,
              styles.bigChoiceDark,
              isMobile && styles.bigChoiceBtnMobile,
              hoverTurmas && styles.bigChoiceHover,
              pressed && styles.bigChoicePressed,
            ]}
          >
            <View style={styles.choiceTopRow}>
              <View style={[styles.choiceIconBox, styles.choiceIconWhite]}>
                <CalendarDays size={20} color={theme.colors.dark} strokeWidth={2.5} />
              </View>
              <View style={styles.choiceRightMeta}>
                <View style={styles.recomendadoPill}>
                  <Text style={styles.recomendadoTxt}>RECOMENDADO</Text>
                </View>
                <ArrowRight size={20} color={theme.colors.white} strokeWidth={2.6} />
              </View>
            </View>
            <View style={styles.choiceTextBlock}>
              <Text style={styles.choiceTitle}>Ver avaliações e turmas</Text>
              <Text style={styles.choiceSubtitle} numberOfLines={2}>
                Avaliações gerais e horários com {professorNome} para montar sua grade
              </Text>
            </View>
          </Pressable>
        </View>
      </View>
    </CircularRevealModal>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: '100%',
    gap: 18,
  },
  headerCenter: {
    alignItems: 'center',
    gap: 10,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  codigoPill: {
    backgroundColor: theme.colors.dark,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 3,
  },
  codigoTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  metaPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 3,
  },
  metaPillTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  naturezaPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  naturezaObrigatoria: {
    backgroundColor: '#DBEAFE',
  },
  naturezaOptativa: {
    backgroundColor: '#EDE9FE',
  },
  naturezaTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
    borderWidth: 1.5,
  },
  statusVerde: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.dark,
  },
  statusVerdeTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#065F46',
  },
  statusVermelho: {
    backgroundColor: '#FEE2E2',
    borderColor: theme.colors.dark,
  },
  statusVermelhoTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#991B1B',
  },
  statusAmarelo: {
    backgroundColor: '#FEF3C7',
    borderColor: theme.colors.dark,
  },
  statusAmareloTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#92400E',
  },
  statusAvaliada: {
    backgroundColor: '#FEF9C3',
    borderColor: theme.colors.dark,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.white,
    textAlign: 'center',
    lineHeight: 35,
    maxWidth: 720,
  },
  heroTitleMobile: {
    fontSize: 23,
    lineHeight: 28,
  },
  heroDesc: {
    fontSize: 14.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.94)',
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 640,
  },
  heroDescMobile: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  declareInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  declareInlineLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.white,
  },
  declarePillBtn: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 11,
    paddingVertical: 5,
    minWidth: 120,
    alignItems: 'center',
    ...sombra(2),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  declarePillBtnAtivo: {
    backgroundColor: '#D1FAE5',
  },
  declarePillTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  declarePillTxtAtivo: {
    color: '#065F46',
  },
  prereqBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 12,
    gap: 8,
    ...sombra(4),
  },
  prereqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prereqTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#92400E',
  },
  prereqList: {
    gap: 6,
  },
  prereqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: '#D97706',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  prereqItemOk: {
    backgroundColor: '#ECFDF5',
    borderColor: theme.colors.secondary,
  },
  prereqItemFalta: {
    backgroundColor: theme.colors.white,
    borderColor: '#D97706',
  },
  prereqInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 150,
  },
  prereqCodigo: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  prereqNome: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4B5563',
  },
  prereqActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prereqBtnOk: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: '#009A5E',
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 66,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  prereqBtnOkTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: '#065F46',
  },
  prereqBtnAvaliar: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  prereqBtnAvaliarTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  prereqOkLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: '#065F46',
  },
  prereqNeutroStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(31, 31, 31, 0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  prereqNeutroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  prereqNeutroTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.white,
    flexShrink: 1,
  },
  loginLinkBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  loginLinkTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  choicesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
    marginTop: 4,
  },
  choicesRowMobile: {
    flexDirection: 'column',
    gap: 12,
  },
  bigChoiceBtn: {
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 20,
    gap: 16,
    justifyContent: 'space-between',
    ...sombra(5),
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '160ms',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        } as object)
      : {}),
  },
  bigChoiceBtnDesktop: {
    flex: 1,
  },
  bigChoiceBtnMobile: {
    width: '100%',
    padding: 16,
    gap: 12,
  },
  bigChoiceWhite: {
    backgroundColor: theme.colors.white,
  },
  bigChoiceDark: {
    backgroundColor: theme.colors.dark,
  },
  bigChoiceHover: {
    transform: [{ translateY: -3 }],
    ...sombra(7),
  },
  bigChoicePressed: {
    transform: [{ translateY: 2 }],
    ...sombra(2),
  },
  choiceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  choiceIconBox: {
    width: 40,
    height: 40,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceIconCream: {
    backgroundColor: '#FAF9F5',
  },
  choiceIconWhite: {
    backgroundColor: theme.colors.white,
  },
  choiceRightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recomendadoPill: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  recomendadoTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  choiceTextBlock: {
    gap: 4,
  },
  choiceTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.white,
  },
  choiceTitleDark: {
    color: theme.colors.dark,
  },
  choiceSubtitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.88)',
    lineHeight: 19,
  },
  choiceSubtitleDark: {
    color: '#4B5563',
  },
  pressScale: {
    transform: [{ scale: 0.96 }],
  },
});
