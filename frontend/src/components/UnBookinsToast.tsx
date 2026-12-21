import React, { useEffect, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Coins, X } from 'lucide-react-native';
import { curva } from '../constants/motion';
import { theme } from '../constants/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface UnBookinsToastData {
  id: number;
  ganhos: number;
  mensagem: string;
}

interface UnBookinsToastProps {
  toast: UnBookinsToastData | null;
  onDismiss: () => void;
}

export function UnBookinsToast({ toast, onDismiss }: UnBookinsToastProps) {
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(-20));
  const [scale] = useState(() => new Animated.Value(0.96));

  useEffect(() => {
    if (!toast) return;

    if (reducedMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      scale.setValue(1);
    } else {
      opacity.setValue(0);
      translateY.setValue(-18);
      scale.setValue(0.95);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 240,
          easing: curva.saida,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 260,
          easing: curva.saida,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 260,
          easing: curva.saida,
          useNativeDriver: true,
        }),
      ]).start();
    }

    const timer = setTimeout(() => {
      if (reducedMotion) {
        onDismiss();
        return;
      }
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          easing: curva.saida,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -12,
          duration: 180,
          easing: curva.saida,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) onDismiss();
      });
    }, 4200);

    return () => clearTimeout(timer);
  }, [toast, opacity, translateY, scale, reducedMotion, onDismiss]);

  if (!toast) return null;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.card,
          {
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
        accessibilityRole="alert"
      >
        <View style={styles.iconWrap}>
          <Coins size={20} color="#854D0E" strokeWidth={2.4} />
        </View>
        <View style={styles.textWrap}>
          <View style={styles.topRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>+{toast.ganhos} U$ UnBookins</Text>
            </View>
          </View>
          <Text style={styles.mensagem} numberOfLines={2}>
            {toast.mensagem}
          </Text>
        </View>
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Fechar aviso"
          style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
        >
          <X size={16} color={theme.colors.text.secondary} strokeWidth={2.4} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as 'absolute',
    top: 20,
    right: 20,
    zIndex: 9999,
    maxWidth: 360,
    width: '90%',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14), 3px 3px 0 #1F1F1F' } as object)
      : {
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }),
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#CA8A04',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#009A5E',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#065F46',
  },
  mensagem: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: theme.colors.dark,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnPressed: {
    opacity: 0.6,
    transform: [{ scale: 0.94 }],
  },
});
