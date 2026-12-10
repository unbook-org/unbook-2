import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Path,
  Rect,
  Defs,
  Pattern,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export interface GradeHeroSectionProps {
  onPressStartBuilding: () => void;
  onPressExploreCatalog: () => void;
}

interface TicketMateriaStatic {
  id: string;
  codigo: string;
  nome: string;
  horario: string;
  local: string;
  creditos: string;
  status: string;
  corMoldura: string;
  rotacao: string;
  largura: number;
  posDesktop: {
    top?: number | string;
    bottom?: number | string;
    left?: number | string;
    right?: number | string;
    zIndex: number;
  };
}

const TICKETS_GRADE_CENTRAL: TicketMateriaStatic[] = [
  {
    id: 'apc',
    codigo: 'CIC0004',
    nome: 'Algoritmos e Prog.',
    horario: '246M12',
    local: 'PAT AT-011',
    creditos: '6 cr',
    status: 'Turma A • Confirmada',
    corMoldura: '#2356F6',
    rotacao: '-2.5deg',
    largura: 186,
    posDesktop: { top: 108, left: '3%', zIndex: 14 },
  },
  {
    id: 'calc1',
    codigo: 'MAT0025',
    nome: 'Cálculo 1',
    horario: '356M34',
    local: 'ICC Anf. 12',
    creditos: '6 cr',
    status: 'Turma B • Sem Choque',
    corMoldura: '#181826',
    rotacao: '2deg',
    largura: 188,
    posDesktop: { top: 148, left: '51.5%', zIndex: 16 },
  },
  {
    id: 'ed',
    codigo: 'CIC0090',
    nome: 'Estruturas de Dados',
    horario: '24T23',
    local: 'ICC Sul',
    creditos: '4 cr',
    status: 'Índice SS/MS Alto',
    corMoldura: '#009A5E',
    rotacao: '-2deg',
    largura: 190,
    posDesktop: { top: 274, left: '34.5%', zIndex: 20 },
  },
  {
    id: 'oo',
    codigo: 'FGA0158',
    nome: 'Orient. a Objetos',
    horario: '35T45',
    local: 'LINF Sala 04',
    creditos: '4 cr',
    status: 'Prática • Sem Prova',
    corMoldura: '#2356F6',
    rotacao: '2.5deg',
    largura: 188,
    posDesktop: { top: 356, left: '65.5%', zIndex: 18 },
  },
  {
    id: 'sd',
    codigo: 'ENE0334',
    nome: 'Sistemas Digitais',
    horario: '35T23',
    local: 'FT Aud. B',
    creditos: '4 cr',
    status: 'Horário Validado',
    corMoldura: '#009A5E',
    rotacao: '-3deg',
    largura: 186,
    posDesktop: { bottom: 48, left: '16.5%', zIndex: 17 },
  },
];

const COLUNAS_DIAS = [
  { sigla: 'Seg', digito: '2', muted: false },
  { sigla: 'Ter', digito: '3', muted: false },
  { sigla: 'Qua', digito: '4', muted: false },
  { sigla: 'Qui', digito: '5', muted: false },
  { sigla: 'Sex', digito: '6', muted: false },
  { sigla: 'Sáb', digito: '7', muted: true },
];

const LINHAS_TURNOS = [
  { codigo: 'M12', hora: '08h' },
  { codigo: 'M34', hora: '10h' },
  { codigo: 'T23', hora: '14h' },
  { codigo: 'T45', hora: '16h' },
  { codigo: 'N12', hora: '19h' },
];

/** Fundo de Papel Quadriculado */
function HeroGraphPaperBackground() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern
          id="grade-hero-grid"
          width="34"
          height="34"
          patternUnits="userSpaceOnUse"
        >
          <Path
            d="M 34 0 L 0 0 0 34"
            fill="none"
            stroke="rgba(24, 24, 38, 0.06)"
            strokeWidth="1"
          />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="#FAF9F5" />
      <Rect width="100%" height="100%" fill="url(#grade-hero-grid)" />
    </Svg>
  );
}

/** Blur Degradê Azul saindo por trás do cronograma central */
function BlueScheduleGlow() {
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={
          {
            position: 'absolute',
            top: -50,
            bottom: -40,
            left: '6%',
            right: '6%',
            borderRadius: 999,
            backgroundImage:
              'radial-gradient(ellipse at 50% 50%, rgba(35, 86, 246, 0.34) 0%, rgba(59, 130, 246, 0.18) 42%, rgba(96, 165, 250, 0.06) 64%, rgba(35, 86, 246, 0) 78%)',
            filter: 'blur(46px)',
            zIndex: 0,
          } as any
        }
      />
    );
  }

  return (
    <Svg
      style={[StyleSheet.absoluteFill, { top: -30, bottom: -30 }]}
      width="100%"
      height="108%"
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id="blueScheduleRadialHero" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#2356F6" stopOpacity="0.28" />
          <Stop offset="55%" stopColor="#3B82F6" stopOpacity="0.12" />
          <Stop offset="100%" stopColor="#2356F6" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#blueScheduleRadialHero)" />
    </Svg>
  );
}

/** Mini Código de Barras Geométrico do Ticket */
function MiniTicketBarcode() {
  const widths = [2, 1, 2.5, 1, 2, 1.5, 2.5, 1, 2];
  let currentX = 0;
  return (
    <Svg width={32} height={12} viewBox="0 0 32 12">
      {widths.map((w, i) => {
        const x = currentX;
        currentX += w + 1.6;
        return <Rect key={i} x={x} y={1} width={w} height={10} fill="#181826" opacity={0.7} />;
      })}
    </Svg>
  );
}

/** Ticket Geométrico Limpo de Disciplina (Sem emojis ou SVGs decorativos) */
function MateriaTicketCard({
  ticket,
  isMobile = false,
}: {
  ticket: TicketMateriaStatic;
  isMobile?: boolean;
}) {
  return (
    <View
      style={[
        !isMobile ? styles.ticketAbsoluteWrap : styles.ticketMobileWrap,
        !isMobile
          ? ({
              top: ticket.posDesktop.top,
              bottom: ticket.posDesktop.bottom,
              left: ticket.posDesktop.left,
              right: ticket.posDesktop.right,
              zIndex: ticket.posDesktop.zIndex,
              width: ticket.largura,
              transform: [{ rotate: ticket.rotacao }],
            } as any)
          : {},
      ]}
    >
      <View style={[styles.ticketOuterFrame, { backgroundColor: ticket.corMoldura }]}>
        <View style={[styles.ticketNotch, styles.ticketNotchLeft]} />
        <View style={[styles.ticketNotch, styles.ticketNotchRight]} />

        <View style={styles.ticketInnerWindow}>
          <View style={styles.ticketTopMeta}>
            <View style={[styles.codigoBadge, { backgroundColor: ticket.corMoldura }]}>
              <Text style={styles.codigoBadgeText}>{ticket.codigo}</Text>
            </View>
            <Text style={styles.creditosText}>{ticket.creditos}</Text>
          </View>

          <Text style={styles.materiaNome} numberOfLines={1}>
            {ticket.nome}
          </Text>

          <View style={styles.horarioRow}>
            <View style={styles.horarioChip}>
              <Text style={styles.horarioChipText}>{ticket.horario}</Text>
            </View>
            <Text style={styles.localText} numberOfLines={1}>
              {ticket.local}
            </Text>
          </View>

          <View style={styles.ticketBarcodeRow}>
            <Text style={styles.statusTagText} numberOfLines={1}>
              {ticket.status}
            </Text>
            <MiniTicketBarcode />
          </View>
        </View>

        <View style={styles.perforationDivider} />

        <View style={styles.ticketStubFooter}>
          <Text style={styles.ticketStubText}>TICKET ALOCADO NA SEMANA</Text>
        </View>
      </View>
    </View>
  );
}

export function GradeHeroSection({
  onPressStartBuilding,
  onPressExploreCatalog,
}: GradeHeroSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isWide = width >= 1180;

  return (
    <View style={styles.sectionWrapper}>
      <HeroGraphPaperBackground />

      <View style={styles.container}>
        {/* 1. PÍLULAS META NO TOPO */}
        <View style={styles.topPillsHeader}>
          <View style={styles.metaPillsGroup}>
            <View style={[styles.editorialPill, styles.editorialPillPrimary]}>
              <Text style={[styles.editorialPillText, { color: '#FFFFFF' }]}>
                MOCHILA DE TURMAS
              </Text>
            </View>
            <View style={styles.editorialPill}>
              <Text style={styles.editorialPillText}>24 CRÉDITOS</Text>
            </View>
            <View style={styles.editorialPill}>
              <Text style={styles.editorialPillText}>2026.2</Text>
            </View>
          </View>
        </View>

        {/* 2. TÍTULO CENTRAL LIMPO E DIRETO (ZERO EMOJIS / ZERO CLIPART) */}
        <View style={styles.headlineWrapper}>
          <Text style={[styles.headlineTitle, isMobile && styles.headlineTitleMobile]}>
            Planeje sua <Text style={styles.headlineBlue}>Grade Semestral</Text>
            {'\n'}e Otimize sua Rotina na UnB
          </Text>
          <Text style={[styles.heroLeadText, isMobile && styles.heroLeadTextMobile]}>
            Elimine planilhas manuais e choques na Matrícula Web. Salve turmas na sua Mochila enquanto analisa avaliações e monte sua semana em segundos.
          </Text>
        </View>

        {/* 3. BOTÕES DE AÇÃO ANTES DO CALENDÁRIO */}
        <View style={[styles.ctaButtonsRow, isMobile && styles.ctaButtonsRowMobile]}>
          <Pressable
            accessibilityRole="button"
            onPress={onPressStartBuilding}
            style={styles.primaryCtaBtn}
          >
            <Text style={styles.primaryCtaBtnText}>COMEÇAR A MONTAR GRADE</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onPressExploreCatalog}
            style={styles.secondaryCtaBtn}
          >
            <Text style={styles.secondaryCtaBtnText}>EXPLORAR DISCIPLINAS</Text>
          </Pressable>
        </View>

        {/* 4. SHOWCASE EM 3 COLUNAS (PAINEL ESQ + CRONOGRAMA CENTRAL + PAINEL DIR) */}
        <View style={styles.workspaceStage}>
          <BlueScheduleGlow />

          <View style={[styles.workspaceRow, !isWide && styles.workspaceRowStacked]}>
            {/* COLUNA LATERAL ESQUERDA (Visível no Desktop Wide, fiel à composição Aflow) */}
            {isWide && (
              <View style={styles.sideWidgetsColumn}>
                {/* Widget 1: Mochila Conectada */}
                <View style={styles.sideWidgetCard}>
                  <View style={styles.widgetHeaderRow}>
                    <View style={styles.widgetSquareDotBlue} />
                    <Text style={styles.widgetTitle}>Mochila de Turmas</Text>
                  </View>
                  <Text style={styles.widgetDesc}>
                    Turmas separadas direto das páginas de matérias e docentes.
                  </Text>
                  <View style={styles.miniSavedBox}>
                    <Text style={styles.miniSavedLabel}>SEPARADAS PARA 2026.2</Text>
                    <Text style={styles.miniSavedValue}>5 tickets prontos</Text>
                  </View>
                  <View style={styles.widgetDarkBar}>
                    <Text style={styles.widgetDarkBarText}>Sincronizado com Catálogo</Text>
                  </View>
                </View>

                {/* Widget 2: Toggle de Janela Protegida */}
                <View style={styles.sideWidgetToggleCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.widgetTitle}>Proteger Almoço RU</Text>
                    <Text style={styles.widgetMiniSub}>Travar faixa 12h00 – 13h50</Text>
                  </View>
                  <View style={styles.toggleTrackOn}>
                    <View style={styles.toggleThumbOn} />
                  </View>
                </View>
              </View>
            )}

            {/* CENTRO: O GRANDE CRONOGRAMA SEMANAL COM TICKETS */}
            <View style={styles.centerCalendarWrapper}>
              <View style={styles.calendarCard}>
                {/* Barra de Topo do Cronograma */}
                <View style={styles.calendarHeader}>
                  <View style={styles.calendarTitleGroup}>
                    <Text style={[styles.calendarMonthTitle, isMobile && styles.calendarMonthTitleMobile]}>
                      Semestre 2026.2
                    </Text>
                    <View style={styles.conflictFreeBadge}>
                      <View style={styles.greenDot} />
                      <Text style={styles.conflictFreeText}>ZERO CONFLITOS</Text>
                    </View>
                  </View>

                  <View style={styles.calendarNavGroup}>
                    <View style={styles.calendarNavCenterBox}>
                      <Text style={styles.calendarNavCenterText}>Plano Principal • 24 cr</Text>
                    </View>
                  </View>
                </View>

                {/* Cabeçalho dos Dias */}
                <View style={styles.daysHeaderRow}>
                  {COLUNAS_DIAS.map((dia) => (
                    <View key={dia.sigla} style={styles.dayHeaderCell}>
                      <Text
                        style={[
                          styles.dayHeaderText,
                          dia.muted && styles.dayHeaderTextMuted,
                        ]}
                      >
                        {dia.sigla}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Grade de Horários (5 Turnos x 6 Dias) */}
                <View style={styles.calendarGridBody}>
                  {LINHAS_TURNOS.map((turno, rowIdx) => (
                    <View
                      key={turno.codigo}
                      style={[
                        styles.calendarGridRow,
                        rowIdx === LINHAS_TURNOS.length - 1 && styles.calendarGridRowLast,
                      ]}
                    >
                      {COLUNAS_DIAS.map((dia, colIdx) => {
                        const isFirstCol = colIdx === 0;
                        const isLastCol = colIdx === COLUNAS_DIAS.length - 1;
                        const codigoSlot = `${dia.digito}${turno.codigo}`;

                        return (
                          <View
                            key={codigoSlot}
                            style={[
                              styles.calendarCell,
                              isMobile && styles.calendarCellMobile,
                              isLastCol && styles.calendarCellLastCol,
                            ]}
                          >
                            <Text
                              style={[
                                styles.cellSlotLabel,
                                dia.muted && styles.cellSlotLabelMuted,
                              ]}
                            >
                              {isFirstCol ? `${turno.hora} · ${codigoSlot}` : codigoSlot}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>

              {/* Tickets Fixos Alocados no Cronograma (Desktop & Tablet) */}
              {!isMobile &&
                TICKETS_GRADE_CENTRAL.map((ticket) => (
                  <MateriaTicketCard key={ticket.id} ticket={ticket} />
                ))}

              {/* Versão Mobile dos Tickets */}
              {isMobile && (
                <View style={styles.mobileTicketsDeck}>
                  <Text style={styles.mobileDeckHint}>TICKETS ALOCADOS NA GRADE:</Text>
                  <View style={styles.mobileTicketsGrid}>
                    {TICKETS_GRADE_CENTRAL.slice(0, 4).map((ticket) => (
                      <MateriaTicketCard key={ticket.id} ticket={ticket} isMobile />
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* COLUNA LATERAL DIREITA (Visível no Desktop Wide, fiel à composição Aflow) */}
            {isWide && (
              <View style={styles.sideWidgetsColumn}>
                {/* Widget 3: Resumo de Carga */}
                <View style={styles.sideWidgetCard}>
                  <View style={styles.widgetBadgeRow}>
                    <View style={styles.greenMiniTag}>
                      <Text style={styles.greenMiniTagText}>CARGA VALIDADA</Text>
                    </View>
                  </View>
                  <Text style={styles.widgetTitle}>360h Semestrais</Text>
                  <Text style={styles.widgetDesc}>
                    Dentro do limite regular do curso, com sexta à tarde livre.
                  </Text>
                </View>

                {/* Widget 4: Atenção / Checklist */}
                <View style={styles.sideWidgetCard}>
                  <View style={styles.widgetHeaderRow}>
                    <View style={styles.widgetSquareDotAmber} />
                    <Text style={styles.widgetTitle}>Checagem de Fluxo</Text>
                  </View>
                  <Text style={styles.widgetDesc}>
                    2 validações automáticas aplicadas nesta simulação:
                  </Text>
                  <View style={styles.checkItemRow}>
                    <View style={styles.checkBulletGreen} />
                    <Text style={styles.checkItemText}>Pré-requisitos cumpridos</Text>
                  </View>
                  <View style={styles.checkItemRow}>
                    <View style={styles.checkBulletGreen} />
                    <Text style={styles.checkItemText}>Troca PAT → ICC viável</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    backgroundColor: '#FAF9F5',
    width: '100%',
    borderBottomWidth: 2,
    borderBottomColor: '#E5E7EB',
    paddingTop: 34,
    paddingBottom: 56,
    position: 'relative',
    overflow: 'hidden',
  },
  container: {
    width: '100%',
    maxWidth: 1360,
    alignSelf: 'center',
    paddingHorizontal: 24,
    position: 'relative',
    zIndex: 2,
  },

  /* 1. Pílulas Meta */
  topPillsHeader: {
    alignItems: 'center',
    marginBottom: 18,
  },
  metaPillsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  editorialPill: {
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 5,
    backgroundColor: '#FFFFFF',
  },
  editorialPillPrimary: {
    backgroundColor: '#1349EB',
  },
  editorialPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#181826',
    letterSpacing: 0.8,
  },

  /* 2. Headline */
  headlineWrapper: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headlineTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#141529',
    letterSpacing: -1.4,
    lineHeight: 56,
    textAlign: 'center',
    marginBottom: 14,
  },
  headlineTitleMobile: {
    fontSize: 31,
    lineHeight: 37,
    letterSpacing: -0.8,
  },
  headlineBlue: {
    color: '#2356F6',
  },
  heroLeadText: {
    fontSize: 15.5,
    lineHeight: 23,
    color: '#4B5563',
    textAlign: 'center',
    maxWidth: 640,
  },
  heroLeadTextMobile: {
    fontSize: 14,
    lineHeight: 20,
  },

  /* 3. Botões CTA */
  ctaButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 42,
    flexWrap: 'wrap',
  },
  ctaButtonsRowMobile: {
    flexDirection: 'column',
    width: '100%',
    marginBottom: 28,
  },
  primaryCtaBtn: {
    backgroundColor: '#0F3528',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    paddingVertical: 13,
    paddingHorizontal: 26,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3px 3px 0px #1F1F1F',
          cursor: 'pointer',
        } as any)
      : {}),
  },
  primaryCtaBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  secondaryCtaBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    paddingVertical: 13,
    paddingHorizontal: 22,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3px 3px 0px #1F1F1F',
          cursor: 'pointer',
        } as any)
      : {}),
  },
  secondaryCtaBtnText: {
    color: '#1F1F1F',
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  /* 4. Palco em 3 Colunas */
  workspaceStage: {
    width: '100%',
    position: 'relative',
  },
  workspaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    position: 'relative',
    zIndex: 5,
  },
  workspaceRowStacked: {
    flexDirection: 'column',
  },

  /* Widgets Laterais */
  sideWidgetsColumn: {
    width: 228,
    gap: 16,
  },
  sideWidgetCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as any) : {}),
  },
  sideWidgetToggleCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as any) : {}),
  },
  widgetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  widgetSquareDotBlue: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: '#2356F6',
  },
  widgetSquareDotAmber: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: '#F1C321',
    borderWidth: 1,
    borderColor: '#1F1F1F',
  },
  widgetBadgeRow: {
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  greenMiniTag: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#009A5E',
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  greenMiniTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.5,
  },
  widgetTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#181826',
  },
  widgetMiniSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  widgetDesc: {
    fontSize: 11.5,
    lineHeight: 16.5,
    color: '#525866',
    marginTop: 4,
    marginBottom: 10,
  },
  miniSavedBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    padding: 8,
    marginBottom: 10,
  },
  miniSavedLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  miniSavedValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#181826',
    marginTop: 2,
  },
  widgetDarkBar: {
    backgroundColor: '#0F3528',
    borderRadius: 5,
    paddingVertical: 7,
    alignItems: 'center',
  },
  widgetDarkBarText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  toggleTrackOn: {
    width: 38,
    height: 22,
    borderRadius: 999,
    backgroundColor: '#009A5E',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 2.5,
  },
  toggleThumbOn: {
    width: 13,
    height: 13,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  checkItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 5,
  },
  checkBulletGreen: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: '#009A5E',
  },
  checkItemText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },

  /* Centro: Cronograma Principal */
  centerCalendarWrapper: {
    flex: 1,
    width: '100%',
    maxWidth: 860,
    position: 'relative',
  },
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '5px 5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 14,
    flexWrap: 'wrap',
    gap: 10,
  },
  calendarTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  calendarMonthTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#181826',
    letterSpacing: -0.7,
  },
  calendarMonthTitleMobile: {
    fontSize: 20,
  },
  conflictFreeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#009A5E',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
  },
  greenDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 999,
    backgroundColor: '#009A5E',
  },
  conflictFreeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.6,
  },
  calendarNavGroup: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 7,
    overflow: 'hidden',
  },
  calendarNavCenterBox: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#F8FAFC',
  },
  calendarNavCenterText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E293B',
  },

  /* Dias */
  daysHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 8,
    paddingHorizontal: 4,
  },
  dayHeaderCell: {
    flex: 1,
    alignItems: 'flex-end',
    paddingRight: 12,
  },
  dayHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  dayHeaderTextMuted: {
    color: '#94A3B8',
  },

  /* Células */
  calendarGridBody: {
    width: '100%',
  },
  calendarGridRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EAEEF4',
  },
  calendarGridRowLast: {
    borderBottomWidth: 0,
  },
  calendarCell: {
    flex: 1,
    height: 98,
    borderRightWidth: 1,
    borderRightColor: '#EAEEF4',
    paddingTop: 9,
    paddingRight: 12,
    alignItems: 'flex-end',
  },
  calendarCellMobile: {
    height: 52,
    paddingRight: 6,
    paddingTop: 5,
  },
  calendarCellLastCol: {
    borderRightWidth: 0,
    backgroundColor: '#FAFBFC',
  },
  cellSlotLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  cellSlotLabelMuted: {
    color: '#94A3B8',
  },

  /* Tickets */
  ticketAbsoluteWrap: {
    position: 'absolute',
  },
  ticketMobileWrap: {
    width: '48%',
    marginBottom: 10,
  },
  ticketOuterFrame: {
    borderRadius: 6,
    padding: 7,
    paddingBottom: 5,
    borderWidth: 1.8,
    borderColor: '#181826',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 6,
    position: 'relative',
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0px 8px 18px rgba(15, 23, 42, 0.18)',
        } as any)
      : {}),
  },
  ticketNotch: {
    position: 'absolute',
    bottom: 22,
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#181826',
    zIndex: 5,
  },
  ticketNotchLeft: {
    left: -6,
  },
  ticketNotchRight: {
    right: -6,
  },
  ticketInnerWindow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    padding: 8,
  },
  ticketTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  codigoBadge: {
    paddingHorizontal: 5.5,
    paddingVertical: 1.5,
    borderRadius: 3,
  },
  codigoBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  creditosText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#64748B',
  },
  materiaNome: {
    fontSize: 12,
    fontWeight: '900',
    color: '#181826',
    marginBottom: 5,
  },
  horarioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 5,
  },
  horarioChip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 3,
    paddingHorizontal: 4.5,
    paddingVertical: 1,
  },
  horarioChipText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  localText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#475569',
    flex: 1,
  },
  ticketBarcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 3,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 4,
  },
  statusTagText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#009A5E',
    flex: 1,
  },
  perforationDivider: {
    borderTopWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.5)',
    marginVertical: 4,
    marginHorizontal: 3,
  },
  ticketStubFooter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketStubText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.7,
  },

  /* Mobile Deck */
  mobileTicketsDeck: {
    marginTop: 16,
  },
  mobileDeckHint: {
    fontSize: 10,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 0.8,
    marginBottom: 10,
    textAlign: 'center',
  },
  mobileTicketsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});
