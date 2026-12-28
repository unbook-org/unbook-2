import React, { useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  Platform,
} from 'react-native';
import { theme } from '../../constants/theme';
import { Footer } from '../../components/Footer';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CurtainsStaggerWipe } from '../../components/CurtainsStaggerWipe';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { CubeTransition } from '../../components/CubeTransition';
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
  const [searchLayoutY, setSearchLayoutY] = useState(0);
  const [featuresLayoutY, setFeaturesLayoutY] = useState(0);
  const [cortinaAberta, setCortinaAberta] = useState(false);

  // Rolagem suave até o topo
  const handleScrollToTop = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ y: 0, animated: true });
    }
  };

  // Rolagem suave até a seção de funcionalidades
  const handleScrollToFeatures = () => {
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
      >
        {/* Banner de Novidades e Barra de Navegação no topo da página */}
        <NewsBanner />
        <Navbar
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

        <View onLayout={(e) => setSearchLayoutY(e.nativeEvent.layout.y)}>
          <SearchSection
            onSelectMateria={onSelectMateria}
            onSelectTurma={onSelectTurma}
            onSelectProfessor={onSelectProfessor}
            onSubmitBuscaGeral={onSubmitBuscaGeral}
          />
        </View>

        {/* Badges Oficiais da Aplicação (Só o ódio, Morri de paia, Soninho, etc.) */}
        <BadgesSection />

        <MarqueeSection />
        <CommunitySection />
        <CubeTransition
          color="#ffee58"
          targetBgColor={theme.colors.primary}
          direction="down"
        />
        <SecuritySection />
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
        <FaqSection />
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