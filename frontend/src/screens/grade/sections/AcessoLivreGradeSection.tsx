import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

const CHECKLIST_ESQ = [
  'Mochila de Turmas integrada',
  'Múltiplos planos (A, B e C)',
  'Simulações ilimitadas',
];

const CHECKLIST_DIR = [
  'Tradução instantânea SIGAA',
  'Sugestão de turmas sem choque',
  'Exportação rápida de códigos',
];

function CheckDotIcon() {
  return (
    <View style={styles.checkDotCircle}>
      <Svg width={10} height={10} viewBox="0 0 24 24" fill="none">
        <Path
          d="M20 6L9 17l-5-5"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

export function AcessoLivreGradeSection() {
  const { width } = useWindowDimensions();
  const isMobile = width < 900;

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        <View style={[styles.splitRow, isMobile && styles.splitRowMobile]}>
          {/* COLUNA ESQUERDA: TÍTULO + CHECKLIST EM DUAS COLUNAS */}
          <View style={styles.leftCol}>
            <View style={styles.kickerRow}>
              <View style={styles.kickerGreenSq} />
              <Text style={styles.kickerText}>ACESSO ABERTO • COMUNIDADE UNB</Text>
            </View>

            <Text style={[styles.title, isMobile && styles.titleMobile]}>
              Acesso transparente e gratuito{'\n'}para todos os estudantes
            </Text>

            <Text style={styles.description}>
              Todas as ferramentas de planejamento, validação de pré-requisitos, leitura de códigos e Mochila de Turmas são abertas e mantidas pela comunidade universitária.
            </Text>

            <View style={[styles.checksTwoCol, isMobile && styles.checksOneCol]}>
              <View style={styles.checksBox}>
                {CHECKLIST_ESQ.map((item) => (
                  <View key={item} style={styles.checkLine}>
                    <CheckDotIcon />
                    <Text style={styles.checkText}>{item}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.checksBox}>
                {CHECKLIST_DIR.map((item) => (
                  <View key={item} style={styles.checkLine}>
                    <CheckDotIcon />
                    <Text style={styles.checkText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* COLUNA DIREITA: CARD ESCURO DESTACADO (FIEL AO BLOCO DIREITO DO AFLOW) */}
          <View style={styles.rightCol}>
            <View style={styles.cardStackContainer}>
              {/* Cartão verde menta deslocado atrás */}
              <View style={styles.mintOffsetBacking} />

              {/* Cartão Principal Verde Escuro */}
              <View style={styles.darkFeatureCard}>
                <View style={styles.cardWhitePill}>
                  <View style={styles.pillMiniSq} />
                  <Text style={styles.cardWhitePillText}>Estudante UnB</Text>
                </View>

                <View style={styles.bigPriceRow}>
                  <Text style={styles.bigGreenHighlight}>R$ 0</Text>
                  <Text style={styles.perSemesterSub}>/ Semestre</Text>
                </View>

                <Text style={styles.darkCardBody}>
                  Organize sua Mochila de Turmas, teste combinações de horários e prepare sua Matrícula Web sem anúncios nem mensalidades.
                </Text>

                {/* 4 Barras Indicadoras Inferiores */}
                <View style={styles.bottomBarsRow}>
                  <View style={[styles.bottomBarSegment, styles.bottomBarActive]} />
                  <View style={[styles.bottomBarSegment, styles.bottomBarActive]} />
                  <View style={[styles.bottomBarSegment, styles.bottomBarActive]} />
                  <View style={styles.bottomBarSegment} />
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
    backgroundColor: '#FAF9F5',
    width: '100%',
    paddingVertical: 80,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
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
    justifyContent: 'space-between',
    gap: 48,
  },
  splitRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 36,
  },

  /* Coluna Esquerda */
  leftCol: {
    flex: 1.15,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  kickerGreenSq: {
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
    marginBottom: 24,
    maxWidth: 540,
  },
  checksTwoCol: {
    flexDirection: 'row',
    gap: 16,
  },
  checksOneCol: {
    flexDirection: 'column',
  },
  checksBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 16,
    gap: 12,
  },
  checkLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkDotCircle: {
    width: 18,
    height: 18,
    borderRadius: 999,
    backgroundColor: '#0F3528',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },

  /* Coluna Direita */
  rightCol: {
    flex: 0.9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardStackContainer: {
    width: '100%',
    maxWidth: 400,
    position: 'relative',
  },
  mintOffsetBacking: {
    position: 'absolute',
    top: 16,
    left: 18,
    right: -14,
    bottom: -14,
    backgroundColor: '#CFF2DE',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
  },
  darkFeatureCard: {
    backgroundColor: '#0F3528',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    padding: 32,
    transform: [{ rotate: '-2deg' }],
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 6,
  },
  cardWhitePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 18,
  },
  pillMiniSq: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: '#009A5E',
  },
  cardWhitePillText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F3528',
  },
  bigPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 14,
  },
  bigGreenHighlight: {
    fontSize: 48,
    fontWeight: '900',
    color: '#4ADE80',
    letterSpacing: -1.5,
  },
  perSemesterSub: {
    fontSize: 15,
    fontWeight: '800',
    color: '#86EFAC',
  },
  darkCardBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#D1FAE5',
    marginBottom: 26,
  },
  bottomBarsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  bottomBarSegment: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  bottomBarActive: {
    backgroundColor: '#FFFFFF',
  },
});
