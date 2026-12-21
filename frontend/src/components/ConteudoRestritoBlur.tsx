import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { curvaCss } from '../constants/motion';
import { theme } from '../constants/theme';
import { sombra } from '../screens/materia/estilos';

const ALFABETO_OFUSCACAO = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz0123456789';

/**
 * Substitui deterministicamente letras e dígitos por caracteres embaralhados,
 * garantindo que nenhum dado real exista no DOM caso o blur seja removido via DevTools.
 */
export function ofuscarTexto(texto: string, semente = 17): string {
  if (!texto) return '';
  let out = '';
  let estado = Math.abs(Math.floor(semente)) + texto.length * 31;
  for (let i = 0; i < texto.length; i += 1) {
    const ch = texto[i];
    if (/[A-Za-zÀ-ÿ0-9]/.test(ch)) {
      estado = (estado * 1664525 + 1013904223) >>> 0;
      const idx = estado % ALFABETO_OFUSCACAO.length;
      out += ALFABETO_OFUSCACAO[idx];
    } else {
      out += ch;
    }
  }
  return out;
}

/** Retorna um número fictício determinístico para substituir métricas bloqueadas. */
export function ofuscarNumero(valor: number, semente = 7): number {
  const hash = Math.abs((Math.round(valor) + 13) * 37 + semente * 17);
  return 15 + (hash % 70);
}

export interface ConteudoRestritoBlurProps {
  bloqueado: boolean;
  titulo: string;
  descricao: string;
  onEntrar: () => void;
  onCadastrar?: () => void;
  children: React.ReactNode;
}

export function ConteudoRestritoBlur({
  bloqueado,
  titulo,
  descricao,
  onEntrar,
  onCadastrar,
  children,
}: ConteudoRestritoBlurProps) {
  const [btnHover, setBtnHover] = useState(false);

  if (!bloqueado) {
    return <>{children}</>;
  }

  return (
    <View style={styles.wrapper}>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        style={[
          styles.conteudoOfuscado,
          Platform.OS === 'web'
            ? ({
                filter: 'blur(7px)',
                userSelect: 'none',
                WebkitUserSelect: 'none',
              } as object)
            : styles.conteudoOfuscadoNative,
        ]}
      >
        {children}
      </View>

      <View
        style={[
          styles.overlay,
          Platform.OS === 'web'
            ? ({
                backdropFilter: 'blur(3px)',
                WebkitBackdropFilter: 'blur(3px)',
              } as object)
            : null,
        ]}
      >
        <View style={styles.lockCard}>
          <View style={styles.lockIconBadge}>
            <Lock size={22} color={theme.colors.dark} strokeWidth={2.4} />
          </View>

          <Text style={styles.lockTitulo}>{titulo}</Text>
          <Text style={styles.lockDescricao}>{descricao}</Text>

          <Pressable
            onPress={onEntrar}
            onHoverIn={() => setBtnHover(true)}
            onHoverOut={() => setBtnHover(false)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.btnEntrar,
              btnHover && styles.btnEntrarHover,
              pressed && styles.btnPress,
            ]}
          >
            <Text style={styles.btnEntrarTxt}>Entrar com e-mail UnB</Text>
          </Pressable>

          {onCadastrar ? (
            <Pressable
              onPress={onCadastrar}
              accessibilityRole="button"
              style={({ pressed }) => [styles.linkCadastroWrap, pressed && styles.btnPress]}
            >
              <Text style={styles.linkCadastroTxt}>
                Não tem conta? <Text style={styles.linkCadastroBold}>Cadastre-se grátis</Text>
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
  },
  conteudoOfuscado: {
    opacity: 0.55,
  },
  conteudoOfuscadoNative: {
    opacity: 0.25,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(250, 249, 245, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    zIndex: 20,
  },
  lockCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    paddingHorizontal: 26,
    paddingVertical: 26,
    alignItems: 'center',
    gap: 12,
    ...sombra(6),
  },
  lockIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FAE100',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(2),
  },
  lockTitulo: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  lockDescricao: {
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
    lineHeight: 20,
  },
  btnEntrar: {
    width: '100%',
    height: 46,
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '160ms',
          transitionTimingFunction: curvaCss.saida,
        } as object)
      : {}),
  },
  btnEntrarHover: {
    transform: [{ translateY: -2 }],
    ...sombra(6),
  },
  btnPress: {
    transform: [{ scale: 0.97 }],
  },
  btnEntrarTxt: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  linkCadastroWrap: {
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  linkCadastroTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.gray,
  },
  linkCadastroBold: {
    fontWeight: '900',
    color: theme.colors.primary,
  },
});
