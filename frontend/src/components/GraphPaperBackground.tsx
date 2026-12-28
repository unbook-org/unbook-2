import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import { useReducedMotion } from '../hooks/useReducedMotion';

export const GRAPH_GRID_TILE_SIZE = 36;

export interface GraphPaperBackgroundProps {
  patternId?: string;
  backgroundColor?: string;
  lineColor?: string;
  animate?: boolean;
}

export function GraphPaperBackground({
  patternId = 'search-graph-grid',
  backgroundColor = '#FAF9F5',
  lineColor = 'rgba(0, 0, 0, 0.065)',
  animate = true,
}: GraphPaperBackgroundProps) {
  const reducedMotion = useReducedMotion();
  const [driftX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!animate || reducedMotion) {
      driftX.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(driftX, {
        toValue: -GRAPH_GRID_TILE_SIZE,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, reducedMotion, driftX]);

  return (
    <View style={styles.graphPaperClip} pointerEvents="none">
      <Animated.View
        style={[
          styles.graphPaperTrack,
          { transform: [{ translateX: driftX }] },
        ]}
      >
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <Pattern
              id={patternId}
              width={GRAPH_GRID_TILE_SIZE}
              height={GRAPH_GRID_TILE_SIZE}
              patternUnits="userSpaceOnUse"
            >
              <Path
                d={`M ${GRAPH_GRID_TILE_SIZE} 0 L 0 0 0 ${GRAPH_GRID_TILE_SIZE}`}
                fill="none"
                stroke={lineColor}
                strokeWidth="1"
              />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill={backgroundColor} />
          <Rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  graphPaperClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  graphPaperTrack: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: -GRAPH_GRID_TILE_SIZE,
    ...(Platform.OS === 'web' ? ({ willChange: 'transform' } as object) : {}),
  },
});
