import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { formatarHorario } from '../../../utils/horario';

interface ExemploCodigoDia {
  codigo: string;
  codigoMateria: string;
  nomeMateria: string;
  local: string;
  diaExemploTitulo: string;
  parteDias: string;
  resumoDias: string;
  parteTurno: string;
  resumoTurno: string;
  parteBlocos: string;
  resumoBlocos: string;
  agendaDoDia: {
    hora: string;
    bloco: string;
    atividade: string;
    destaque: boolean;
  }[];
}

const EXEMPLOS_CODIGOS: ExemploCodigoDia[] = [
  {
    codigo: '35M34',
    codigoMateria: 'MAT0025',
    nomeMateria: 'Cálculo 1 • Turma A',
    local: 'ICC Sul • Anfiteatro 12',
    diaExemploTitulo: 'TERÇA-FEIRA (MANHÃ)',
    parteDias: '35',
    resumoDias: 'Dígitos 3 e 5 indicam aulas na Terça-feira e na Quinta-feira.',
    parteTurno: 'M',
    resumoTurno: 'Letra M define o turno Matutino (aulas entre 08h00 e 12h55).',
    parteBlocos: '34',
    resumoBlocos: 'Blocos 3 e 4 equivalem às faixas de 10h00–10h55 e 10h55–11h50.',
    agendaDoDia: [
      { hora: '08:00 – 09:50', bloco: 'M12', atividade: 'Horário livre para estudo', destaque: false },
      { hora: '10:00 – 10:55', bloco: '3M3', atividade: 'MAT0025 • Cálculo 1 (1º tempo)', destaque: true },
      { hora: '10:55 – 11:50', bloco: '3M4', atividade: 'MAT0025 • Cálculo 1 (2º tempo)', destaque: true },
      { hora: '12:00 – 13:50', bloco: 'T12', atividade: 'Janela livre para almoço no RU', destaque: false },
    ],
  },
  {
    codigo: '246M12',
    codigoMateria: 'CIC0004',
    nomeMateria: 'Algoritmos e Programação',
    local: 'PAT • Sala AT-011',
    diaExemploTitulo: 'SEGUNDA-FEIRA (MANHÃ)',
    parteDias: '246',
    resumoDias: 'Dígitos 2, 4 e 6 indicam Segunda, Quarta e Sexta-feira.',
    parteTurno: 'M',
    resumoTurno: 'Letra M define o turno Matutino.',
    parteBlocos: '12',
    resumoBlocos: 'Blocos 1 e 2 abrem a manhã: 08h00–08h55 e 08h55–09h50.',
    agendaDoDia: [
      { hora: '08:00 – 08:55', bloco: '2M1', atividade: 'CIC0004 • Algoritmos (1º tempo)', destaque: true },
      { hora: '08:55 – 09:50', bloco: '2M2', atividade: 'CIC0004 • Algoritmos (2º tempo)', destaque: true },
      { hora: '10:00 – 11:50', bloco: 'M34', atividade: 'Faixa livre para outra disciplina', destaque: false },
      { hora: '12:00 – 13:50', bloco: 'T12', atividade: 'Janela livre para almoço no RU', destaque: false },
    ],
  },
  {
    codigo: '24T45',
    codigoMateria: 'FGA0158',
    nomeMateria: 'Orientação a Objetos',
    local: 'LINF • Laboratório 04',
    diaExemploTitulo: 'QUARTA-FEIRA (TARDE)',
    parteDias: '24',
    resumoDias: 'Dígitos 2 e 4 indicam aulas na Segunda e na Quarta-feira.',
    parteTurno: 'T',
    resumoTurno: 'Letra T define o turno Vespertino (Tarde).',
    parteBlocos: '45',
    resumoBlocos: 'Blocos 4 e 5 da tarde ocorrem das 16h00 às 17h50.',
    agendaDoDia: [
      { hora: '14:00 – 15:50', bloco: 'T23', atividade: 'Horário anterior da tarde', destaque: false },
      { hora: '16:00 – 16:55', bloco: '4T4', atividade: 'FGA0158 • Orient. a Objetos (1º tempo)', destaque: true },
      { hora: '16:55 – 17:50', bloco: '4T5', atividade: 'FGA0158 • Orient. a Objetos (2º tempo)', destaque: true },
      { hora: '18:00 – 18:55', bloco: 'T6', atividade: 'Encerramento do turno diurno', destaque: false },
    ],
  },
  {
    codigo: '6N1234',
    codigoMateria: 'ADM0091',
    nomeMateria: 'Gestão de Projetos',
    local: 'FACE • Auditório B',
    diaExemploTitulo: 'SEXTA-FEIRA (NOITE)',
    parteDias: '6',
    resumoDias: 'Dígito 6 concentra toda a carga na Sexta-feira.',
    parteTurno: 'N',
    resumoTurno: 'Letra N define o turno Noturno (19h00 às 22h30).',
    parteBlocos: '1234',
    resumoBlocos: 'Quatro blocos seguidos cobrindo a noite de 19h00 até 22h30.',
    agendaDoDia: [
      { hora: '19:00 – 19:50', bloco: '6N1', atividade: 'ADM0091 • Gestão de Projetos (Bloco 1)', destaque: true },
      { hora: '19:50 – 20:40', bloco: '6N2', atividade: 'ADM0091 • Gestão de Projetos (Bloco 2)', destaque: true },
      { hora: '20:50 – 21:40', bloco: '6N3', atividade: 'ADM0091 • Gestão de Projetos (Bloco 3)', destaque: true },
      { hora: '21:40 – 22:30', bloco: '6N4', atividade: 'ADM0091 • Gestão de Projetos (Bloco 4)', destaque: true },
    ],
  },
];

export function ComoLerCodigosSection() {
  const { width } = useWindowDimensions();
  const isMobile = width < 920;

  const [exemploIdx, setExemploIdx] = useState(0);
  const [passoAberto, setPassoAberto] = useState<number>(0);

  const ativo = EXEMPLOS_CODIGOS[exemploIdx];
  const textoLegivel = formatarHorario(ativo.codigo);

  const etapasExplicativas = [
    {
      num: '01',
      titulo: `Dias da semana (${ativo.parteDias})`,
      detalhe: `${ativo.resumoDias} Na UnB, 2 representa Segunda, 3 Terça, 4 Quarta, 5 Quinta, 6 Sexta e 7 Sábado.`,
    },
    {
      num: '02',
      titulo: `Letra do turno (${ativo.parteTurno})`,
      detalhe: `${ativo.resumoTurno} O código sempre separa os dias dos horários através de M, T ou N.`,
    },
    {
      num: '03',
      titulo: `Blocos de aula (${ativo.parteBlocos})`,
      detalhe: `${ativo.resumoBlocos} Ao adicionar o ticket na grade, o UnBook preenche essas faixas automaticamente.`,
    },
  ];

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        <View style={[styles.splitRow, isMobile && styles.splitRowMobile]}>
          {/* ============================================================ */}
          {/* COLUNA ESQUERDA: EXPLICAÇÃO + ETAPAS 01, 02, 03              */}
          {/* ============================================================ */}
          <View style={styles.leftColumn}>
            <View style={styles.kickerRow}>
              <View style={styles.kickerDot} />
              <Text style={styles.kickerText}>LEITURA DE HORÁRIOS SIGAA</Text>
            </View>

            <Text style={[styles.title, isMobile && styles.titleMobile]}>
              Decifre os códigos da UnB{'\n'}sem calcular de cabeça
            </Text>

            <Text style={styles.description}>
              Toda oferta no SIGAA combina números e letras para definir dias, turno e horários. Selecione um exemplo abaixo para entender cada parte e ver como ela preenche o seu dia:
            </Text>

            {/* Seletor rápido de códigos */}
            <View style={styles.codesSelectorRow}>
              {EXEMPLOS_CODIGOS.map((item, idx) => {
                const selecionado = idx === exemploIdx;
                return (
                  <Pressable
                    key={item.codigo}
                    accessibilityRole="button"
                    onPress={() => setExemploIdx(idx)}
                    style={[
                      styles.codeSelectPill,
                      selecionado && styles.codeSelectPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.codeSelectText,
                        selecionado && styles.codeSelectTextActive,
                      ]}
                    >
                      {item.codigo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Acordeão / Passos 01, 02, 03 (fiel à coluna esquerda do Aflow) */}
            <View style={styles.stepsStack}>
              {etapasExplicativas.map((etapa, idx) => {
                const aberto = passoAberto === idx;
                return (
                  <Pressable
                    key={etapa.num}
                    accessibilityRole="button"
                    onPress={() => setPassoAberto(idx)}
                    style={[
                      styles.stepItemCard,
                      aberto && styles.stepItemCardActive,
                    ]}
                  >
                    <Text style={styles.stepItemTitle}>
                      {etapa.num} - {etapa.titulo}
                    </Text>
                    {aberto && (
                      <Text style={styles.stepItemBody}>{etapa.detalhe}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* ============================================================ */}
          {/* COLUNA DIREITA: CONTEÚDO DO DIA NA AGENDA                    */}
          {/* ============================================================ */}
          <View style={styles.rightColumn}>
            <View style={styles.rightBoardSurface}>
              {/* Tag escura de entrada */}
              <View style={styles.startPointTag}>
                <Text style={styles.startPointTagText}>
                  CÓDIGO SIGAA • {ativo.codigo}
                </Text>
              </View>

              {/* Card Superior: Tradução da Turma */}
              <View style={styles.workflowNodeCard}>
                <View style={styles.nodeTopMeta}>
                  <View style={styles.triggerChip}>
                    <Text style={styles.triggerChipText}>Leitura Automática</Text>
                  </View>
                  <Text style={styles.nodeRoomText}>{ativo.local}</Text>
                </View>

                <Text style={styles.nodeMainTitle}>
                  {ativo.codigoMateria} • {ativo.nomeMateria}
                </Text>

                <View style={styles.decodedSummaryBar}>
                  <Text style={styles.decodedSummaryText}>{textoLegivel}</Text>
                  <View style={styles.activeBadgeGreen}>
                    <Text style={styles.activeBadgeGreenText}>Alocado</Text>
                  </View>
                </View>
              </View>

              {/* Conector Vertical com "+" (fiel à estética do Aflow) */}
              <View style={styles.verticalConnectorWrap}>
                <View style={styles.verticalConnectorLine} />
                <View style={styles.connectorPlusCircle}>
                  <Text style={styles.connectorPlusText}>+</Text>
                </View>
                <View style={styles.verticalConnectorLine} />
              </View>

              {/* Card Inferior: Conteúdo Real do Dia */}
              <View style={styles.workflowNodeCard}>
                <View style={styles.dayScheduleHeader}>
                  <View style={styles.actionChipGreen}>
                    <Text style={styles.actionChipGreenText}>Conteúdo do Dia</Text>
                  </View>
                  <Text style={styles.dayScheduleTitle}>{ativo.diaExemploTitulo}</Text>
                </View>

                <View style={styles.dayTimelineList}>
                  {ativo.agendaDoDia.map((slot) => (
                    <View
                      key={slot.hora}
                      style={[
                        styles.timelineSlotRow,
                        slot.destaque && styles.timelineSlotRowActive,
                      ]}
                    >
                      <View style={styles.timelineLeftTime}>
                        <Text
                          style={[
                            styles.timelineTimeText,
                            slot.destaque && styles.timelineTimeTextActive,
                          ]}
                        >
                          {slot.hora}
                        </Text>
                        <Text style={styles.timelineBlockCode}>{slot.bloco}</Text>
                      </View>
                      <View
                        style={[
                          styles.timelineIndicatorBar,
                          slot.destaque && styles.timelineIndicatorBarActive,
                        ]}
                      />
                      <Text
                        style={[
                          styles.timelineActivityText,
                          slot.destaque && styles.timelineActivityTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {slot.atividade}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    backgroundColor: '#F5F6F8',
    width: '100%',
    paddingVertical: 76,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#E2E8F0',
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
    gap: 44,
  },
  splitRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },

  /* Coluna Esquerda */
  leftColumn: {
    flex: 1,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  kickerDot: {
    width: 9,
    height: 9,
    borderRadius: 2,
    backgroundColor: '#2356F6',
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
    marginBottom: 12,
  },
  titleMobile: {
    fontSize: 26,
    lineHeight: 32,
  },
  description: {
    fontSize: 14.5,
    lineHeight: 22,
    color: '#525866',
    marginBottom: 18,
  },
  codesSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  codeSelectPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1.8,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  codeSelectPillActive: {
    backgroundColor: '#0F3528',
    borderColor: '#1F1F1F',
  },
  codeSelectText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#334155',
    letterSpacing: 0.5,
  },
  codeSelectTextActive: {
    color: '#FFFFFF',
  },

  /* Passos 01, 02, 03 */
  stepsStack: {
    gap: 10,
  },
  stepItemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 18,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  stepItemCardActive: {
    borderWidth: 2,
    borderColor: '#1F1F1F',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as any) : {}),
  },
  stepItemTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#181826',
  },
  stepItemBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#525866',
    marginTop: 6,
    paddingLeft: 26,
  },

  /* Coluna Direita: Conteúdo do Dia */
  rightColumn: {
    flex: 1.08,
  },
  rightBoardSurface: {
    backgroundColor: '#EAECEF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: '5px 5px 0px #1F1F1F' } as any) : {}),
  },
  startPointTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#181826',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 14,
  },
  startPointTagText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.7,
  },
  workflowNodeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    padding: 18,
  },
  nodeTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  triggerChip: {
    backgroundColor: '#DBEAFE',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  triggerChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  nodeRoomText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  nodeMainTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#181826',
    marginBottom: 12,
  },
  decodedSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 8,
  },
  decodedSummaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
    flex: 1,
  },
  activeBadgeGreen: {
    backgroundColor: '#0F3528',
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  activeBadgeGreenText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Conector Vertical */
  verticalConnectorWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  verticalConnectorLine: {
    width: 1.5,
    height: 12,
    backgroundColor: '#94A3B8',
  },
  connectorPlusCircle: {
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectorPlusText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#334155',
    lineHeight: 15,
  },

  /* Agenda do Dia */
  dayScheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  actionChipGreen: {
    backgroundColor: '#DCFCE7',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  actionChipGreenText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065F46',
  },
  dayScheduleTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 0.6,
  },
  dayTimelineList: {
    gap: 8,
  },
  timelineSlotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 10,
  },
  timelineSlotRowActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#009A5E',
    borderWidth: 1.5,
  },
  timelineLeftTime: {
    width: 96,
  },
  timelineTimeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  timelineTimeTextActive: {
    color: '#065F46',
    fontWeight: '900',
  },
  timelineBlockCode: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
  },
  timelineIndicatorBar: {
    width: 3,
    height: 24,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  timelineIndicatorBarActive: {
    backgroundColor: '#009A5E',
  },
  timelineActivityText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  timelineActivityTextActive: {
    fontWeight: '900',
    color: '#181826',
  },
});
