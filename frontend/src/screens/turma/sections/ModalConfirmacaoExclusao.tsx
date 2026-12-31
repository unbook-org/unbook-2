import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Trash2, X } from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { curva } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { sombra } from '../../materia/estilos';

interface ModalConfirmacaoExclusaoProps {
  visible: boolean;
  tipo: 'comentario' | 'resposta';
  trecho?: string;
  excluindo?: boolean;
  onClose: () => void;
  onConfirmar: () => void | Promise<void>;
}

export function ModalConfirmacaoExclusao({
  visible,
  tipo,
  trecho,
  excluindo = false,
  onClose,
  onConfirmar,
}: ModalConfirmacaoExclusaoProps) {
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.94));

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      opacity.setValue(1);
      scale.setValue(1);
      return;
    }
    opacity.setValue(0);
    scale.setValue(0.94);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 160,
        easing: curva.saida,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 180,
        easing: curva.saida,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, opacity, scale, reducedMotion]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !excluindo) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, excluindo, onClose]);

  const rotulo = tipo === 'resposta' ? 'resposta' : 'comentário';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={excluindo ? undefined : onClose}>
        <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.iconBox}>
                  <Trash2 size={16} color={theme.colors.white} strokeWidth={2.5} />
                </View>
                <Text style={styles.title}>Excluir {rotulo}?</Text>
              </View>
              <Pressable
                onPress={onClose}
                disabled={excluindo}
                accessibilityRole="button"
                accessibilityLabel="Fechar confirmação"
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              >
                <X size={15} color={theme.colors.dark} strokeWidth={2.6} />
              </Pressable>
            </View>

            <View style={styles.body}>
              <Text style={styles.desc}>
                Esta ação remove o texto e o GIF publicados.{' '}
                {tipo === 'comentario'
                  ? 'Seus votos no Raio-X da turma e seus UnBookins permanecem intactos.'
                  : 'Não será possível desfazer depois.'}
              </Text>

              {trecho?.trim() ? (
                <View style={styles.preview}>
                  <Text style={styles.previewTxt} numberOfLines={2}>
                    &ldquo;{trecho.trim()}&rdquo;
                  </Text>
                </View>
              ) : null}

              <View style={styles.actions}>
                <CartoonButton variant="white" size="sm" onPress={excluindo ? undefined : onClose}>
                  Cancelar
                </CartoonButton>
                <View style={excluindo ? styles.disabled : undefined}>
                  <CartoonButton
                    variant="danger"
                    size="sm"
                    onPress={excluindo ? undefined : onConfirmar}
                  >
                    {excluindo ? (
                      <ActivityIndicator size="small" color={theme.colors.white} />
                    ) : (
                      `Excluir ${rotulo}`
                    )}
                  </CartoonButton>
                </View>
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 22, 34, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(3px)' } as object) : {}),
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
    ...sombra(6),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface.cardWarm,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: theme.borderRadius.xs + 2,
    backgroundColor: theme.colors.danger,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: theme.borderRadius.xs,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  body: {
    padding: 16,
    gap: 12,
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: theme.colors.text.primary,
  },
  preview: {
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderLeftWidth: 3.5,
    borderLeftColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  previewTxt: {
    fontSize: 12.5,
    fontStyle: 'italic',
    color: theme.colors.text.secondary,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.55,
  },
});
