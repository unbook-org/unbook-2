import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AlertTriangle, Check, Flag, X } from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { curva } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import type { MotivoDenunciaId } from '../../../services/reviews';
import { sombra } from '../../materia/estilos';

const MOTIVOS_DENUNCIA: { id: MotivoDenunciaId; label: string; desc: string }[] = [
  {
    id: 'ofensivo',
    label: 'Conteúdo ofensivo ou desrespeitoso',
    desc: 'Linguagem imprópria, xingamentos ou discurso hostil.',
  },
  {
    id: 'spam',
    label: 'Spam ou propaganda',
    desc: 'Divulgação indevida, links suspeitos ou texto repetitivo.',
  },
  {
    id: 'informacao_falsa',
    label: 'Informação falsa sobre a turma',
    desc: 'Relato claramente inventado ou sobre outra disciplina/docente.',
  },
  {
    id: 'assedio',
    label: 'Assédio ou ataque pessoal',
    desc: 'Ataques direcionados a estudantes ou exposição de dados pessoais.',
  },
  {
    id: 'outro',
    label: 'Outro motivo',
    desc: 'Descreva abaixo por que este conteúdo deve ser revisado.',
  },
];

interface ModalDenunciaComentarioProps {
  visible: boolean;
  autorAlvo?: string;
  enviando?: boolean;
  onClose: () => void;
  onConfirmar: (motivo: MotivoDenunciaId, detalhe: string) => void;
}

export function ModalDenunciaComentario({
  visible,
  autorAlvo,
  enviando = false,
  onClose,
  onConfirmar,
}: ModalDenunciaComentarioProps) {
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.94));
  const [motivo, setMotivo] = useState<MotivoDenunciaId>('ofensivo');
  const [detalhe, setDetalhe] = useState('');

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
        duration: 190,
        easing: curva.saida,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 210,
        easing: curva.saida,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, opacity, scale, reducedMotion]);

  const handleClose = () => {
    setDetalhe('');
    onClose();
  };

  const handleEnviar = () => {
    onConfirmar(motivo, detalhe.trim());
    setDetalhe('');
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <Pressable style={styles.overlay} onPress={handleClose}>
        <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <Flag size={16} color={theme.colors.white} strokeWidth={2.5} />
                </View>
                <View>
                  <Text style={styles.headerTag}>MODERAÇÃO</Text>
                  <Text style={styles.headerTitle}>Denunciar comentário</Text>
                </View>
              </View>
              <Pressable
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel="Fechar denúncia"
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              >
                <X size={16} color={theme.colors.dark} strokeWidth={2.6} />
              </Pressable>
            </View>

            <View style={styles.body}>
              <Text style={styles.subtitulo}>
                Selecione o motivo da denúncia{autorAlvo ? ` contra ${autorAlvo}` : ''}. Após confirmar, este relato ficará marcado em vermelho para você.
              </Text>

              <View style={styles.motivosList}>
                {MOTIVOS_DENUNCIA.map((item) => {
                  const ativo = motivo === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setMotivo(item.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: ativo }}
                      style={({ pressed }) => [
                        styles.motivoItem,
                        ativo && styles.motivoItemAtivo,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={[styles.radioBox, ativo && styles.radioBoxAtivo]}>
                        {ativo ? <Check size={12} color={theme.colors.white} strokeWidth={3} /> : null}
                      </View>
                      <View style={styles.motivoTextos}>
                        <Text style={styles.motivoLabel}>{item.label}</Text>
                        <Text style={styles.motivoDesc}>{item.desc}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.detalheGroup}>
                <Text style={styles.detalheLabel}>Detalhes adicionais (opcional)</Text>
                <TextInput
                  value={detalhe}
                  onChangeText={setDetalhe}
                  placeholder="Explique rapidamente o problema..."
                  placeholderTextColor="#9CA3AF"
                  multiline
                  maxLength={500}
                  style={styles.detalheInput}
                />
              </View>

              <View style={styles.avisoRow}>
                <AlertTriangle size={14} color="#B91C1C" strokeWidth={2.4} />
                <Text style={styles.avisoTxt}>
                  A denúncia é anônima e enviada à equipe de moderação.
                </Text>
              </View>

              <View style={styles.actionsRow}>
                <CartoonButton variant="white" size="sm" onPress={handleClose}>
                  Cancelar
                </CartoonButton>
                <View style={enviando ? styles.disabled : undefined}>
                  <CartoonButton variant="danger" size="sm" onPress={handleEnviar}>
                    {enviando ? (
                      <ActivityIndicator size="small" color={theme.colors.white} />
                    ) : (
                      'Enviar denúncia'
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
    backgroundColor: 'rgba(15, 23, 42, 0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(3px)' } as object) : {}),
  },
  card: {
    width: '100%',
    maxWidth: 490,
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    ...sombra(6),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEE2E2',
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 34,
    height: 34,
    backgroundColor: '#DC2626',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTag: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#991B1B',
    letterSpacing: 0.9,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  closeBtn: {
    width: 30,
    height: 30,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  body: {
    padding: 18,
    gap: 12,
  },
  subtitulo: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.text.secondary,
  },
  motivosList: {
    gap: 8,
  },
  motivoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: '#D1D5DB',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  motivoItemAtivo: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },
  radioBox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioBoxAtivo: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  motivoTextos: {
    flex: 1,
    gap: 2,
  },
  motivoLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  motivoDesc: {
    fontSize: 11.5,
    lineHeight: 16,
    color: theme.colors.text.secondary,
  },
  detalheGroup: {
    gap: 5,
  },
  detalheLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  detalheInput: {
    minHeight: 68,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: '#FAF9F5',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  avisoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
  },
  avisoTxt: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#991B1B',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.55,
  },
});
