import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface PageColorTransitionHandle {
  /** Executa a transição de blocos de cor da direita para a esquerda e troca a tela no ponto médio. */
  play: (onMidpoint: () => void) => void;
}

const FAIXAS_CORES = [
  '#0A2472', // Azul mais escuro
  '#1349EB', // Azul vibrante
  '#009A5E', // Verde UnB
  '#FAE100', // Amarelo UnBook 2.0
] as const;

const STAGGER_MS = 40;
const DURACAO_ENTRADA_MS = 240;
const PAUSA_TROCA_MS = 110;
const DURACAO_SAIDA_MS = 290;
const CURVA_ENTRADA_CSS = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CURVA_SAIDA_CSS = 'cubic-bezier(0.16, 1, 0.3, 1)';

type FaseWeb = 'idle' | 'pre-enter' | 'enter' | 'exit';

export const PageColorTransition = forwardRef<PageColorTransitionHandle>(
  function PageColorTransition(_props, ref) {
    const { width } = useWindowDimensions();
    const reducedMotion = useReducedMotion();
    const larguraTela = Math.max(width || 1200, 320);

    const [ativa, setAtiva] = useState(false);
    const [faseWeb, setFaseWeb] = useState<FaseWeb>('idle');
    const emExecucaoRef = useRef(false);
    const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
    const rafsRef = useRef<number[]>([]);

    const [faixaAnims] = useState(() =>
      FAIXAS_CORES.map(() => new Animated.Value(1)),
    );

    const limparAgendamentos = useCallback(() => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
      if (typeof cancelAnimationFrame === 'function') {
        rafsRef.current.forEach((id) => cancelAnimationFrame(id));
      }
      rafsRef.current = [];
    }, []);

    useEffect(() => {
      return () => {
        limparAgendamentos();
      };
    }, [limparAgendamentos]);

    useImperativeHandle(
      ref,
      () => ({
        play: (onMidpoint: () => void) => {
          if (reducedMotion) {
            onMidpoint();
            if (Platform.OS === 'web' && typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'auto' as ScrollBehavior });
            }
            return;
          }

          if (emExecucaoRef.current) {
            onMidpoint();
            return;
          }

          emExecucaoRef.current = true;
          limparAgendamentos();

          if (Platform.OS === 'web') {
            setFaseWeb('pre-enter');

            const agendarRaf = (cb: () => void) => {
              if (typeof requestAnimationFrame === 'function') {
                const id = requestAnimationFrame(cb);
                rafsRef.current.push(id);
              } else {
                const tid = setTimeout(cb, 16);
                timersRef.current.push(tid);
              }
            };

            const agendarTimer = (cb: () => void, ms: number) => {
              const id = setTimeout(cb, ms);
              timersRef.current.push(id);
            };

            agendarRaf(() => {
              agendarRaf(() => {
                setFaseWeb('enter');
              });
            });

            const totalEntradaMs =
              DURACAO_ENTRADA_MS + (FAIXAS_CORES.length - 1) * STAGGER_MS + 16;

            agendarTimer(() => {
              onMidpoint();
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }

              agendarTimer(() => {
                agendarRaf(() => {
                  setFaseWeb('exit');
                });

                const totalSaidaMs =
                  DURACAO_SAIDA_MS + (FAIXAS_CORES.length - 1) * STAGGER_MS + 24;

                agendarTimer(() => {
                  setFaseWeb('idle');
                  emExecucaoRef.current = false;
                }, totalSaidaMs);
              }, PAUSA_TROCA_MS);
            }, totalEntradaMs);

            return;
          }

          faixaAnims.forEach((anim) => anim.setValue(1));
          setAtiva(true);

          const curvaEntrada = Easing.bezier(0.22, 1, 0.36, 1);
          const curvaSaida = Easing.bezier(0.16, 1, 0.3, 1);

          const entradas = faixaAnims.map((anim, idx) =>
            Animated.timing(anim, {
              toValue: 0,
              duration: DURACAO_ENTRADA_MS,
              delay: idx * STAGGER_MS,
              easing: curvaEntrada,
              useNativeDriver: true,
            }),
          );

          Animated.parallel(entradas).start(({ finished }) => {
            if (!finished) {
              emExecucaoRef.current = false;
              setAtiva(false);
              onMidpoint();
              return;
            }

            onMidpoint();

            const saidas = faixaAnims.map((anim, idx) =>
              Animated.timing(anim, {
                toValue: -1,
                duration: DURACAO_SAIDA_MS,
                delay: (FAIXAS_CORES.length - 1 - idx) * STAGGER_MS,
                easing: curvaSaida,
                useNativeDriver: true,
              }),
            );

            Animated.sequence([
              Animated.delay(PAUSA_TROCA_MS),
              Animated.parallel(saidas),
            ]).start(() => {
              emExecucaoRef.current = false;
              setAtiva(false);
              faixaAnims.forEach((anim) => anim.setValue(1));
            });
          });
        },
      }),
      [faixaAnims, limparAgendamentos, reducedMotion],
    );

    if (Platform.OS === 'web') {
      if (faseWeb === 'idle') return null;

      return (
        <View style={styles.overlay} pointerEvents="none" aria-hidden>
          {FAIXAS_CORES.map((cor, idx) => {
            const atrasoEntrada = idx * STAGGER_MS;
            const atrasoSaida = (FAIXAS_CORES.length - 1 - idx) * STAGGER_MS;

            const webAnimStyle =
              faseWeb === 'pre-enter'
                ? {
                    transform: 'translate3d(105%, 0, 0)',
                    transitionProperty: 'transform',
                    transitionDuration: '0ms',
                    transitionDelay: '0ms',
                  }
                : faseWeb === 'enter'
                  ? {
                      transform: 'translate3d(0%, 0, 0)',
                      transitionProperty: 'transform',
                      transitionDuration: `${DURACAO_ENTRADA_MS}ms`,
                      transitionTimingFunction: CURVA_ENTRADA_CSS,
                      transitionDelay: `${atrasoEntrada}ms`,
                    }
                  : {
                      transform: 'translate3d(-105%, 0, 0)',
                      transitionProperty: 'transform',
                      transitionDuration: `${DURACAO_SAIDA_MS}ms`,
                      transitionTimingFunction: CURVA_SAIDA_CSS,
                      transitionDelay: `${atrasoSaida}ms`,
                    };

            return (
              <View
                key={cor}
                style={[
                  styles.faixa,
                  {
                    backgroundColor: cor,
                    zIndex: idx + 1,
                  },
                  {
                    willChange: 'transform',
                    backfaceVisibility: 'hidden',
                    ...webAnimStyle,
                  } as object,
                ]}
              />
            );
          })}
        </View>
      );
    }

    if (!ativa) return null;

    return (
      <View style={styles.overlay} pointerEvents="none" aria-hidden>
        {FAIXAS_CORES.map((cor, idx) => {
          const translateX = faixaAnims[idx].interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [-larguraTela * 1.05, 0, larguraTela * 1.05],
          });

          return (
            <Animated.View
              key={cor}
              style={[
                styles.faixa,
                {
                  backgroundColor: cor,
                  zIndex: idx + 1,
                  transform: [{ translateX }],
                },
              ]}
            />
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
});
