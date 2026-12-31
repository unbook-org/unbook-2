import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  Platform,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { theme } from '../../constants/theme';
import { Footer } from '../../components/Footer';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CurtainsStaggerWipe } from '../../components/CurtainsStaggerWipe';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { CubeTransition } from '../../components/CubeTransition';
import { useScrollToPendingSection } from '../../hooks/useScrollToPendingSection';
import type { NivelEnsino } from '../../utils/nivelEnsino';
import type { FiltrosBuscaAvancados } from '../../constants/filtrosBusca';
import type { AutocompleteTurmaItem } from '../../services/api';
import type { ModoApoio } from '../como-ajudar';

// Import das seções da Landing Page:
// 1. HeroSection (com boas-vindas, logo oficial e Começar Agora direcionando à busca)
// 2. FeaturesSection (A UnB em Números com folha rasgada suave e fundo verde)
// 3. SearchSection (busca de matérias integrada à API do catálogo)
// 4. BadgesSection (Badges oficiais da aplicação: Só o ódio, Morri de paia, Soninho, Passável, Tranquilo, SS papai)
// 5. MarqueeSection (fitas coloridas deslizando em sentidos opostos)
// 6. CommunitySection (A união faz a aprovação - reformulada e equilibrada)
// 7. SecuritySection (Avalie sem Medo de Retaliação com pop-up cartoon)
// 8. TestimonialsSection (Quem já usa, aprova com modal feedback)
// 9. FaqSection (Dúvidas Comuns com acordeão cartoon suave)
// 10. Footer (Rodapé oficial neo-brutalista profissional e elegante)
import {
  HeroSection,
  FeaturesSection,
  SearchSection,
  BadgesSection,
  MarqueeSection,
  CommunitySection,
  SecuritySection,
  TestimonialsSection,
  FaqSection,
} from './sections';

interface HomeScreenProps {
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onSelectTurma?: (turma: AutocompleteTurmaItem) => void;
  onSelectProfessor?: (identifier: string, origemNome?: string) => void;
  onSubmitBuscaGeral?: (filtros: FiltrosBuscaAvancados) => void;
  onNavigateGrade?: () => void;
  onNavigateComoFunciona?: () => void;
  onNavigateComoAjudar?: (tab?: ModoApoio) => void;
  onNavigateLogin?: () => void;
  onNavigateCadastro?: () => void;
}

export function HomeScreen({
  onSelectMateria,
  onSelectTurma,
  onSelectProfessor,
  onSubmitBuscaGeral,
  onNavigateGrade,
  onNavigateComoFunciona,
  onNavigateComoAjudar,
  onNavigateLogin,
  onNavigateCadastro,
}: HomeScreenProps) {
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollLockUntilRef = useRef<number>(0);
  const [searchLayoutY, setSearchLayoutY] = useState(0);
  const [searchLayoutHeight, setSearchLayoutHeight] = useState(0);
  const [featuresLayoutY, setFeaturesLayoutY] = useState(0);
  const [cortinaAberta, setCortinaAberta] = useState(false);
  const [navbarVerde, setNavbarVerde] = useState(false);

  useScrollToPendingSection();

  const atualizarNavbarVerdeWeb = useCallback(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const searchEl = document.getElementById('search-section');
    const navEl = document.getElementById('app-navbar');
    if (!searchEl) {
      scrollLockUntilRef.current = 0;
      setNavbarVerde(false);
      return;
    }
    const rect = searchEl.getBoundingClientRect();
    const navBottom = navEl ? navEl.getBoundingClientRect().bottom : 72;
    const viewportH = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
    const margemEntrada = Math.min(220, Math.round(viewportH * 0.24));
    const dentro =
      rect.height > 0 &&
      rect.top <= navBottom + margemEntrada &&
      rect.bottom >= navBottom + 60;
    if (!dentro && Date.now() < scrollLockUntilRef.current) return;
    setNavbarVerde((prev) => (prev === dentro ? prev : dentro));
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onRouteChange = () => {
      scrollLockUntilRef.current = 0;
      atualizarNavbarVerdeWeb();
    };
    const rafId = window.requestAnimationFrame(atualizarNavbarVerdeWeb);
    window.addEventListener('scroll', atualizarNavbarVerdeWeb, { passive: true });
    window.addEventListener('resize', atualizarNavbarVerdeWeb);
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('unbook:routechange', onRouteChange);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', atualizarNavbarVerdeWeb);
      window.removeEventListener('resize', atualizarNavbarVerdeWeb);
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('unbook:routechange', onRouteChange);
    };
  }, [atualizarNavbarVerdeWeb]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (Platform.OS === 'web') {
        atualizarNavbarVerdeWeb();
        return;
      }
      const y = e.nativeEvent.contentOffset.y;
      const margemEntrada = 180;
      const dentro =
        searchLayoutHeight > 0 &&
        y + 72 + margemEntrada >= searchLayoutY &&
        y + 72 + 60 <= searchLayoutY + searchLayoutHeight;
      if (!dentro && Date.now() < scrollLockUntilRef.current) return;
      setNavbarVerde((prev) => (prev === dentro ? prev : dentro));
    },
    [atualizarNavbarVerdeWeb, searchLayoutHeight, searchLayoutY],
  );

  // Rolagem suave até o topo
  const handleScrollToTop = () => {
    scrollLockUntilRef.current = 0;
    setNavbarVerde(false);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ y: 0, animated: true });
    }
  };

  // Rolagem suave até a seção de funcionalidades
  const handleScrollToFeatures = () => {
    scrollLockUntilRef.current = 0;
    setNavbarVerde(false);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const featuresElement = document.getElementById('features-section');
      if (featuresElement) {
        featuresElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        return;
      }
    }

    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        y: Math.max(0, featuresLayoutY - 20),
        animated: true,
      });
    }
  };

  // Rolagem suave com animação para a SearchSection quando clicar em "COMEÇAR AGORA"
  const handleScrollToSearch = () => {
    scrollLockUntilRef.current = Date.now() + 950;
    setNavbarVerde(true);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const searchElement = document.getElementById('search-section');
      if (searchElement) {
        searchElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        return;
      }
    }

    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        y: Math.max(0, searchLayoutY - 20),
        animated: true,
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Injeção global das animações, keyframes e curvas cartoon */}
      <CartoonAnimationStyles />
      <CurtainsStaggerWipe
        cor={theme.colors.primary}
        onFinish={() => setCortinaAberta(true)}
      />

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Banner de Novidades e Barra de Navegação no topo da página */}
        <NewsBanner />
        <Navbar
          accentGreen={navbarVerde}
          onPressExplore={handleScrollToSearch}
          onPressSchedule={onNavigateGrade}
          onPressAbout={handleScrollToFeatures}
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={() => onNavigateComoAjudar?.('doar')}
          onPressLogin={onNavigateLogin}
          onPressRegister={onNavigateCadastro}
          onPressLogo={handleScrollToTop}
        />

        <HeroSection
          onPressStart={handleScrollToSearch}
          onPressAbout={handleScrollToFeatures}
        />

        <View onLayout={(e) => setFeaturesLayoutY(e.nativeEvent.layout.y)}>
          <FeaturesSection cortinaAberta={cortinaAberta} />
        </View>

        <View
          onLayout={(e) => {
            setSearchLayoutY(e.nativeEvent.layout.y);
            setSearchLayoutHeight(e.nativeEvent.layout.height);
          }}
        >
          <SearchSection
            onSelectMateria={onSelectMateria}
            onSelectTurma={onSelectTurma}
            onSelectProfessor={onSelectProfessor}
            onSubmitBuscaGeral={onSubmitBuscaGeral}
            onNavigateGuiaPesquisa={onNavigateComoFunciona}
          />
        </View>

        {/* Badges Oficiais da Aplicação (Só o ódio, Morri de paia, Soninho, etc.) */}
        <View nativeID="badges-section">
          <BadgesSection />
        </View>

        <MarqueeSection />
        <CommunitySection />
        <CubeTransition
          color="#ffee58"
          targetBgColor={theme.colors.primary}
          direction="down"
        />
        <View nativeID="security-section">
          <SecuritySection />
        </View>
        <CubeTransition
          color={theme.colors.primary}
          targetBgColor="#FAF9F6"
          direction="down"
          flipX={true}
        />
        <TestimonialsSection />
        <CubeTransition
          color={theme.colors.secondary}
          targetBgColor="#FAF9F6"
          direction="up"
        />
        <View nativeID="faq-section">
          <FaqSection />
        </View>
        <Footer
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={() => onNavigateComoAjudar?.('doar')}
        />
      </ScrollView>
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