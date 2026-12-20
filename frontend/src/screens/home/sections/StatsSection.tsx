import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AnimatedCounter } from '../../../components/AnimatedCounter';
import { CartoonButton } from '../../../components/CartoonButton';
import { useInView } from '../../../hooks/useInView';

interface StatCardProps {
  endNumber: number;
  prefix?: string;
  tag: string;
  title: string;
  subtitle: string;
  captureDetails: string[];
  pillText: string;
  cardBg: string;
  accentColor: string;
  baseHeight: number;
  expandedHeight: number;
  isVisible: boolean;
  isMobile: boolean;
}

function StatCard({
  endNumber,
  prefix = '',
  tag,
  title,
  subtitle,
  captureDetails,
  pillText,
  cardBg,
  accentColor,
  baseHeight,
  expandedHeight,
  isVisible,
  isMobile,
}: StatCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [expandAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(expandAnim, {
      toValue: isHovered ? 1 : 0,
      duration: 240,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
  }, [isHovered, expandAnim]);

  const animatedHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [baseHeight, expandedHeight],
  });

  return (
    <Animated.View
      style={[
        styles.dockCardWrap,
        isMobile ? styles.dockCardWrapMobile : { height: animatedHeight },
      ]}
    >
      <Pressable
        onPress={() => setIsHovered((v) => !v)}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        style={[
          styles.dockCard,
          { backgroundColor: cardBg },
          isHovered && styles.dockCardHovered,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${title} - passe o mouse ou toque para ver detalhes da captura`}
      >
        <View style={{ zIndex: 2 }}>
          <Text style={styles.dockTag}>{tag}</Text>

          <View style={styles.numberRow}>
            <AnimatedCounter
              end={endNumber}
              prefix={prefix}
              trigger={isVisible}
              duration={1800}
              style={styles.dockNumber}
            />
          </View>

          <Text style={styles.dockTitle}>{title}</Text>
          <Text style={styles.dockSubtitle}>{subtitle}</Text>

          {isHovered && (
            <View style={styles.captureBox}>
              <Text style={styles.captureHeader}>DETALHES DA CAPTURA:</Text>
              {captureDetails.map((item, i) => (
                <Text key={i} style={styles.captureItem}>
                  + {item}
                </Text>
              ))}
            </View>
          )}
        </View>

        <View style={[styles.dockPill, { backgroundColor: accentColor }]}>
          <Text style={styles.dockPillText}>
            {isHovered ? pillText.toUpperCase() : '[ VER CAPTURA ]'}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function StatsSection() {
  const { width } = useWindowDimensions();
  const [sectionRef, isVisible] = useInView<View>({ threshold: 0.1 });
  const isMobile = width < 768;

  const handleOpenRepo = () => {
    const url = 'https://github.com/unbook-org/unbook-2';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(url).catch(() => {});
    }
  };

  return (
    <View ref={sectionRef} style={styles.sectionWrapper}>
      <View style={styles.container}>
        <View style={styles.badgeWrapper}>
          <View style={styles.badgePill}>
            <Text style={styles.badgePillText}>DADOS TRANSPARENTES AO VIVO DA UNB</Text>
          </View>
        </View>

        <Text style={[styles.mainTitle, isMobile && styles.mainTitleMobile]}>
          A UnB em Números Reais e Atualizados.
        </Text>
        <Text style={styles.mainSubtitle}>
          Passe o mouse sobre os blocos abaixo para expandir e ver os detalhes da captura direta do SIGAA.
        </Text>

        {/* Palco escuro com os 3 cards encaixados na base */}
        <View style={[styles.darkStage, isMobile && styles.darkStageMobile]}>
          <View style={styles.stageTopBar}>
            <Text style={styles.stageBrand}>UNBOOK • DATA PIPELINE</Text>
            <View style={styles.stageChipsRow}>
              <View style={styles.stageChip}>
                <Text style={styles.stageChipText}>DARCY</Text>
              </View>
              <View style={styles.stageChip}>
                <Text style={styles.stageChipText}>FGA</Text>
              </View>
              <View style={styles.stageChip}>
                <Text style={styles.stageChipText}>FCE</Text>
              </View>
              <View style={styles.stageChip}>
                <Text style={styles.stageChipText}>FUP</Text>
              </View>
            </View>
          </View>

          <View style={[styles.dockGrid, isMobile && styles.dockGridMobile]}>
            <StatCard
              endNumber={100}
              prefix="+"
              tag="Departamentos"
              title="unidades acadêmicas."
              subtitle="Faculdades, institutos e centros de todos os 4 campi da UnB."
              captureDetails={[
                'Mapeamento completo via busca_componentes.jsf',
                'Siglas e códigos oficiais sincronizados',
                'Separação automática entre Graduação e Pós',
              ]}
              pillText="4 campi integrados"
              cardBg="#9EEFB8"
              accentColor="#1F1F1F"
              baseHeight={250}
              expandedHeight={345}
              isVisible={isVisible}
              isMobile={isMobile}
            />

            <StatCard
              endNumber={16000}
              prefix="+"
              tag="Disciplinas"
              title="matérias cadastradas."
              subtitle="Ementas, créditos, pré-requisitos e turmas ofertadas em 2027.1."
              captureDetails={[
                'Leitura de vagas ofertadas e ocupadas ao vivo',
                'Histórico preservado (2026.2 + 2027.1)',
                'Árvore de pré-requisitos e equivalências',
              ]}
              pillText="Catálogo SIGAA 2027.1"
              cardBg="#C7B8FF"
              accentColor="#1F1F1F"
              baseHeight={280}
              expandedHeight={375}
              isVisible={isVisible}
              isMobile={isMobile}
            />

            <StatCard
              endNumber={2800}
              prefix="+"
              tag="Docentes"
              title="professores ativos."
              subtitle="Vínculos reais por turma (incluindo turmas com 2+ professores)."
              captureDetails={[
                'Tabela N:N turmas_professores sincronizada',
                'Avaliações atemporais ligadas ao docente',
                'Zero-Knowledge HMAC-SHA256 nas reviews',
              ]}
              pillText="Comunidade avaliada"
              cardBg="#FF6B2B"
              accentColor="#1F1F1F"
              baseHeight={315}
              expandedHeight={405}
              isVisible={isVisible}
              isMobile={isMobile}
            />
          </View>
        </View>

        <View style={styles.syncRow}>
          <View style={styles.syncDot} />
          <Text style={styles.syncText}>
            Sincronização contínua com os servidores do SIGAA • Semestre Letivo 2027.1
          </Text>
        </View>

        <View style={[styles.infoBanner, isMobile && styles.infoBannerMobile]}>
          <View style={styles.infoBannerLeft}>
            <Text style={styles.infoBannerTitle}>Transparência Total e Código Aberto</Text>
            <Text style={styles.infoBannerDesc}>
              Todos os scripts de extração, higienização e contagem estão disponíveis no repositório oficial do UnBook para auditoria da comunidade.
            </Text>
          </View>
          <CartoonButton variant="primary" size="md" showSlideArrow onPress={handleOpenRepo}>
            VER REPOSITÓRIO
          </CartoonButton>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    width: '100%',
    backgroundColor: '#141413',
    paddingVertical: 76,
    paddingHorizontal: 24,
  },
  container: {
    maxWidth: 1180,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  badgeWrapper: {
    marginBottom: 14,
  },
  badgePill: {
    backgroundColor: '#FAE100',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as object) : {}),
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#1F1F1F',
  },
  mainTitle: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.6,
  },
  mainTitleMobile: {
    fontSize: 28,
  },
  mainSubtitle: {
    fontSize: 15,
    color: '#A1A1AA',
    textAlign: 'center',
    maxWidth: 660,
    lineHeight: 22,
    marginBottom: 36,
  },
  darkStage: {
    width: '100%',
    backgroundColor: '#1F1F1F',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#3A3A36',
    paddingTop: 22,
    paddingHorizontal: 24,
    paddingBottom: 0,
    minHeight: 450,
    justifyContent: 'space-between',
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ boxShadow: '8px 8px 0px #000000' } as object) : {}),
  },
  darkStageMobile: {
    paddingHorizontal: 14,
    minHeight: 'auto' as unknown as number,
  },
  stageTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  stageBrand: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  stageChipsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  stageChip: {
    backgroundColor: '#2E2E2B',
    borderWidth: 1,
    borderColor: '#4A4A46',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  stageChipText: {
    color: '#E5E7EB',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  dockGrid: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    width: '100%',
  },
  dockGridMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    paddingBottom: 16,
  },
  dockCardWrap: {
    flex: 1,
  },
  dockCardWrapMobile: {
    width: '100%',
  },
  dockCard: {
    flex: 1,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    padding: 22,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: '#1F1F1F',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'filter 0.2s ease',
        } as object)
      : {}),
  },
  dockCardHovered: {
    zIndex: 4,
  },
  dockTag: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1F1F1F',
    marginBottom: 4,
  },
  numberRow: {
    marginBottom: 4,
  },
  dockNumber: {
    fontSize: 34,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: -1,
  },
  dockTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F1F1F',
    marginBottom: 6,
  },
  dockSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: 'rgba(31, 31, 31, 0.82)',
    fontWeight: '600',
  },
  captureBox: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(31, 31, 31, 0.25)',
    gap: 4,
  },
  captureHeader: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: '#1F1F1F',
    marginBottom: 2,
  },
  captureItem: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F1F1F',
    lineHeight: 17,
  },
  dockPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 16,
  },
  dockPillText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 22,
    marginBottom: 28,
  },
  syncDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#009A5E',
  },
  syncText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#A1A1AA',
  },
  infoBanner: {
    width: '100%',
    backgroundColor: '#1F1F1F',
    borderWidth: 2,
    borderColor: '#3A3A36',
    borderRadius: 8,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
    ...(Platform.OS === 'web' ? ({ boxShadow: '5px 5px 0px #000000' } as object) : {}),
  },
  infoBannerMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  infoBannerLeft: {
    flex: 1,
    gap: 4,
  },
  infoBannerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  infoBannerDesc: {
    fontSize: 13.5,
    color: '#D4D4D8',
    lineHeight: 20,
  },
});
