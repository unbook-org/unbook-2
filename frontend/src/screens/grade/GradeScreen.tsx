import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Modal,
  View,
  Text,
  Pressable,
  Platform,
} from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { theme } from '../../constants/theme';
import { CartoonButton } from '../../components/CartoonButton';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { Footer } from '../../components/Footer';
import { CubeTransition } from '../../components/CubeTransition';
import { ScrollRevealView } from '../../components/ScrollRevealView';
import { ModalEmDesenvolvimento } from '../../components/EmDesenvolvimento';
import { useScrollToPendingSection } from '../../hooks/useScrollToPendingSection';
import {
  GradeHeroSection,
  InstitutosStripSection,
  BentoFerramentasSection,
  ComoLerCodigosSection,
  PreviaConflitoAnimadaSection,
  AcessoLivreGradeSection,
  CtaGradeSection,
} from './sections';

export interface GradeScreenProps {
  onNavigateHome: () => void;
  onNavigateComoFunciona: () => void;
  onNavigateComoAjudar: () => void;
  onNavigateExplore?: () => void;
  onSelectMateria?: (codigo: string) => void;
}

const SUGESTOES_INICIAIS = [
  { codigo: 'CIC0004', nome: 'Algoritmos e Programação de Computadores', horario: '246M12' },
  { codigo: 'MAT0025', nome: 'Cálculo 1', horario: '356M34' },
  { codigo: 'FGA0158', nome: 'Orientação a Objetos', horario: '35T45' },
  { codigo: 'CIC0090', nome: 'Estruturas de Dados', horario: '24T23' },
];

export function GradeScreen({
  onNavigateHome,
  onNavigateComoFunciona,
  onNavigateComoAjudar,
  onNavigateExplore,
  onSelectMateria,
}: GradeScreenProps) {
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [devModalOpen, setDevModalOpen] = useState(false);
  const [campusSelecionado, setCampusSelecionado] = useState<'Darcy' | 'FGA' | 'FCE' | 'FAL'>('Darcy');

  useScrollToPendingSection();

  const handleOpenExplore = () => {
    setStartModalOpen(false);
    if (onNavigateExplore) {
      onNavigateExplore();
    } else {
      onNavigateHome();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <NewsBanner />
        <Navbar
          onPressLogo={onNavigateHome}
          onPressExplore={onNavigateExplore || onNavigateHome}
          onPressSchedule={() => {}}
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={onNavigateComoAjudar}
        />

        {/* 1. HERO: CALENDÁRIO QUADRICULADO GRANDE + 4 CARDS DE SEMESTRES ANTERIORES EM LEQUE */}
        <View nativeID="grade-hero">
          <GradeHeroSection
            onPressStartBuilding={() => setDevModalOpen(true)}
            onPressExploreCatalog={handleOpenExplore}
          />
        </View>

        <CubeTransition
          color={theme.colors.secondary}
          targetBgColor="#FAF9F5"
          direction="up"
        />

        {/* 2. FAIXA DE INSTITUTOS E CAMPI UNB */}
        <InstitutosStripSection />

        <CubeTransition
          color={theme.colors.secondary}
          targetBgColor="#FFFFFF"
          direction="down"
        />

        {/* 3. BENTO GRID DE FERRAMENTAS DO PLANEJADOR */}
        <View nativeID="grade-ferramentas">
          <ScrollRevealView index={0}>
            <BentoFerramentasSection />
          </ScrollRevealView>
        </View>

        <CubeTransition
          color="#FFFFFF"
          targetBgColor="#F5F6F8"
          direction="down"
          flipX
        />

        {/* 4. COMO LER OS CÓDIGOS DA UNB (ESQUERDA) + CONTEÚDO DO DIA (DIREITA) */}
        <View nativeID="grade-codigos">
          <ScrollRevealView index={1}>
            <ComoLerCodigosSection />
          </ScrollRevealView>
        </View>

        <CubeTransition
          color="#F5F6F8"
          targetBgColor="#FFFFFF"
          direction="down"
        />

        {/* 5. PRÉVIA ANIMADA DE CONFLITO (TREMOR + BORDA VERMELHA) + MAIS FERRAMENTAS */}
        <View nativeID="grade-conflito">
          <ScrollRevealView index={2}>
            <PreviaConflitoAnimadaSection />
          </ScrollRevealView>
        </View>

        <CubeTransition
          color="#FFFFFF"
          targetBgColor="#FAF9F5"
          direction="down"
          flipX
        />

        {/* 6. ACESSO LIVRE PARA TODA A COMUNIDADE UNB */}
        <ScrollRevealView index={3}>
          <AcessoLivreGradeSection />
        </ScrollRevealView>

        <CubeTransition
          color={theme.colors.warning}
          targetBgColor="#FAF9F5"
          direction="up"
        />

        {/* 7. BANNER FINAL HORIZONTAL */}
        <View nativeID="grade-cta">
          <CtaGradeSection
            onPressStartBuilding={() => setDevModalOpen(true)}
            onPressExploreCatalog={handleOpenExplore}
          />
        </View>

        <Footer
          onPressSchedule={() => {}}
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={onNavigateComoAjudar}
        />
      </ScrollView>

      <ModalEmDesenvolvimento
        visible={devModalOpen}
        titulo="Planejador de Grade & Carrinho"
        funcionalidade="ÁREA ISOLADA • EM DESENVOLVIMENTO"
        descricao="O simulador de grade e o carrinho de turmas ainda estão sendo construídos pela equipe. Enquanto isso, já dá para testar busca, matérias, turmas, avaliações reais com UnBookins e o seu perfil!"
        itensEmConstrucao={[
          'Carrinho de turmas para montar a grade do semestre',
          'Detecção automática de choques de horário',
          'Simulador de créditos, IRA e exportação',
        ]}
        onClose={() => setDevModalOpen(false)}
        onExplorar={() => {
          setDevModalOpen(false);
          handleOpenExplore();
        }}
      />

      {/* Modal Rápido de Início da Mochila de Turmas */}
      <Modal
        visible={startModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setStartModalOpen(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setStartModalOpen(false)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalBadge}>
                <Text style={styles.modalBadgeText}>SEMESTRE 2027.1 • INICIAR GRADE</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar janela"
                onPress={() => setStartModalOpen(false)}
                style={styles.closeBtn}
              >
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                  <Line x1="18" y1="6" x2="6" y2="18" stroke="#1F1F1F" strokeWidth="2.5" strokeLinecap="round" />
                  <Line x1="6" y1="6" x2="18" y2="18" stroke="#1F1F1F" strokeWidth="2.5" strokeLinecap="round" />
                </Svg>
              </Pressable>
            </View>

            <Text style={styles.modalTitle}>Monte sua Mochila de Turmas</Text>
            <Text style={styles.modalDesc}>
              Selecione seu campus principal e consulte as avaliações das matérias para guardar seus primeiros tickets na Mochila:
            </Text>

            <View style={styles.campiRow}>
              {(['Darcy', 'FGA', 'FCE', 'FAL'] as const).map((campus) => {
                const ativo = campusSelecionado === campus;
                return (
                  <Pressable
                    key={campus}
                    onPress={() => setCampusSelecionado(campus)}
                    style={[
                      styles.campusPill,
                      ativo && styles.campusPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.campusPillText,
                        ativo && styles.campusPillTextActive,
                      ]}
                    >
                      {campus}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.quickListHeading}>DISCIPLINAS FREQUENTES:</Text>
            <View style={styles.quickTicketsList}>
              {SUGESTOES_INICIAIS.map((mat) => (
                <Pressable
                  key={mat.codigo}
                  onPress={() => {
                    setStartModalOpen(false);
                    if (onSelectMateria) {
                      onSelectMateria(mat.codigo);
                    } else {
                      handleOpenExplore();
                    }
                  }}
                  style={styles.quickTicketRow}
                >
                  <View style={styles.quickTicketCodeBox}>
                    <Text style={styles.quickTicketCodeText}>{mat.codigo}</Text>
                  </View>
                  <Text style={styles.quickTicketName} numberOfLines={1}>
                    {mat.nome}
                  </Text>
                  <Text style={styles.quickTicketSlot}>{mat.horario}</Text>
                </Pressable>
              ))}
            </View>

            <CartoonButton
              variant="primary"
              size="md"
              fullWidth
              onPress={handleOpenExplore}
            >
              {`BUSCAR DISCIPLINAS NO CATÁLOGO (${campusSelecionado.toUpperCase()})`}
            </CartoonButton>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroIsoladoWrapper: {
    position: 'relative',
    overflow: 'hidden',
  },
  faixasCruzadasOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  faixaDiagonalUm: {
    width: '108%',
    marginBottom: 14,
  },
  faixaDiagonalDois: {
    width: '108%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 12,
    padding: 26,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    ...(Platform.OS === 'web' ? ({ boxShadow: '5px 5px 0px #1F1F1F' } as any) : {}),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalBadge: {
    backgroundColor: '#EAF0FF',
    borderWidth: 1.5,
    borderColor: '#2356F6',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
  },
  modalBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#2356F6',
    letterSpacing: 0.7,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#181826',
    marginBottom: 6,
    letterSpacing: -0.4,
  },
  modalDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: '#4B5563',
    marginBottom: 16,
  },
  campiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  campusPill: {
    flex: 1,
    minWidth: 72,
    paddingVertical: 8,
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    alignItems: 'center',
    backgroundColor: '#FAF9F5',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  campusPillActive: {
    backgroundColor: '#0F3528',
  },
  campusPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  campusPillTextActive: {
    color: '#FFFFFF',
  },
  quickListHeading: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  quickTicketsList: {
    gap: 8,
    marginBottom: 20,
  },
  quickTicketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  quickTicketCodeBox: {
    backgroundColor: '#2356F6',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  quickTicketCodeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  quickTicketName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#181826',
  },
  quickTicketSlot: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#009A5E',
  },
  modalPrimaryBtn: {
    backgroundColor: '#0F3528',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    paddingVertical: 13,
    alignItems: 'center',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3px 3px 0px #1F1F1F',
          cursor: 'pointer',
        } as any)
      : {}),
  },
  modalPrimaryBtnText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
});
