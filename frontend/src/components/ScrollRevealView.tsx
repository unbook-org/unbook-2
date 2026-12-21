import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { atrasoStagger, curva, duracao, REVEAL_OFFSET_Y } from '../constants/motion';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ScrollRevealViewProps {
  children: React.ReactNode;
  /** Atraso manual em ms (sobrescreve `index` se informado). */
  delayMs?: number;
  /** Índice do item em grades/listas para stagger automático (60ms por item). */
  index?: number;
  /** Deslocamento vertical inicial (padrão: 16px). */
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
}

export function ScrollRevealView({
  children,
  delayMs,
  index,
  offsetY = REVEAL_OFFSET_Y,
  style,
}: ScrollRevealViewProps) {
  const reducedMotion = useReducedMotion();
  const [anim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const containerRef = useRef<unknown>(null);
  const useNative = Platform.OS !== 'web';
  const delayEfetivo = delayMs ?? (index !== undefined ? atrasoStagger(index) : 0);

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(1);
      return;
    }

    const disparar = () => {
      Animated.timing(anim, {
        toValue: 1,
        duration: duracao.base,
        delay: delayEfetivo,
        easing: curva.saida,
        useNativeDriver: useNative,
      }).start();
    };

    if (Platform.OS !== 'web' || typeof IntersectionObserver === 'undefined') {
      disparar();
      return;
    }

    const node = containerRef.current as Element | null;
    if (!node || typeof node.getBoundingClientRect !== 'function') {
      disparar();
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      disparar();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          disparar();
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -30px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [anim, delayEfetivo, reducedMotion, useNative]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [reducedMotion ? 0 : offsetY, 0],
  });

  return (
    <Animated.View
      // @ts-expect-error - ref aceita HTMLElement no react-native-web
      ref={containerRef}
      style={[
        style,
        {
          opacity: anim,
          transform: [{ translateY }],
        },
        Platform.OS === 'web' && !reducedMotion
          ? ({ willChange: 'transform, opacity' } as object)
          : null,
      ]}
    >
      {children}
    </Animated.View>
  );
}
