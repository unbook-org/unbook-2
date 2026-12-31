import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Sparkles } from 'lucide-react-native';
import { theme } from '../../../constants/theme';

interface BulbPoint {
  x: number;
  y: number;
  color: string;
  glowColor: string;
  tilt: number;
  gradId: string;
}

function resolveGlowColor(color: string): string {
  const normalized = color.trim().toUpperCase();
  if (normalized === theme.colors.white || normalized === theme.colors.cream) {
    return theme.colors.warning;
  }
  return color;
}

interface HeroStringLightsProps {
  width: number;
  bulbColors: readonly string[];
  isMobile: boolean;
}

export function HeroStringLights({
  width,
  bulbColors,
  isMobile,
}: HeroStringLightsProps) {
  const svgWidth = Math.max(320, Math.round(width));
  const svgHeight = isMobile ? 54 : 122;
  const bulbCount = isMobile ? 7 : 14;
  const segments = isMobile ? 2 : 3;

  const { wirePath, groupA, groupB, allBulbs } = useMemo(() => {
    const segWidth = svgWidth / segments;
    const baseY = 0;
    const sag = isMobile ? 38 : 96;

    const getCurveParams = (x: number) => {
      const clampedX = Math.max(0, Math.min(svgWidth, x));
      const rawSeg = clampedX / segWidth;
      const t = clampedX >= svgWidth ? 1 : rawSeg - Math.floor(rawSeg);
      const y = baseY + 2 * t * (1 - t) * sag;
      const slope = (2 * (1 - 2 * t) * sag) / segWidth;
      const tilt = Math.max(-14, Math.min(14, -((Math.atan(slope) * 180) / Math.PI) * 0.45));
      return { y, tilt };
    };

    const parts: string[] = [];
    for (let i = 0; i < segments; i += 1) {
      const x0 = i * segWidth;
      const x1 = (i + 1) * segWidth;
      const cx = (x0 + x1) / 2;
      const cy = baseY + sag;
      parts.push(
        i === 0
          ? `M ${x0} ${baseY} Q ${cx} ${cy} ${x1} ${baseY}`
          : `Q ${cx} ${cy} ${x1} ${baseY}`
      );
    }

    const a: BulbPoint[] = [];
    const b: BulbPoint[] = [];
    const all: BulbPoint[] = [];
    const padX = isMobile ? 22 : 36;
    const usableW = Math.max(100, svgWidth - padX * 2);

    for (let i = 0; i < bulbCount; i += 1) {
      const ratio = i / (bulbCount - 1);
      const x = padX + ratio * usableW;
      const { y, tilt } = getCurveParams(x);
      const color = bulbColors[i % bulbColors.length] || theme.colors.warning;
      const glowColor = resolveGlowColor(color);
      const gradId = `unbook-bulb-glow-${isMobile ? 'm' : 'd'}-${i}`;
      const item: BulbPoint = { x, y, color, glowColor, tilt, gradId };
      all.push(item);
      if (i % 2 === 0) {
        a.push(item);
      } else {
        b.push(item);
      }
    }

    return { wirePath: parts.join(' '), groupA: a, groupB: b, allBulbs: all };
  }, [svgWidth, segments, isMobile, bulbCount, bulbColors]);

  const haloRadius = isMobile ? 16 : 36;
  const bloomRadius = isMobile ? 7.5 : 17;
  const glowCenterY = isMobile ? 9 : 13;

  const renderHalos = (bulbs: BulbPoint[], keyPrefix: string) => (
    <Svg width={svgWidth} height={svgHeight}>
      <Defs>
        {bulbs.map((bulb) => (
          <RadialGradient key={bulb.gradId} id={bulb.gradId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFBEB" stopOpacity={0.95} />
            <Stop offset="28%" stopColor={bulb.glowColor} stopOpacity={0.65} />
            <Stop offset="62%" stopColor={bulb.glowColor} stopOpacity={0.26} />
            <Stop offset="100%" stopColor={bulb.glowColor} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {bulbs.map((bulb, index) => (
        <G
          key={`${keyPrefix}-halo-${index}`}
          transform={`translate(${bulb.x}, ${bulb.y}) rotate(${bulb.tilt})`}
        >
          <Circle cx={0} cy={glowCenterY} r={haloRadius} fill={`url(#${bulb.gradId})`} />
          <Circle cx={0} cy={glowCenterY} r={bloomRadius} fill={bulb.glowColor} opacity={0.32} />
        </G>
      ))}
    </Svg>
  );

  const renderBulbs = (bulbs: BulbPoint[]) =>
    bulbs.map((bulb, index) => (
      <G
        key={`bulb-${index}`}
        transform={`translate(${bulb.x}, ${bulb.y}) rotate(${bulb.tilt})`}
      >
        <Rect
          x={isMobile ? -2.5 : -3.5}
          y={-1}
          width={isMobile ? 5 : 7}
          height={isMobile ? 4.2 : 6}
          rx={1.5}
          fill={theme.colors.dark}
        />
        <Ellipse
          cx={0}
          cy={isMobile ? 8.5 : 12.5}
          rx={isMobile ? 3.8 : 6.2}
          ry={isMobile ? 5.4 : 8.8}
          fill={bulb.color}
          stroke={theme.colors.dark}
          strokeWidth={isMobile ? 1.4 : 1.8}
        />
        <Ellipse
          cx={isMobile ? -1.1 : -1.8}
          cy={isMobile ? 6.8 : 9.8}
          rx={isMobile ? 1 : 1.5}
          ry={isMobile ? 1.9 : 2.8}
          fill={theme.colors.white}
          opacity={0.85}
        />
      </G>
    ));

  return (
    <View
      pointerEvents="none"
      style={[styles.lightsContainer, { height: svgHeight }]}
    >
      {/* Camadas de halo radiante (brilho pulsante sem mover as lâmpadas) */}
      <View
        style={StyleSheet.absoluteFill}
        {...(Platform.OS === 'web'
          ? ({ dataSet: { seasonalAnim: 'bulb-a' } } as object)
          : {})}
      >
        {renderHalos(groupA, 'a')}
      </View>

      <View
        style={StyleSheet.absoluteFill}
        {...(Platform.OS === 'web'
          ? ({ dataSet: { seasonalAnim: 'bulb-b' } } as object)
          : {})}
      >
        {renderHalos(groupB, 'b')}
      </View>

      {/* Fio e lâmpadas nítidas e estáticas por cima */}
      <Svg width={svgWidth} height={svgHeight} style={StyleSheet.absoluteFill}>
        <Path
          d={wirePath}
          stroke={theme.colors.dark}
          strokeWidth={isMobile ? 1.8 : 2.5}
          fill="none"
          strokeLinecap="round"
        />
        {renderBulbs(allBulbs)}
      </Svg>
    </View>
  );
}

interface HeroSeasonalToggleProps {
  label: string;
  enabled: boolean;
  onToggle: () => void;
  isMobile: boolean;
}

export function HeroSeasonalToggle({
  label,
  enabled,
  onToggle,
  isMobile,
}: HeroSeasonalToggleProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <Pressable
      onPress={onToggle}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled }}
      accessibilityLabel={enabled ? `Desativar tema ${label}` : `Ativar tema ${label}`}
      style={({ pressed }) => [
        styles.toggleButton,
        isMobile && styles.toggleButtonMobile,
        enabled ? styles.toggleButtonOn : styles.toggleButtonOff,
        hovered && styles.toggleButtonHovered,
        pressed && styles.toggleButtonPressed,
      ]}
      {...(Platform.OS === 'web' ? ({ dataSet: { unbookBtn: 'soft' } } as object) : {})}
    >
      <Sparkles
        size={13}
        color={enabled ? theme.colors.dark : theme.colors.textSecondary}
        strokeWidth={2.4}
      />
      <Text
        style={[
          styles.toggleText,
          { color: enabled ? theme.colors.dark : theme.colors.textSecondary },
        ]}
      >
        {enabled ? `Tema ${label}` : `Ativar ${label}`}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lightsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 3,
    overflow: 'visible',
  },
  toggleButton: {
    position: 'absolute',
    right: 24,
    bottom: 16,
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
          cursor: 'pointer',
          transition:
            'transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 180ms ease, background-color 180ms ease',
        } as any)
      : {}),
  },
  toggleButtonMobile: {
    right: 12,
    bottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  toggleButtonOn: {
    backgroundColor: theme.colors.cream,
  },
  toggleButtonOff: {
    backgroundColor: theme.colors.white,
    opacity: 0.88,
  },
  toggleButtonHovered: {
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateY(-1px)',
        } as any)
      : {}),
  },
  toggleButtonPressed: {
    shadowOffset: { width: 0.5, height: 0.5 },
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translate(1.5px, 1.5px)',
          boxShadow: '0.5px 0.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
