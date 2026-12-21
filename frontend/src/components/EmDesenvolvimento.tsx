import React, { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AlertTriangle, Construction, Sparkles, X } from 'lucide-react-native';
import Svg, { Defs, Pattern, Polygon, Rect } from 'react-native-svg';
import { curva, curvaCss } from '../constants/motion';
import { theme } from '../constants/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { CartoonButton } from './CartoonButton';

function ListrasPerigo({ id, altura = 44 }: { id: string; altura?: number }) {
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[
          styles.listrasBase,
          {
            height: altura,
            backgroundImage:
              'repeating-linear-gradient(-45deg, #FACC15 0px, #FACC15 16px, #1F1F1F 16px, #1F1F1F 32px)',
          } as object,
        ]}
      />
    );
  }

  return (
    <View pointerEvents="none" style={[styles.listrasBase, { height: altura }]}>
      <Svg width="100%" height={altura}>
        <Defs>
          <Pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse">
            <Rect width="32" height="32" fill="#FACC15" />
            <Polygon points="0,32 16,32 32,16 32,0" fill="#1F1F1F" />
            <Polygon points="0,0 16,0 0,16" fill="#1F1F1F" />
          </Pattern>
        </Defs>
        <Rect width="100%" height={altura} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export interface FitaPoliciaProps {
  texto?: string;
  inclinacao?: string;
  compacta?: boolean;
  onPress?: () => void;
  patternId?: string;
}

export function FitaPolicia({
  texto = 'EM DESENVOLVIMENTO • EM BREVE',
  inclinacao = '0deg',
  compacta = false,
  onPress,
  patternId = 'fita-policia-padrao',
}: FitaPoliciaProps) {
  const [hover, setHover] = useState(false);
  const altura = compacta ? 36 : 46;

  const conteudo = (
    <View
      style={[
        styles.fitaContainer,
        {
          height: altura,
          transform: [{ rotate: inclinacao }, ...(hover ? [{ scale: 1.005 }] : [])],
        },
        Platform.OS === 'web'
          ? ({
              transitionProperty: 'transform, opacity',
              transitionDuration: '160ms',
              transitionTimingFunction: curvaCss.saida,
            } as object)
          : null,
      ]}
    >
      <ListrasPerigo id={patternId} altura={altura} />
      <View style={styles.fitaCentro}>
        <View style={[styles.fitaEtiqueta, compacta && styles.fitaEtiquetaCompacta]}>
          <AlertTriangle size={compacta ? 13 : 15} color="#FACC15" strokeWidth={2.6} />
          <Text style={[styles.fitaTexto, compacta && styles.fitaTextoCompacto]} numberOfLines={1}>
            {texto}
          </Text>
          <AlertTriangle size={compacta ? 13 : 15} color="#FACC15" strokeWidth={2.6} />
        </View>
      </View>
    </View>
  );

  if (!onPress) {
    return conteudo;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={texto}
      // @ts-expect-error - eventos de mouse no react-native-web
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={({ pressed }) => [styles.fitaBotao, pressed && styles.fitaPressed]}
    >
      {conteudo}
    </Pressable>
  );
}

export interface ModalEmDesenvolvimentoProps {
  visible: boolean;
  titulo?: string;
  funcionalidade?: string;
  descricao?: string;
  itensEmConstrucao?: string[];
  onClose: () => void;
  onExplorar?: () => void;
}

export function ModalEmDesenvolvimento({
  visible,
  titulo = 'Funcionalidade em construção',
  funcionalidade = 'ÁREA ISOLADA • EM DESENVOLVIMENTO',
  descricao = 'Estamos finalizando esta área para os testes da comunidade. Enquanto isso, explore o catálogo, matérias, turmas, avaliações e seu perfil.',
  itensEmConstrucao = [],
  onClose,
  onExplorar,
}: ModalEmDesenvolvimentoProps) {
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.95));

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
        duration: 200,
        easing: curva.saida,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 220,
        easing: curva.saida,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, opacity, scale, reducedMotion]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View
          style={[
            styles.modalCard,
            {
              opacity,
              transform: [{ scale }],
            },
          ]}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalStripeHeader}>
              <ListrasPerigo id="modal-dev-stripe" altura={22} />
            </View>

            <View style={styles.modalBody}>
              <View style={styles.modalTopRow}>
                <View style={styles.badgeIsolada}>
                  <Construction size={13} color={theme.colors.dark} strokeWidth={2.5} />
                  <Text style={styles.badgeIsoladaTxt}>{funcionalidade}</Text>
                </View>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Fechar aviso"
                  style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
                >
                  <X size={16} color={theme.colors.dark} strokeWidth={2.6} />
                </Pressable>
              </View>

              <Text style={styles.modalTitle}>{titulo}</Text>
              <Text style={styles.modalDesc}>{descricao}</Text>

              {itensEmConstrucao.length > 0 ? (
                <View style={styles.listaBox}>
                  <Text style={styles.listaTitulo}>O QUE VEM POR AÍ</Text>
                  {itensEmConstrucao.map((item, idx) => (
                    <View key={idx} style={styles.listaItem}>
                      <View style={styles.listaBullet}>
                        <Sparkles size={11} color={theme.colors.dark} strokeWidth={2.4} />
                      </View>
                      <Text style={styles.listaItemTxt}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={styles.actionsRow}>
                <CartoonButton variant="white" size="sm" onPress={onClose}>
                  Voltar
                </CartoonButton>
                {onExplorar ? (
                  <CartoonButton variant="primary" size="sm" onPress={onExplorar}>
                    Explorar catálogo
                  </CartoonButton>
                ) : null}
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  listrasBase: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    overflow: 'hidden',
  },
  fitaBotao: {
    width: '100%',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  fitaPressed: {
    transform: [{ scale: 0.99 }],
  },
  fitaContainer: {
    width: '100%',
    borderTopWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: theme.colors.dark,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#FACC15',
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' } as object)
      : { elevation: 4 }),
  },
  fitaCentro: {
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fitaEtiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.dark,
    borderWidth: 2,
    borderColor: '#FACC15',
    paddingHorizontal: 16,
    paddingVertical: 5,
  },
  fitaEtiquetaCompacta: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    gap: 6,
  },
  fitaTexto: {
    color: '#FACC15',
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  fitaTextoCompacto: {
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(3px)' } as object) : {}),
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '6px 6px 0px #1F1F1F' } as object)
      : {
          shadowColor: '#1F1F1F',
          shadowOffset: { width: 6, height: 6 },
          shadowOpacity: 1,
          shadowRadius: 0,
          elevation: 10,
        }),
  },
  modalStripeHeader: {
    height: 22,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    backgroundColor: '#FACC15',
    overflow: 'hidden',
  },
  modalBody: {
    padding: 26,
    gap: 14,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  badgeIsolada: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FACC15',
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeIsoladaTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: '#FAF9F5',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  closeBtnPressed: {
    transform: [{ scale: 0.94 }],
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.4,
  },
  modalDesc: {
    fontSize: 14.5,
    lineHeight: 22,
    color: theme.colors.text.secondary,
  },
  listaBox: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 14,
    gap: 9,
  },
  listaTitulo: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  listaItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  listaBullet: {
    width: 20,
    height: 20,
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  listaItemTxt: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: theme.colors.dark,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
    flexWrap: 'wrap',
  },
});
