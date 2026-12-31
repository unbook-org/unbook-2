import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { CartoonButton } from './CartoonButton';

function ArrowUpIcon({ size = 18, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 19V5M5 12l7-7 7 7"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CalendarIcon({ size = 16, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM16 2v4M8 2v4M3 10h18"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export interface FloatingQuickNavProps {
  onScrollToTop: () => void;
  onScrollToSchedule: () => void;
}

export function FloatingQuickNav({
  onScrollToTop,
  onScrollToSchedule,
}: FloatingQuickNavProps) {
  return (
    <View style={styles.floatingContainer} pointerEvents="box-none">
      <CartoonButton
        variant="primary"
        size="md"
        leftIcon={<CalendarIcon size={16} color="#FFFFFF" />}
        accessibilityLabel="Ir para o simulador de grade"
        onPress={onScrollToSchedule}
      >
        GRADE
      </CartoonButton>

      <CartoonButton
        variant="white"
        appearance="outline"
        size="md"
        iconOnly
        leftIcon={<ArrowUpIcon size={18} color="#1F1F1F" />}
        accessibilityLabel="Voltar ao topo da página"
        onPress={onScrollToTop}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...(Platform.OS === 'web'
      ? ({
          position: 'fixed',
          animation: 'cartoonPopIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        } as any)
      : {}),
  },
});
