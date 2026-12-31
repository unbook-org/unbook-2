import React from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { theme } from '../../../constants/theme';
import { sombra } from '../estilos';

export type SecaoMateria =
  | 'ementa'
  | 'feedbacks'
  | 'requisitos'
  | 'docentes'
  | 'turmas'
  | 'perguntas';

interface TituloSecaoProps {
  /** Texto curto da tag neo-brutal (mesmo padrão das seções da landing page). */
  tag: string;
  titulo: string;
  subtitulo?: string;
  /** Conteúdo opcional alinhado à direita (badges, toggles, contadores). */
  acessorio?: React.ReactNode;
  corTag?: string;
  corTextoTag?: string;
  corTitulo?: string;
  corSubtitulo?: string;
  centralizado?: boolean;
  alinhamento?: 'esquerda' | 'centro' | 'direita';
  temaEscuro?: boolean;
}

/** Cabeçalho padrão das seções da matéria: tag + título + subtítulo. */
export function TituloSecao({
  tag,
  titulo,
  subtitulo,
  acessorio,
  corTag = theme.colors.surface.card,
  corTextoTag = theme.colors.dark,
  corTitulo,
  corSubtitulo,
  centralizado = false,
  alinhamento,
  temaEscuro = false,
}: TituloSecaoProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const isCentro = centralizado || alinhamento === 'centro';
  const isDireita = alinhamento === 'direita';
  const tituloColor = corTitulo ?? (temaEscuro ? theme.colors.white : theme.colors.dark);
  const subtituloColor =
    corSubtitulo ?? (temaEscuro ? 'rgba(255, 255, 255, 0.9)' : theme.colors.text.secondary);

  return (
    <View
      style={[
        styles.container,
        isMobile && styles.containerMobile,
        isCentro && styles.containerCentralizado,
      ]}
    >
      <View
        style={[
          styles.textos,
          isCentro && styles.textosCentralizados,
          isDireita && styles.textosDireita,
        ]}
      >
        <View style={[styles.tag, { backgroundColor: corTag }]}>
          <Text style={[styles.textoTag, { color: corTextoTag }]}>{tag}</Text>
        </View>
        <Text
          style={[
            styles.titulo,
            isMobile && styles.tituloMobile,
            { color: tituloColor },
            isCentro && styles.textoCentralizado,
            isDireita && styles.textoDireita,
          ]}
          accessibilityRole="header"
        >
          {titulo}
        </Text>
        {subtitulo ? (
          <Text
            style={[
              styles.subtitulo,
              isMobile && styles.subtituloMobile,
              { color: subtituloColor },
              isCentro && styles.textoCentralizado,
              isDireita && styles.textoDireita,
            ]}
          >
            {subtitulo}
          </Text>
        ) : null}
      </View>
      {acessorio ? <View style={styles.acessorio}>{acessorio}</View> : null}
    </View>
  );
}

/** Divisória tracejada entre seções, no estilo caderno. */
export function DivisoriaSecao() {
  return (
    <View
      style={[
        styles.divisoria,
        Platform.OS === 'web' ? ({ borderStyle: 'dashed' } as object) : null,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 22,
  },
  containerMobile: {
    marginBottom: 16,
    gap: 10,
  },
  containerCentralizado: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flexShrink: 1,
    alignItems: 'flex-start',
    gap: 8,
  },
  textosCentralizados: {
    width: '100%',
    alignItems: 'center',
  },
  textosDireita: {
    alignItems: 'flex-end',
  },
  tag: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 4,
    ...sombra(2),
  },
  textoTag: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  titulo: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  tituloMobile: {
    fontSize: 22,
    lineHeight: 27,
  },
  subtitulo: {
    fontSize: 14,
    lineHeight: 20,
    maxWidth: 640,
  },
  subtituloMobile: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  textoCentralizado: {
    textAlign: 'center',
  },
  textoDireita: {
    textAlign: 'right',
  },
  acessorio: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  divisoria: {
    width: '100%',
    height: 0,
    borderTopWidth: 2,
    borderColor: theme.colors.lightGray,
    marginVertical: 8,
  },
});
