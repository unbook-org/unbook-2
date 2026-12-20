import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

interface ScrollRevealViewProps {
  children: React.ReactNode;
  delayMs?: number;
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
}

export function ScrollRevealView({
  children,
  delayMs = 0,
  offsetY = 22,
  style,
}: ScrollRevealViewProps) {
  const [anim] = useState(() => new Animated.Value(0));
  const containerRef = useRef<unknown>(null);
  const useNative = Platform.OS !== 'web';

  useEffect(() => {
    const disparar = () => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 380,
        delay: delayMs,
        easing: Easing.out(Easing.cubic),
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
  }, [anim, delayMs, useNative]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [offsetY, 0],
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
      ]}
    >
      {children}
    </Animated.View>
  );
}
