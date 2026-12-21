import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

function StarIcon({ color = '#F1C321', size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </Svg>
  );
}

function CheckShieldIcon({ size = 18, color = '#009A5E' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#E8F8F0"
      />
      <Path
        d="M9 12l2 2 4-4"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function AvaliacoesSincerasSection() {
  const { width } = useWindowDimensions();
  const isMobile = width < 960;
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        <View style={[styles.twoColumnsLayout, isMobile && styles.twoColumnsMobile]}>
          {/* ============================================================ */}
          {/* COLUNA ESQUERDA: TEXTO EXPLICATIVO RICO E APROFUNDADO        */}
          {/* ============================================================ */}
          <View style={styles.leftTextColumn}>
            <View style={styles.badgeRow}>
              <View style={styles.badgePill}>
                <Text style={styles.badgePillText}>AVALIAÇÕES & REVIEWS REAIS</Text>
              </View>
              <View style={styles.verifiedPill}>
                <CheckShieldIcon size={14} color="#009A5E" />
                <Text style={styles.verifiedPillText}>100% DISCENTES VERIFICADOS</Text>
              </View>
            </View>

            <Text style={styles.mainTitle}>
              A voz sincera de quem realmente sentou na cadeira
            </Text>

            <Text style={styles.leadParagraph}>
              No SIGAA da UnB, você só enxerga o código formal da turma e o nome do professor.
              O UnBook revela a realidade prática do semestre: se o docente segue o cronograma,
              se as provas cobram o conteúdo das listas e qual é a distribuição real de menções de SS a SR.
            </Text>

            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <View style={[styles.featureIconBox, { backgroundColor: '#F1C321' }]}>
                  <Text style={styles.featureIconText}>★</Text>
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>Foco Didático, Sem Ofensas Pessoais</Text>
                  <Text style={styles.featureDesc}>
                    Nossa moderação proíbe difamações. Avaliamos critérios de ensino: clareza na lousa,
                    previsibilidade de datas e coerência na correção de provas e trabalhos.
                  </Text>
                </View>
              </View>

              <View style={styles.featureItem}>
                <View style={[styles.featureIconBox, { backgroundColor: '#009A5E' }]}>
                  <Text style={[styles.featureIconText, { color: '#FFFFFF' }]}>%</Text>
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>Distribuição Real de Menções (SS a SR)</Text>
                  <Text style={styles.featureDesc}>
                    Chega de surpresas no fim do semestre. Veja o histórico percentual de aprovação de cada turma
                    para balancear disciplinas teóricas pesadas com matérias mais tranquilas.
                  </Text>
                </View>
              </View>

              <View style={styles.featureItem}>
                <View style={[styles.featureIconBox, { backgroundColor: '#1349EB' }]}>
                  <Text style={[styles.featureIconText, { color: '#FFFFFF' }]}>⚡</Text>
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>Análise UnBook com Inteligência Artificial</Text>
                  <Text style={styles.featureDesc}>
                    Modelos de linguagem sintetizam centenas de relatos em relatórios executivos de 30 segundos,
                    destacando pontos fortes e dicas de sobrevivência sem sobrecarregar sua leitura.
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.statsFooter}>
              <View style={styles.statMiniCard}>
                <Text style={styles.statMiniNumber}>+8.400</Text>
                <Text style={styles.statMiniLabel}>Relatos Acadêmicos</Text>
              </View>
              <View style={styles.statMiniCard}>
                <Text style={styles.statMiniNumber}>94.2%</Text>
                <Text style={styles.statMiniLabel}>Acurácia Reconhecida</Text>
              </View>
              <View style={styles.statMiniCard}>
                <Text style={styles.statMiniNumber}>4 Campi</Text>
                <Text style={styles.statMiniLabel}>Darcy, FGA, FCE e FUP</Text>
              </View>
            </View>
          </View>

          {/* ============================================================ */}
          {/* COLUNA DIREITA: LEQUE DE CARDS INCLINADOS (FAN STACKED CARDS)*/}
          {/* ============================================================ */}
          <View style={styles.rightCardsColumn}>
            <View style={styles.fanCardsContainer}>
              {/* CARD 1: Preto (À esquerda, inclinado a -7°) */}
              <View
                // @ts-ignore
                onMouseEnter={() => setHoveredCard(1)}
                // @ts-ignore
                onMouseLeave={() => setHoveredCard(null)}
                style={[
                  styles.fanCard,
                  styles.cardBlack,
                  hoveredCard === 1 && styles.cardElevated,
                ]}
              >
                <View style={styles.cardStarsRow}>
                  <StarIcon color="#F1C321" />
                  <StarIcon color="#F1C321" />
                  <StarIcon color="#F1C321" />
                  <StarIcon color="#F1C321" />
                  <StarIcon color="#F1C321" />
                </View>
                <Text style={styles.cardTextWhite}>
                  &ldquo;As provas do Rispoli seguem exatamente as listas de exercícios.
                  Quem faz todos os exercícios com antecedência e não falta aula tira SS sem susto no fim do semestre!&rdquo;
                </Text>
                <View style={styles.cardAuthorRow}>
                  <View style={styles.authorAvatar}>
                    <Text style={styles.authorAvatarText}>RA</Text>
                  </View>
                  <View>
                    <Text style={styles.authorNameWhite}>Rodrigo A.</Text>
                    <Text style={styles.authorCourseWhite}>Eng. Automotiva • FGA</Text>
                  </View>
                  <View style={styles.mencaoBadgeSS}>
                    <Text style={styles.mencaoText}>SS</Text>
                  </View>
                </View>
              </View>

              {/* CARD 2: Lilás / Roxo Vibrante (Topo centro, inclinado a +4°) */}
              <View
                // @ts-ignore
                onMouseEnter={() => setHoveredCard(2)}
                // @ts-ignore
                onMouseLeave={() => setHoveredCard(null)}
                style={[
                  styles.fanCard,
                  styles.cardPurple,
                  hoveredCard === 2 && styles.cardElevated,
                ]}
              >
                <View style={styles.cardStarsRow}>
                  <StarIcon color="#FFFFFF" />
                  <StarIcon color="#FFFFFF" />
                  <StarIcon color="#FFFFFF" />
                  <StarIcon color="#FFFFFF" />
                  <StarIcon color="#FFFFFF" />
                </View>
                <Text style={styles.cardTextWhite}>
                  &ldquo;FSO com o professor é muito puxado, exige código em C na ponta do lápis e gerência de processos.
                  Mas a didática dele compensa cada hora no laboratório do CIC!&rdquo;
                </Text>
                <View style={styles.cardAuthorRow}>
                  <View style={[styles.authorAvatar, { backgroundColor: '#FFFFFF' }]}>
                    <Text style={[styles.authorAvatarText, { color: '#7A5AF8' }]}>MC</Text>
                  </View>
                  <View>
                    <Text style={styles.authorNameWhite}>Mariana C.</Text>
                    <Text style={styles.authorCourseWhite}>Ciência da Computação • Darcy</Text>
                  </View>
                  <View style={styles.mencaoBadgeMS}>
                    <Text style={styles.mencaoText}>MS</Text>
                  </View>
                </View>
              </View>

              {/* CARD 3: Chartreuse / Verde-Limão (Frente à direita, inclinado a +9°) */}
              <View
                // @ts-ignore
                onMouseEnter={() => setHoveredCard(3)}
                // @ts-ignore
                onMouseLeave={() => setHoveredCard(null)}
                style={[
                  styles.fanCard,
                  styles.cardChartreuse,
                  hoveredCard === 3 && styles.cardElevated,
                ]}
              >
                <View style={styles.cardStarsRow}>
                  <StarIcon color="#1F1F1F" />
                  <StarIcon color="#1F1F1F" />
                  <StarIcon color="#1F1F1F" />
                  <StarIcon color="#1F1F1F" />
                  <StarIcon color="#1F1F1F" />
                </View>
                <Text style={styles.cardTextBlack}>
                  &ldquo;Muita leitura densa e fichamentos quinzenais, mas os debates em sala de aula são de altíssimo nível.
                  Professor acessível e super justo na correção final.&rdquo;
                </Text>
                <View style={styles.cardAuthorRow}>
                  <View style={[styles.authorAvatar, { backgroundColor: '#1F1F1F' }]}>
                    <Text style={[styles.authorAvatarText, { color: '#D4ED31' }]}>BF</Text>
                  </View>
                  <View>
                    <Text style={styles.authorNameBlack}>Bruno F.</Text>
                    <Text style={styles.authorCourseBlack}>Relações Internacionais • IPOL</Text>
                  </View>
                  <View style={styles.mencaoBadgeSSDark}>
                    <Text style={styles.mencaoTextLight}>SS</Text>
                  </View>
                </View>
              </View>

              {/* CARD 4: Branco com borda e sombra no fundo */}
              <View
                // @ts-ignore
                onMouseEnter={() => setHoveredCard(4)}
                // @ts-ignore
                onMouseLeave={() => setHoveredCard(null)}
                style={[
                  styles.fanCard,
                  styles.cardWhite,
                  hoveredCard === 4 && styles.cardElevated,
                ]}
              >
                <View style={styles.cardStarsRow}>
                  <StarIcon color="#1349EB" />
                  <StarIcon color="#1349EB" />
                  <StarIcon color="#1349EB" />
                  <StarIcon color="#1349EB" />
                  <StarIcon color="#1349EB" />
                </View>
                <Text style={styles.cardTextDark}>
                  &ldquo;O UnBook me salvou de pegar duas matérias pesadíssimas no mesmo semestre.
                  Consultei os horários e o histórico de menções antes da matrícula e passei direto!&rdquo;
                </Text>
                <View style={styles.cardAuthorRow}>
                  <View style={[styles.authorAvatar, { backgroundColor: '#1349EB' }]}>
                    <Text style={[styles.authorAvatarText, { color: '#FFFFFF' }]}>TL</Text>
                  </View>
                  <View>
                    <Text style={styles.authorNameBlack}>Thiago L.</Text>
                    <Text style={styles.authorCourseDark}>Engenharia de Software • FGA</Text>
                  </View>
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
    backgroundColor: '#FFFFFF',
    paddingVertical: 72,
    paddingHorizontal: 20,
    borderBottomWidth: 3,
    borderColor: '#1F1F1F',
    overflow: 'hidden',
  },
  container: {
    maxWidth: 1200,
    width: '100%',
    marginHorizontal: 'auto',
  },
  twoColumnsLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 48,
  },
  twoColumnsMobile: {
    flexDirection: 'column',
    gap: 40,
  },

  /* Coluna Esquerda */
  leftTextColumn: {
    flex: 1.1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  badgePill: {
    backgroundColor: '#F1C321',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  badgePillText: {
    color: '#1F1F1F',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F8F0',
    borderWidth: 1.5,
    borderColor: '#009A5E',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
  },
  verifiedPillText: {
    color: '#009A5E',
    fontWeight: '800',
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  mainTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#1F1F1F',
    lineHeight: 42,
    letterSpacing: -0.8,
    marginBottom: 18,
  },
  leadParagraph: {
    fontSize: 15.5,
    color: '#555555',
    lineHeight: 25,
    marginBottom: 28,
  },

  featuresList: {
    gap: 18,
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  featureIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2.5, height: 2.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  featureIconText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#1F1F1F',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 13,
    color: '#666666',
    lineHeight: 19.5,
  },

  statsFooter: {
    flexDirection: 'row',
    gap: 14,
    borderTopWidth: 2,
    borderColor: '#F0ECE1',
    paddingTop: 22,
    flexWrap: 'wrap',
  },
  statMiniCard: {
    flex: 1,
    minWidth: 100,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: '#E6E1D3',
    borderRadius: 8,
    padding: 12,
  },
  statMiniNumber: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1F1F1F',
    marginBottom: 2,
  },
  statMiniLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#777777',
  },

  /* Coluna Direita (Fan Cards) */
  rightCardsColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 540,
    paddingVertical: 16,
  },
  fanCardsContainer: {
    position: 'relative',
    width: '100%',
    maxWidth: 580,
    height: 510,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fanCard: {
    position: 'absolute',
    width: 270,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    padding: 18,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition:
            'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease',
        } as any)
      : {}),
  },
  cardElevated: {
    zIndex: 10,
    transform: [{ scale: 1.04 }, { translateY: -8 }],
    shadowOffset: { width: 8, height: 8 },
  },

  /* Variações de cores e rotações dos cards */
  cardBlack: {
    backgroundColor: '#1F1F1F',
    top: 12,
    left: 0,
    zIndex: 3,
    transform: [{ rotate: '-5deg' }],
  },
  cardPurple: {
    backgroundColor: '#7A5AF8',
    top: 0,
    right: 0,
    zIndex: 2,
    transform: [{ rotate: '4deg' }],
  },
  cardChartreuse: {
    backgroundColor: '#D4ED31',
    bottom: 4,
    right: 4,
    zIndex: 4,
    transform: [{ rotate: '5deg' }],
  },
  cardWhite: {
    backgroundColor: '#FFFFFF',
    bottom: 18,
    left: 12,
    zIndex: 1,
    transform: [{ rotate: '-2deg' }],
  },

  cardStarsRow: {
    flexDirection: 'row',
    gap: 3,
    marginBottom: 10,
  },
  cardTextWhite: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#FFFFFF',
    fontWeight: '500',
    marginBottom: 14,
  },
  cardTextBlack: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#1F1F1F',
    fontWeight: '600',
    marginBottom: 14,
  },
  cardTextDark: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#444444',
    fontWeight: '500',
    marginBottom: 14,
  },

  cardAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingTop: 10,
  },
  authorAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#383838',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorAvatarText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  authorNameWhite: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  authorCourseWhite: {
    fontSize: 10,
    color: '#D1D5DB',
  },
  authorNameBlack: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  authorCourseBlack: {
    fontSize: 10,
    color: '#4B5563',
  },
  authorCourseDark: {
    fontSize: 10,
    color: '#777777',
  },
  mencaoBadgeSS: {
    marginLeft: 'auto',
    backgroundColor: '#009A5E',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#1F1F1F',
  },
  mencaoBadgeMS: {
    marginLeft: 'auto',
    backgroundColor: '#1349EB',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#1F1F1F',
  },
  mencaoBadgeSSDark: {
    marginLeft: 'auto',
    backgroundColor: '#1F1F1F',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  mencaoText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  mencaoTextLight: {
    fontSize: 10,
    fontWeight: '900',
    color: '#D4ED31',
  },
});
