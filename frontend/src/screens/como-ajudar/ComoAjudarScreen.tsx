import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { theme } from '../../constants/theme';
import { useScrollToPendingSection } from '../../hooks/useScrollToPendingSection';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { Footer } from '../../components/Footer';
import {
  TicketsDoacaoSection,
  TermometroMetaSection,
  ChequeredDivider,
  ParaOndeVaiDinheiroSection,
  ComoColaborarSection,
  MarqueeApoio,
  PixModal,
} from './sections';

export type ModoApoio = 'doacao' | 'doar' | 'colaborar';

interface ComoAjudarScreenProps {
  onNavigateHome: () => void;
  onNavigateGrade?: () => void;
  onNavigateComoFunciona: () => void;
  onNavigateExplore?: () => void;
  initialTab?: ModoApoio;
}

export function ComoAjudarScreen({
  onNavigateHome,
  onNavigateGrade,
  onNavigateComoFunciona,
  onNavigateExplore,
}: ComoAjudarScreenProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('Apoiar o UnBook');
  const [modalAmount, setModalAmount] = useState('R$ 4,50');

  useScrollToPendingSection();

  const handleSelectTicket = (title: string, amount: string) => {
    setModalTitle(title);
    setModalAmount(amount);
    setModalVisible(true);
  };

  const handleSelectReitorTicket = () => {
    setModalTitle('Ingresso Patrono Livre - Valor Personalizado');
    setModalAmount('R$ 10,00');
    setModalVisible(true);
  };

  const handlePressMetaDoar = () => {
    setModalTitle('Apoio à Meta de Infraestrutura');
    setModalAmount('R$ 4,50');
    setModalVisible(true);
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
          onPressSchedule={onNavigateGrade}
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={() => {}}
        />


        {/* Hero: Vales & Ingressos de Apoio (Fundo escuro como na foto) */}
        <View nativeID="apoio-vales">
          <TicketsDoacaoSection
            onSelectTicket={handleSelectTicket}
            onSelectCustomAmount={handleSelectReitorTicket}
          />
        </View>

        {/* Estrutura: Para onde vai o apoio (Caderno com linhas e espaços) */}
        <View nativeID="apoio-destino">
          <ParaOndeVaiDinheiroSection />
        </View>

        {/* Outras Formas de Colaborar */}
        <View nativeID="apoio-colaborar">
          <ComoColaborarSection
            onPressExplore={onNavigateExplore || onNavigateHome}
          />
        </View>

        {/* Termômetro da Infraestrutura (posicionado depois da estrutura) */}
        <View nativeID="apoio-termometro">
          <TermometroMetaSection onPressDoar={handlePressMetaDoar} />
        </View>

        <MarqueeApoio />

        <Footer
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={() => {
            setModalTitle('Apoie com um Café');
            setModalAmount('R$ 4,50');
            setModalVisible(true);
          }}
        />
      </ScrollView>

      <PixModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        ticketTitle={modalTitle}
        initialAmount={modalAmount}
      />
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

