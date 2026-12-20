import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { criarDataUriPadraoUnbook } from './CircularRevealModal';

export interface PageColorTransitionHandle {
  /** Executa a transição de blocos de cor da direita para a esquerda e troca a tela no ponto médio. */
  play: (onMidpoint: () => void) => void;
}

const FAIXAS_CONFIG = [
  { cor: '#0A2472', marca: '#051445' }, // Azul mais escuro
  { cor: '#1349EB', marca: '#0D34B0' }, // Azul vibrante
  { cor: '#009A5E', marca: '#006B42' }, // Verde UnB
  { cor: '#FAE100', marca: '#C9B200' }, // Amarelo UnBook 2.0
] as const;

const STAGGER_MS = 38;
const DURACAO_ENTRADA_MS = 210;
const DURACAO_SAIDA_MS = 260;

export const PageColorTransition = forwardRef<PageColorTransitionHandle>(
  function PageColorTransition(_props, ref) {
    const { width } = useWindowDimensions();
    const larguraTela = Math.max(width || 1200, 320);

    const [ativa, setAtiva] = useState(false);
    const emExecucaoRef = useRef(false);

    const [faixaAnims] = useState(() =>
      FAIXAS_CONFIG.map(() => new Animated.Value(1)),
    );

    useImperativeHandle(
      ref,
      () => ({
        play: (onMidpoint: () => void) => {
          if (emExecucaoRef.current) {
            onMidpoint();
            return;
          }

          emExecucaoRef.current = true;
          faixaAnims.forEach((anim) => anim.setValue(1)); // 1 = fora à direita (+larguraTela)
          setAtiva(true);

          const useNative = Platform.OS !== 'web';
          const curvaEntrada = Easing.bezier(0.22, 1, 0.36, 1);
          const curvaSaida = Easing.bezier(0.4, 0, 0.2, 1);

          // 1. Entrada da direita para o centro (cobrindo a tela atual)
          const entradas = faixaAnims.map((anim, idx) =>
            Animated.timing(anim, {
              toValue: 0,
              duration: DURACAO_ENTRADA_MS,
              delay: idx * STAGGER_MS,
              easing: curvaEntrada,
              useNativeDriver: useNative,
            }),
          );

          Animated.parallel(entradas).start(({ finished }) => {
            if (!finished) {
              emExecucaoRef.current = false;
              setAtiva(false);
              onMidpoint();
              return;
            }

            // Troca de tela exatamente quando os blocos cobrem a viewport
            onMidpoint();
            if (Platform.OS === 'web' && typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }

            // 2. Saída do centro para a esquerda (revelando a nova tela)
            const saidas = faixaAnims.map((anim, idx) =>
              Animated.timing(anim, {
                toValue: -1,
                duration: DURACAO_SAIDA_MS,
                delay: idx * STAGGER_MS,
                easing: curvaSaida,
                useNativeDriver: useNative,
              }),
            );

            Animated.parallel(saidas).start(() => {
              emExecucaoRef.current = false;
              setAtiva(false);
              faixaAnims.forEach((anim) => anim.setValue(1));
            });
          });
        },
      }),
      [faixaAnims],
    );

    if (!ativa) return null;

    return (
      <View style={styles.overlay} pointerEvents="none" aria-hidden>
        {FAIXAS_CONFIG.map((item, idx) => {
          const translateX = faixaAnims[idx].interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [-larguraTela * 1.05, 0, larguraTela * 1.05],
          });

          return (
            <Animated.View
              key={item.cor}
              style={[
                styles.faixa,
                {
                  backgroundColor: item.cor,
                  zIndex: idx + 1,
                  transform: [{ translateX }],
                },
              ]}
            >
              <View
                style={[
                  styles.patternLayer,
                  Platform.OS === 'web'
                    ? ({
                        backgroundImage: criarDataUriPadraoUnbook(item.marca),
                        backgroundRepeat: 'repeat',
                        backgroundSize: '240px 90px',
                      } as object)
                    : null,
                ]}
              />
            </Animated.View>
          );
        })}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  overlay: {
    position: Platform.OS === 'web' ? ('fixed' as unknown as 'absolute') : 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    overflow: 'hidden',
  },
  faixa: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  patternLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.24,
  },
});
