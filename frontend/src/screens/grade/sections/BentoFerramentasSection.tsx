import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path, Line, Circle } from 'react-native-svg';

const FERRAMENTAS_CHIPS_L1 = [
  { nome: 'Mochila de Turmas', cor: '#2356F6' },
  { nome: 'Bloqueio do Almoço RU', cor: '#009A5E' },
  { nome: 'Filtro por Campus', cor: '#181826' },
  { nome: 'Copiar Códigos SIGAA', cor: '#D97706' },
];

const FERRAMENTAS_CHIPS_L2 = [
  { nome: 'Alerta de Deslocamento', cor: '#E11D48' },
  { nome: 'Histórico de Menções', cor: '#2356F6' },
  { nome: 'Exportar PDF / Imagem', cor: '#009A5E' },
  { nome: 'Trava de Créditos', cor: '#7C3AED' },
];

export function BentoFerramentasSection() {
  const { width } = useWindowDimensions();
  const isMobile = width < 880;

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        {/* Cabeçalho Centralizado (fiel à seção "About Aflow") */}
        <View style={styles.header}>
          <View style={styles.kickerRow}>
            <View style={styles.kickerSquare} />
            <Text style={styles.kickerText}>FERRAMENTAS DO PLANEJADOR</Text>
          </View>
          <Text style={[styles.title, isMobile && styles.titleMobile]}>
            Monte sua matrícula com precisão{'\n'}e recursos pensados para a UnB
          </Text>
          <Text style={styles.subtitle}>
            Mais do que uma tabela vazia: combine avaliações reais de docentes, variações de planos e travas inteligentes em um único painel.
          </Text>
        </View>

        {/* BENTO LINHA 1: [ CARD LARGO (58%) | CARD ESCURO VERDE UNB (42%) ] */}
        <View style={[styles.bentoRow, isMobile && styles.bentoRowMobile]}>
          {/* Card 1: Planos Ramificados A, B e C */}
          <View style={[styles.bentoCardLight, styles.bentoFlexWide]}>
            <Text style={styles.cardHeading}>Planos Ramificados (A, B e C)</Text>
            <Text style={styles.cardDesc}>
              Crie variações a partir da sua Mochila de Turmas para não travar caso uma disciplina feche vagas na Matrícula Web.
            </Text>

            {/* Diagrama Visual de Ramificação de Grade */}
            <View style={styles.branchCanvas}>
              {/* Nó Origem */}
              <View style={styles.branchOriginNode}>
                <View style={[styles.nodeBadge, { backgroundColor: '#2356F6' }]} />
                <View>
                  <Text style={styles.nodeMiniLabel}>MOCHILA</Text>
                  <Text style={styles.nodeTitleText}>6 Turmas</Text>
                </View>
              </View>

              {/* Linhas Conectoras SVG */}
              {!isMobile && (
                <Svg width={96} height={84} viewBox="0 0 96 84">
                  <Path
                    d="M 0 42 C 42 42, 42 18, 92 18"
                    stroke="#94A3B8"
                    strokeWidth="1.8"
                    fill="none"
                  />
                  <Path
                    d="M 0 42 C 42 42, 42 66, 92 66"
                    stroke="#94A3B8"
                    strokeWidth="1.8"
                    fill="none"
                  />
                  <Circle cx="4" cy="42" r="3.5" fill="#2356F6" />
                  <Circle cx="92" cy="18" r="3.5" fill="#009A5E" />
                  <Circle cx="92" cy="66" r="3.5" fill="#D97706" />
                </Svg>
              )}

              {/* Nós Destino */}
              <View style={styles.branchTargetsCol}>
                <View style={styles.branchTargetNode}>
                  <View style={[styles.nodeBadge, { backgroundColor: '#009A5E' }]} />
                  <Text style={styles.nodeTitleText}>Plano A • Manhã Livre</Text>
                </View>
                <View style={styles.branchTargetNode}>
                  <View style={[styles.nodeBadge, { backgroundColor: '#F1C321' }]} />
                  <Text style={styles.nodeTitleText}>Plano B • Reserva Cálculo</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Card 2: Card Escuro Verde UnB com Tickets Flutuantes */}
          <View style={[styles.bentoCardDark, styles.bentoFlexNarrow]}>
            <View style={styles.darkTextGroup}>
              <Text style={styles.darkStatTitle}>2.100+ Matérias</Text>
              <Text style={styles.darkStatDesc}>
                Catálogo sincronizado com turmas, créditos, pré-requisitos e índice histórico de menções de cada professor.
              </Text>
            </View>

            {/* Mini Tiles de Códigos Flutuantes */}
            <View style={styles.floatingCodesRow}>
              <View style={[styles.codeTile, { transform: [{ rotate: '-6deg' }] }]}>
                <Text style={[styles.codeTileText, { color: '#2356F6' }]}>MAT0025</Text>
              </View>
              <View style={[styles.codeTile, { transform: [{ rotate: '4deg' }] }]}>
                <Text style={[styles.codeTileText, { color: '#009A5E' }]}>CIC0004</Text>
              </View>
              <View style={[styles.codeTile, { transform: [{ rotate: '-3deg' }] }]}>
                <Text style={[styles.codeTileText, { color: '#D97706' }]}>FGA0158</Text>
              </View>
            </View>
          </View>
        </View>

        {/* BENTO LINHA 2: [ CARD ESTREITO (42%) | CARD LARGO CHIPS (58%) ] */}
        <View style={[styles.bentoRow, isMobile && styles.bentoRowMobile]}>
          {/* Card 3: Checagem de Pré-requisitos e Créditos */}
          <View style={[styles.bentoCardLight, styles.bentoFlexNarrow]}>
            <Text style={styles.cardHeading}>Validação de Fluxo & Limites</Text>
            <Text style={styles.cardDesc}>
              Verifica automaticamente cadeia de pré-requisitos e limites mínimo e máximo de créditos do seu curso.
            </Text>

            <View style={styles.verifiedToastCard}>
              <View style={styles.verifiedCheckCircle}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M20 6L9 17l-5-5"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.verifiedTitle}>Requisitos e créditos validados</Text>
                <Text style={styles.verifiedSub}>
                  24 de 32 créditos máximos • Nenhum bloqueio de corrente
                </Text>
              </View>
            </View>
          </View>

          {/* Card 4: Mais Recursos Integrados */}
          <View style={[styles.bentoCardLight, styles.bentoFlexWide]}>
            <Text style={styles.cardHeading}>Mais ferramentas em um só lugar</Text>
            <Text style={styles.cardDesc}>
              Guarde turmas direto da página de avaliações na sua Mochila e ative recursos feitos sob medida para a rotina universitária.
            </Text>

            <View style={styles.toolsGridWrap}>
              <View style={styles.toolsChipRow}>
                {FERRAMENTAS_CHIPS_L1.map((chip) => (
                  <View key={chip.nome} style={styles.toolChip}>
                    <View style={[styles.toolChipIconSq, { backgroundColor: chip.cor }]} />
                    <Text style={styles.toolChipLabel}>{chip.nome}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.toolsChipRow}>
                {FERRAMENTAS_CHIPS_L2.map((chip) => (
                  <View key={chip.nome} style={styles.toolChip}>
                    <View style={[styles.toolChipIconSq, { backgroundColor: chip.cor }]} />
                    <Text style={styles.toolChipLabel}>{chip.nome}</Text>
                  </View>
                ))}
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
    backgroundColor: '#FFFFFF',
    width: '100%',
    paddingTop: 32,
    paddingBottom: 76,
  },
  container: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 42,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  kickerSquare: {
    width: 9,
    height: 9,
    borderRadius: 2,
    backgroundColor: '#009A5E',
  },
  kickerText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 1,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#141529',
    textAlign: 'center',
    lineHeight: 43,
    letterSpacing: -0.9,
    marginBottom: 12,
  },
  titleMobile: {
    fontSize: 26,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 620,
  },

  /* Bento Rows */
  bentoRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 20,
  },
  bentoRowMobile: {
    flexDirection: 'column',
  },
  bentoFlexWide: {
    flex: 1.38,
  },
  bentoFlexNarrow: {
    flex: 1,
  },

  /* Card Claro Padrão UnBook */
  bentoCardLight: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 14,
    padding: 28,
    justifyContent: 'space-between',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as any) : {}),
  },

  /* Card Escuro Verde UnB */
  bentoCardDark: {
    backgroundColor: '#0F3528',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 14,
    padding: 28,
    justifyContent: 'space-between',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as any) : {}),
  },
  cardHeading: {
    fontSize: 22,
    fontWeight: '900',
    color: '#181826',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#525866',
    marginBottom: 22,
  },

  /* Diagrama Branch */
  branchCanvas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 16,
    flexWrap: 'wrap',
    gap: 10,
  },
  branchOriginNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  nodeBadge: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  nodeMiniLabel: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  nodeTitleText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#181826',
  },
  branchTargetsCol: {
    gap: 10,
  },
  branchTargetNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  /* Dark Card Internals */
  darkTextGroup: {
    marginBottom: 20,
  },
  darkStatTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  darkStatDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#D1FAE5',
  },
  floatingCodesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  codeTile: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  codeTileText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  /* Toast de Validação */
  verifiedToastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 10,
    padding: 14,
  },
  verifiedCheckCircle: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: '#009A5E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#181826',
  },
  verifiedSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },

  /* Chips de Ferramentas */
  toolsGridWrap: {
    gap: 10,
  },
  toolsChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  toolChipIconSq: {
    width: 10,
    height: 10,
    borderRadius: 2.5,
  },
  toolChipLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
  },
});
