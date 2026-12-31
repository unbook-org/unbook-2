import React, { useState } from 'react';
import { Animated, Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import { theme } from '../../constants/theme';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { Footer } from '../../components/Footer';
import { VidaUniversitariaStyles } from '../../components/vida-universitaria';
import { useScrollToPendingSection } from '../../hooks/useScrollToPendingSection';
import {
  ComoFuncionaHeroSection,
  GuiaPesquisaSection,
  ModulosSection,
  AvaliacoesSincerasSection,
  MuralMinhocaoSection,
  EquipeSection,
  FaqComoFuncionaSection,
} from './sections';

interface ComoFuncionaScreenProps {
  onNavigateHome: () => void;
  onNavigateGrade?: () => void;
  onNavigateComoAjudar: () => void;
  onNavigateExplore?: () => void;
}

export function ComoFuncionaScreen({
  onNavigateHome,
  onNavigateGrade,
  onNavigateComoAjudar,
  onNavigateExplore,
}: ComoFuncionaScreenProps) {
  const [scrollY] = useState(() => new Animated.Value(0));

  useScrollToPendingSection();

  const handleTestarPesquisa = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem('unbook_pending_section', 'search-section');
      } catch {
        // Ignora erro de storage
      }
      onNavigateHome();
      window.dispatchEvent(new CustomEvent('unbook:scrolltosection', { detail: 'search-section' }));
      return;
    }
    onNavigateHome();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <VidaUniversitariaStyles />
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
      >
        <NewsBanner />
        <Navbar
          onPressLogo={onNavigateHome}
          onPressExplore={onNavigateExplore || onNavigateHome}
          onPressSchedule={onNavigateGrade}
          onPressHowItWorks={() => {}}
          onPressDonate={onNavigateComoAjudar}
        />

        {/* Hero da Sala de Aula da UnB em Perspectiva de Ponto de Fuga com Lousa Verde e Migalha */}
        <ComoFuncionaHeroSection
          onPressExplore={onNavigateExplore || onNavigateHome}
          scrollY={scrollY}
        />

        {/* Avaliações sinceras: Texto à esquerda e Fan Stacked Cards à direita */}
        <View nativeID="cf-avaliacoes">
          <AvaliacoesSincerasSection />
        </View>

        {/* Guia visual do modo pesquisa */}
        <GuiaPesquisaSection onTestarPesquisa={handleTestarPesquisa} />

        {/* Estrutura do Ecossistema */}
        <View nativeID="cf-modulos">
          <ModulosSection
            onSelectModulo={(modId) => {
              if (modId === 'catalogo' || modId === 'busca') {
                onNavigateHome();
              } else if (onNavigateExplore) {
                onNavigateExplore();
              }
            }}
          />
        </View>

        {/* Mural do Minhocão (trazido da antiga página Sobre) */}
        <View nativeID="cf-minhocao">
          <MuralMinhocaoSection />
        </View>

        {/* Quem constrói o UnBook (trazido da antiga página Sobre) */}
        <View nativeID="cf-equipe">
          <EquipeSection onPressJoinTeam={onNavigateComoAjudar} />
        </View>

        <View nativeID="cf-faq">
          <FaqComoFuncionaSection />
        </View>

        <Footer
          onPressHowItWorks={() => {}}
          onPressDonate={onNavigateComoAjudar}
        />
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
