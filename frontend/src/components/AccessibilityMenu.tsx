import React, { useEffect, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Eye,
  Link2,
  RotateCcw,
  Settings,
  X,
  Zap,
} from 'lucide-react-native';
import { curva, curvaCss } from '../constants/motion';
import { theme } from '../constants/theme';
import { type FontScale, useAccessibility } from '../contexts/AccessibilityContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { CartoonButton } from './CartoonButton';

const FONT_OPTIONS: { scale: FontScale; label: string }[] = [
  { scale: 100, label: '100%' },
  { scale: 112, label: '112%' },
  { scale: 125, label: '125%' },
];

function MiniSwitch({
  value,
  onToggle,
  label,
}: {
  value: boolean;
  onToggle: () => void;
  label: string;
}) {
  const reducedMotion = useReducedMotion();
  const [anim] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(value ? 1 : 0);
      return;
    }
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 160,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [value, anim, reducedMotion]);

  const knobTranslate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 18],
  });

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [
        styles.switchTrack,
        value && styles.switchTrackOn,
        pressed && styles.switchPressed,
      ]}
    >
      <Animated.View
        style={[
          styles.switchKnob,
          { transform: [{ translateX: knobTranslate }] },
        ]}
      />
    </Pressable>
  );
}

export function AccessibilityControlsInline() {
  const {
    fontScale,
    highContrast,
    reduceMotion,
    highlightLinks,
    hasCustomPrefs,
    setFontScale,
    toggleHighContrast,
    toggleReduceMotion,
    toggleHighlightLinks,
    resetPrefs,
  } = useAccessibility();

  return (
    <View style={styles.controlsStack}>
      <View style={styles.fontBlock}>
        <Text style={styles.sectionLabel}>TAMANHO DA FONTE</Text>
        <View style={styles.fontSegments}>
          {FONT_OPTIONS.map((opt) => {
            const ativo = fontScale === opt.scale;
            return (
              <Pressable
                key={opt.scale}
                accessibilityRole="button"
                accessibilityState={{ selected: ativo }}
                accessibilityLabel={`Ajustar fonte para ${opt.label}`}
                onPress={() => setFontScale(opt.scale)}
                style={({ pressed }) => [
                  styles.fontOption,
                  ativo && styles.fontOptionActive,
                  pressed && styles.pressScale,
                ]}
              >
                <Text
                  style={[
                    styles.fontOptionTxt,
                    ativo && styles.fontOptionTxtActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.toggleRow}>
        <View style={styles.toggleIconBox}>
          <Eye size={15} color={theme.colors.dark} strokeWidth={2.3} />
        </View>
        <View style={styles.toggleInfo}>
          <Text style={styles.toggleTitle}>Alto Contraste</Text>
          <Text style={styles.toggleDesc}>Reforça contraste de textos e bordas</Text>
        </View>
        <MiniSwitch
          value={highContrast}
          onToggle={toggleHighContrast}
          label="Alto Contraste"
        />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleIconBox}>
          <Zap size={15} color={theme.colors.dark} strokeWidth={2.3} />
        </View>
        <View style={styles.toggleInfo}>
          <Text style={styles.toggleTitle}>Reduzir Animações</Text>
          <Text style={styles.toggleDesc}>Desativa movimentos e transições</Text>
        </View>
        <MiniSwitch
          value={reduceMotion}
          onToggle={toggleReduceMotion}
          label="Reduzir Animações"
        />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleIconBox}>
          <Link2 size={15} color={theme.colors.dark} strokeWidth={2.3} />
        </View>
        <View style={styles.toggleInfo}>
          <Text style={styles.toggleTitle}>Destacar Links</Text>
          <Text style={styles.toggleDesc}>Sublinha e realça links clicáveis</Text>
        </View>
        <MiniSwitch
          value={highlightLinks}
          onToggle={toggleHighlightLinks}
          label="Destacar Links"
        />
      </View>

      <View style={styles.footerRow}>
        <CartoonButton
          variant="dark"
          appearance="ghost"
          size="xs"
          uppercase={false}
          disabled={!hasCustomPrefs}
          leftIcon={<RotateCcw size={13} color={theme.colors.dark} strokeWidth={2.4} />}
          onPress={resetPrefs}
        >
          Restaurar padrão
        </CartoonButton>
      </View>
    </View>
  );
}

export interface AccessibilityMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inverted?: boolean;
}

export function AccessibilityMenu({
  open,
  onOpenChange,
  inverted = false,
}: AccessibilityMenuProps) {
  const { hasCustomPrefs } = useAccessibility();
  const reducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [popoverAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!open) {
      popoverAnim.setValue(0);
      return;
    }
    if (reducedMotion) {
      popoverAnim.setValue(1);
      return;
    }
    popoverAnim.setValue(0);
    Animated.timing(popoverAnim, {
      toValue: 1,
      duration: 160,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [open, popoverAnim, reducedMotion]);

  useEffect(() => {
    if (!open || Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  return (
    <View style={styles.wrap}>
      {open ? (
        <Pressable
          accessibilityLabel="Fechar menu de acessibilidade"
          onPress={() => onOpenChange(false)}
          style={styles.backdrop}
        />
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Configurações e acessibilidade"
        accessibilityState={{ expanded: open }}
        onPress={() => onOpenChange(!open)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        style={({ pressed }) => [
          styles.triggerBtn,
          inverted && open && styles.triggerBtnInvertedOpen,
          inverted && hovered && !open && styles.triggerBtnHoveredInverted,
          !inverted && (hovered || open) && styles.triggerBtnHovered,
          pressed && styles.triggerBtnPressed,
        ]}
      >
        <Settings
          size={18}
          color={open ? theme.colors.primary : inverted ? theme.colors.white : '#374151'}
          strokeWidth={2.2}
        />
        {hasCustomPrefs ? <View style={styles.activeDot} /> : null}
      </Pressable>

      {open ? (
        <Animated.View
          style={[
            styles.popoverCard,
            {
              opacity: popoverAnim,
              transform: [
                {
                  translateY: popoverAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [reducedMotion ? 0 : -4, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.popoverHeader}>
            <View style={styles.popoverTitleGroup}>
              <Settings size={15} color={theme.colors.dark} strokeWidth={2.4} />
              <Text style={styles.popoverTitle}>Acessibilidade</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar acessibilidade"
              onPress={() => onOpenChange(false)}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.pressScale,
              ]}
            >
              <X size={15} color={theme.colors.dark} strokeWidth={2.5} />
            </Pressable>
          </View>

          <AccessibilityControlsInline />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    zIndex: 1002,
  },
  backdrop: {
    ...(Platform.OS === 'web'
      ? ({
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          zIndex: 998,
          cursor: 'default',
        } as object)
      : {
          position: 'absolute',
          top: -2000,
          right: -2000,
          bottom: -2000,
          left: -2000,
          zIndex: 998,
        }),
  },
  triggerBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    position: 'relative',
    zIndex: 1000,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color, transform',
          transitionDuration: '160ms',
          transitionTimingFunction: curvaCss.saida,
        } as object)
      : {}),
  },
  triggerBtnHovered: {
    backgroundColor: '#F3F4F6',
  },
  triggerBtnHoveredInverted: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  triggerBtnInvertedOpen: {
    backgroundColor: theme.colors.white,
  },
  triggerBtnPressed: {
    transform: [{ scale: 0.94 }],
  },
  activeDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.white,
  },
  popoverCard: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 8,
    width: 312,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 14,
    zIndex: 1003,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '4px 4px 0px #1F1F1F',
        } as object)
      : {}),
  },
  popoverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E5E7EB',
  },
  popoverTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  popoverTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  controlsStack: {
    gap: 11,
  },
  fontBlock: {
    gap: 7,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.7,
  },
  fontSegments: {
    flexDirection: 'row',
    gap: 6,
  },
  fontOption: {
    flex: 1,
    height: 34,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: '#FAF9F5',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color, border-color, transform',
          transitionDuration: '140ms',
        } as object)
      : {}),
  },
  fontOptionActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.dark,
  },
  fontOptionTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  fontOptionTxtActive: {
    color: theme.colors.white,
  },
  divider: {
    height: 1.5,
    backgroundColor: '#E5E7EB',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toggleIconBox: {
    width: 30,
    height: 30,
    borderRadius: 5,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  toggleDesc: {
    fontSize: 11,
    color: '#6B7280',
    lineHeight: 14,
  },
  switchTrack: {
    width: 40,
    height: 22,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color',
          transitionDuration: '150ms',
        } as object)
      : {}),
  },
  switchTrackOn: {
    backgroundColor: theme.colors.secondary,
  },
  switchPressed: {
    opacity: 0.85,
  },
  switchKnob: {
    width: 15,
    height: 15,
    borderRadius: 2,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  footerRow: {
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    alignItems: 'flex-end',
  },
  pressScale: {
    transform: [{ scale: 0.96 }],
  },
});
