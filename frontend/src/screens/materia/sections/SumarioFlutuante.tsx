import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { LARGURA_MAXIMA, sombra } from '../estilos';
import type { SecaoMateria } from './TituloSecao';

export const SECOES_SUMARIO: { id: SecaoMateria; label: string }[] = [
  { id: 'ementa', label: 'Ementa' },
  { id: 'requisitos', label: 'Requisitos' },
  { id: 'feedbacks', label: 'Como é cursar' },
  { id: 'docentes', label: 'Docentes' },
  { id: 'perguntas', label: 'Perguntas frequentes' },
  { id: 'turmas', label: 'Turmas' },
];

interface SumarioFlutuanteProps {
  codigo: string;
  nomeMateria: string;
  secaoAtiva: SecaoMateria;
  visivel: boolean;
  mostrarTurmas?: boolean;
  topOffset?: number;
  onSelecionarSecao: (secao: SecaoMateria) => void;
}

export function SumarioFlutuante({
  codigo,
  nomeMateria,
  secaoAtiva,
  visivel,
  mostrarTurmas = true,
  topOffset = 64,
  onSelecionarSecao,
}: SumarioFlutuanteProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  if (!visivel) return null;

  return (
    <View
      style={[
        styles.barra,
        Platform.OS === 'web'
          ? ({
              position: 'fixed',
              top: topOffset,
              left: 0,
              right: 0,
              zIndex: 990,
              animationName: 'cartoonFadeUp',
              animationDuration: '0.22s',
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            } as object)
          : null,
      ]}
    >
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        {!isMobile ? (
          <View style={styles.identidade}>
            <View style={styles.badgeCodigo}>
              <Text style={styles.textoBadgeCodigo}>{codigo}</Text>
            </View>
            <Text style={styles.nomeMateria} numberOfLines={1}>
              {nomeMateria}
            </Text>
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.links}
        >
          {(mostrarTurmas
            ? SECOES_SUMARIO
            : SECOES_SUMARIO.filter((s) => s.id !== 'turmas')
          ).map((item) => {
            const ativa = secaoAtiva === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => onSelecionarSecao(item.id)}
                style={({ pressed }) => [
                  styles.link,
                  ativa && styles.linkAtivo,
                  pressed && styles.linkPressionado,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: ativa }}
              >
                <Text style={[styles.textoLink, ativa && styles.textoLinkAtivo]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    ...sombra(3),
  },
  container: {
    width: '100%',
    maxWidth: LARGURA_MAXIMA,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  identidade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 320,
    flexShrink: 1,
  },
  badgeCodigo: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  textoBadgeCodigo: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.5,
  },
  nomeMateria: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
    flexShrink: 1,
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  link: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'all 0.15s ease' } as object)
      : {}),
  },
  linkAtivo: {
    backgroundColor: theme.colors.dark,
    borderColor: theme.colors.dark,
  },
  linkPressionado: {
    opacity: 0.8,
  },
  textoLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  textoLinkAtivo: {
    color: theme.colors.white,
    fontWeight: '900',
  },
});
