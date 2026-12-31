import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Flag,
  HelpCircle,
  Lock,
  Megaphone,
  MessageSquareWarning,
  ShieldAlert,
  X,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { curva } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import type { MotivoDenunciaId } from '../../../services/reviews';
import { sombra } from '../../materia/estilos';

interface MotivoConfig {
  id: MotivoDenunciaId;
  label: string;
  desc: string;
  Icon: typeof Flag;
}

const MOTIVOS_DENUNCIA: MotivoConfig[] = [
  {
    id: 'ofensivo',
    label: 'Conteúdo ofensivo ou desrespeitoso',
    desc: 'Xingamentos, ataques gratuitos ou discurso hostil.',
    Icon: MessageSquareWarning,
  },
  {
    id: 'assedio',
    label: 'Assédio ou exposição pessoal',
    desc: 'Ataques direcionados a pessoas ou vazamento de dados.',
    Icon: ShieldAlert,
  },
  {
    id: 'informacao_falsa',
    label: 'Informação falsa sobre a turma',
    desc: 'Relato inventado ou sobre outra matéria/docente.',
    Icon: AlertCircle,
  },
  {
    id: 'spam',
    label: 'Spam ou propaganda',
    desc: 'Divulgação indevida, links suspeitos ou repetição.',
    Icon: Megaphone,
  },
  {
    id: 'outro',
    label: 'Outro motivo',
    desc: 'Conte abaixo o que há de errado com este conteúdo.',
    Icon: HelpCircle,
  },
];

const MAX_DETALHE = 500;

interface ModalDenunciaComentarioProps {
  visible: boolean;
  tipoAlvo?: 'comentario' | 'resposta';
  autorAlvo?: string;
  trechoAlvo?: string;
  enviando?: boolean;
  erroExterno?: string | null;
  onClose: () => void;
  onConfirmar: (motivo: MotivoDenunciaId, detalhe: string) => Promise<boolean> | void;
}

export function ModalDenunciaComentario({
  visible,
  tipoAlvo = 'comentario',
  autorAlvo,
  trechoAlvo,
  enviando = false,
  erroExterno = null,
  onClose,
  onConfirmar,
}: ModalDenunciaComentarioProps) {
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.94));
  const [motivo, setMotivo] = useState<MotivoDenunciaId>('ofensivo');
  const [detalhe, setDetalhe] = useState('');
  const [erroValidacao, setErroValidacao] = useState<string | null>(null);
  const [concluido, setConcluido] = useState(false);

  const rotuloTipo = tipoAlvo === 'resposta' ? 'resposta' : 'comentário';
  const detalheLimpo = detalhe.trim();
  const exigeDetalhe = motivo === 'outro';
  const podeEnviar = !enviando && (!exigeDetalhe || detalheLimpo.length >= 5);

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
        duration: 180,
        easing: curva.saida,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 200,
        easing: curva.saida,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, opacity, scale, reducedMotion]);

  const handleClose = () => {
    if (enviando) return;
    setMotivo('ofensivo');
    setDetalhe('');
    setErroValidacao(null);
    setConcluido(false);
    onClose();
  };

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !enviando) {
        setMotivo('ofensivo');
        setDetalhe('');
        setErroValidacao(null);
        setConcluido(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, enviando, onClose]);

  const handleEnviar = async () => {
    if (exigeDetalhe && detalheLimpo.length < 5) {
      setErroValidacao('Descreva brevemente o motivo (mínimo de 5 caracteres).');
      return;
    }
    setErroValidacao(null);
    const ok = await onConfirmar(motivo, detalheLimpo);
    if (ok !== false) {
      setConcluido(true);
    }
  };

  const erroExibido = erroValidacao || erroExterno;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <Pressable style={styles.overlay} onPress={handleClose}>
        <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
          <Pressable onPress={(e) => e.stopPropagation()} style={styles.cardInner}>
            {/* Cabeçalho fixo */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={[styles.headerIcon, concluido && styles.headerIconSucesso]}>
                  {concluido ? (
                    <CheckCircle2 size={17} color={theme.colors.white} strokeWidth={2.5} />
                  ) : (
                    <Flag size={16} color={theme.colors.white} strokeWidth={2.5} />
                  )}
                </View>
                <View style={styles.headerTitleCol}>
                  <Text style={[styles.headerTag, concluido && styles.headerTagSucesso]}>
                    {concluido ? 'MODERAÇÃO NOTIFICADA' : 'MODERAÇÃO DA COMUNIDADE'}
                  </Text>
                  <Text style={styles.headerTitle}>
                    {concluido ? 'Denúncia registrada' : `Denunciar ${rotuloTipo}`}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={handleClose}
                disabled={enviando}
                accessibilityRole="button"
                accessibilityLabel="Fechar janela de denúncia"
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              >
                <X size={16} color={theme.colors.dark} strokeWidth={2.6} />
              </Pressable>
            </View>

            {concluido ? (
              <View style={styles.sucessoBody}>
                <View style={styles.sucessoCard}>
                  <Text style={styles.sucessoTitulo}>
                    Obrigado por ajudar a manter o UnBook saudável.
                  </Text>
                  <Text style={styles.sucessoTexto}>
                    Sua denúncia é anônima e já foi encaminhada para revisão. Enquanto isso,{' '}
                    {tipoAlvo === 'resposta' ? 'esta resposta ficará' : 'este relato ficará'}{' '}
                    sinalizado discretamente para você.
                  </Text>
                </View>

                <View style={styles.footerRow}>
                  <CartoonButton variant="dark" size="sm" onPress={handleClose}>
                    Voltar para a turma
                  </CartoonButton>
                </View>
              </View>
            ) : (
              <>
                {/* Corpo rolável para nunca cortar em telas menores */}
                <ScrollView
                  style={styles.scrollBody}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={true}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Prévia do conteúdo denunciado */}
                  {autorAlvo || trechoAlvo ? (
                    <View style={styles.quotePreview}>
                      <View style={styles.quoteMetaRow}>
                        <Text style={styles.quoteTipoBadge}>
                          {tipoAlvo === 'resposta' ? 'RESPOSTA' : 'COMENTÁRIO'}
                        </Text>
                        {autorAlvo ? (
                          <Text style={styles.quoteAutor} numberOfLines={1}>
                            de {autorAlvo}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={styles.quoteTexto} numberOfLines={2}>
                        {trechoAlvo?.trim()
                          ? `"${trechoAlvo.trim()}"`
                          : 'Conteúdo publicado com figurinha GIF'}
                      </Text>
                    </View>
                  ) : null}

                  <Text style={styles.sectionLabel}>Por que você está denunciando?</Text>

                  <View style={styles.motivosList}>
                    {MOTIVOS_DENUNCIA.map((item) => {
                      const ativo = motivo === item.id;
                      const Icone = item.Icon;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => {
                            setMotivo(item.id);
                            setErroValidacao(null);
                          }}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: ativo }}
                          style={({ pressed }) => [
                            styles.motivoItem,
                            ativo && styles.motivoItemAtivo,
                            pressed && styles.pressed,
                          ]}
                        >
                          <View style={[styles.motivoIconWrap, ativo && styles.motivoIconWrapAtivo]}>
                            <Icone
                              size={15}
                              color={ativo ? theme.colors.white : theme.colors.dark}
                              strokeWidth={2.3}
                            />
                          </View>
                          <View style={styles.motivoTextos}>
                            <Text style={styles.motivoLabel}>{item.label}</Text>
                            <Text style={styles.motivoDesc}>{item.desc}</Text>
                          </View>
                          <View style={[styles.radioBox, ativo && styles.radioBoxAtivo]}>
                            {ativo ? (
                              <Check size={12} color={theme.colors.white} strokeWidth={3} />
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={styles.detalheGroup}>
                    <View style={styles.detalheLabelRow}>
                      <Text style={styles.detalheLabel}>
                        {exigeDetalhe ? 'Descreva o problema (obrigatório)' : 'Detalhes extras (opcional)'}
                      </Text>
                      <Text style={styles.detalheCounter}>
                        {detalhe.length}/{MAX_DETALHE}
                      </Text>
                    </View>
                    <TextInput
                      value={detalhe}
                      onChangeText={(txt) => {
                        setDetalhe(txt);
                        if (erroValidacao) setErroValidacao(null);
                      }}
                      placeholder={
                        exigeDetalhe
                          ? 'Explique em poucas palavras o motivo da denúncia...'
                          : 'Se quiser, acrescente contexto para a moderação...'
                      }
                      placeholderTextColor={theme.colors.gray}
                      multiline
                      maxLength={MAX_DETALHE}
                      style={[
                        styles.detalheInput,
                        exigeDetalhe && detalheLimpo.length < 5 && styles.detalheInputObrigatorio,
                      ]}
                    />
                  </View>

                  {erroExibido ? (
                    <View style={styles.erroBox}>
                      <AlertCircle size={15} color="#991B1B" strokeWidth={2.4} />
                      <Text style={styles.erroTxt}>{erroExibido}</Text>
                    </View>
                  ) : null}
                </ScrollView>

                {/* Rodapé fixo */}
                <View style={styles.footer}>
                  <View style={styles.anonimoRow}>
                    <Lock size={12} color={theme.colors.text.secondary} strokeWidth={2.4} />
                    <Text style={styles.anonimoTxt}>
                      Sua identidade não é revelada ao autor.
                    </Text>
                  </View>

                  <View style={styles.footerRow}>
                    <CartoonButton variant="white" size="sm" onPress={handleClose}>
                      Cancelar
                    </CartoonButton>
                    <View style={!podeEnviar ? styles.disabled : undefined}>
                      <CartoonButton
                        variant="danger"
                        size="sm"
                        onPress={podeEnviar ? handleEnviar : undefined}
                        accessibilityLabel="Confirmar denúncia"
                      >
                        {enviando ? (
                          <ActivityIndicator size="small" color={theme.colors.white} />
                        ) : (
                          'Enviar denúncia'
                        )}
                      </CartoonButton>
                    </View>
                  </View>
                </View>
              </>
            )}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 22, 34, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(4px)' } as object) : {}),
  },
  card: {
    width: '100%',
    maxWidth: 510,
    maxHeight: '90%',
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
    ...sombra(6),
  },
  cardInner: {
    maxHeight: '100%',
    flexShrink: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: theme.colors.surface.cardWarm,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  headerTitleCol: {
    flex: 1,
    gap: 1,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: theme.borderRadius.xs + 2,
    backgroundColor: theme.colors.danger,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(2),
  },
  headerIconSucesso: {
    backgroundColor: theme.colors.secondary,
  },
  headerTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#B91C1C',
    letterSpacing: 0.7,
  },
  headerTagSucesso: {
    color: theme.colors.secondary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: theme.borderRadius.xs,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  scrollBody: {
    flexShrink: 1,
  },
  scrollContent: {
    padding: 18,
    gap: 14,
  },
  quotePreview: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.danger,
    borderRadius: theme.borderRadius.xs + 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 5,
  },
  quoteMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quoteTipoBadge: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.white,
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    letterSpacing: 0.6,
  },
  quoteAutor: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.text.primary,
  },
  quoteTexto: {
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic',
    color: theme.colors.text.secondary,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  motivosList: {
    gap: 8,
  },
  motivoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.xs + 2,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'border-color 0.14s ease, background-color 0.14s ease' } as object)
      : {}),
  },
  motivoItemAtivo: {
    backgroundColor: '#FFF5F5',
    borderColor: theme.colors.dark,
    ...sombra(2),
  },
  motivoIconWrap: {
    width: 30,
    height: 30,
    borderRadius: theme.borderRadius.xs,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  motivoIconWrapAtivo: {
    backgroundColor: theme.colors.danger,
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
  radioBox: {
    width: 20,
    height: 20,
    borderRadius: theme.borderRadius.full,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioBoxAtivo: {
    backgroundColor: theme.colors.danger,
  },
  detalheGroup: {
    gap: 6,
  },
  detalheLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detalheLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  detalheCounter: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  detalheInput: {
    minHeight: 74,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs + 2,
    backgroundColor: theme.colors.surface.cardWarm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    lineHeight: 20,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  detalheInputObrigatorio: {
    borderColor: theme.colors.danger,
  },
  erroBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: theme.colors.danger,
    borderRadius: theme.borderRadius.xs + 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  erroTxt: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#991B1B',
  },
  footer: {
    borderTopWidth: 2,
    borderTopColor: theme.colors.dark,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 10,
  },
  anonimoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  anonimoTxt: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  sucessoBody: {
    padding: 20,
    gap: 16,
  },
  sucessoCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs + 2,
    padding: 14,
    gap: 6,
  },
  sucessoTitulo: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  sucessoTexto: {
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.text.primary,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.5,
  },
});
