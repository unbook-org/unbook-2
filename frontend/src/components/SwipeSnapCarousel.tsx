import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface SwipeSnapCarouselProps {
  count: number;
  activeIndex: number;
  onIndexChange: (index: number) => void;
  onUserDrag?: () => void;
  renderSlide: (index: number, slideWidth: number) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Carrossel horizontal com arraste por toque e encaixe fixo por slide
 * (scroll-snap nativo na web + pagingEnabled no mobile).
 */
export function SwipeSnapCarousel({
  count,
  activeIndex,
  onIndexChange,
  onUserDrag,
  renderSlide,
  style,
}: SwipeSnapCarouselProps) {
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ScrollView>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const lastSyncedIndexRef = useRef<number>(activeIndex);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0) {
      setContainerWidth((prev) => (Math.abs(prev - nextWidth) >= 2 ? nextWidth : prev));
    }
  }, []);

  useEffect(() => {
    if (containerWidth <= 0 || count <= 0) return;
    const clamped = Math.max(0, Math.min(count - 1, activeIndex));
    if (lastSyncedIndexRef.current === clamped) return;
    lastSyncedIndexRef.current = clamped;
    scrollRef.current?.scrollTo({
      x: clamped * containerWidth,
      animated: !reducedMotion,
    });
  }, [activeIndex, containerWidth, count, reducedMotion]);

  const commitOffset = useCallback(
    (offsetX: number) => {
      if (containerWidth <= 0 || count <= 0) return;
      const nextIndex = Math.max(0, Math.min(count - 1, Math.round(offsetX / containerWidth)));
      if (nextIndex !== lastSyncedIndexRef.current) {
        lastSyncedIndexRef.current = nextIndex;
        onIndexChange(nextIndex);
      }
    },
    [containerWidth, count, onIndexChange]
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = event.nativeEvent.contentOffset.x;
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = setTimeout(() => {
        commitOffset(x);
      }, 110);
    },
    [commitOffset]
  );

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
      commitOffset(event.nativeEvent.contentOffset.x);
    },
    [commitOffset]
  );

  return (
    <View style={[styles.viewport, style]} onLayout={handleLayout}>
      {containerWidth > 0 ? (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => onUserDrag?.()}
          onScroll={handleScroll}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          style={[
            styles.scroller,
            Platform.OS === 'web'
              ? ({
                  scrollSnapType: 'x mandatory',
                  WebkitOverflowScrolling: 'touch',
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                } as object)
              : null,
          ]}
          {...(Platform.OS === 'web'
            ? ({
                dataSet: { swipeCarousel: 'true' },
                onTouchStart: () => onUserDrag?.(),
              } as object)
            : {})}
        >
          {Array.from({ length: count }, (_, idx) => (
            <View
              key={idx}
              style={[
                styles.slide,
                { width: containerWidth },
                Platform.OS === 'web'
                  ? ({
                      scrollSnapAlign: 'start',
                      scrollSnapStop: 'always',
                    } as object)
                  : null,
              ]}
            >
              {renderSlide(idx, containerWidth)}
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    width: '100%',
    overflow: 'hidden',
  },
  scroller: {
    width: '100%',
  },
  slide: {
    flexShrink: 0,
  },
});
