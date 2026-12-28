import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { theme } from '../../../constants/theme';
import { ehFotoDocenteValida, obterIniciaisDocente } from '../../../utils/formatadorTexto';
import { coresMateria } from '../estilos';

interface AvatarDocenteProps {
  nome: string;
  urlFoto?: string | null;
  tamanho?: number;
  /** Índice usado para variar a cor de fundo do fallback com iniciais. */
  indice?: number;
  /** Cor da borda circular (ex: cor do turno que o docente ministra). */
  corBorda?: string;
  espessuraBorda?: number;
  rotuloSuperior?: string;
}

/** Foto circular do docente com borda cartoon; cai para iniciais se não houver foto. */
export function AvatarDocente({
  nome,
  urlFoto,
  tamanho = 64,
  indice = 0,
  corBorda = theme.colors.dark,
  espessuraBorda = 2.5,
  rotuloSuperior,
}: AvatarDocenteProps) {
  const [falhou, setFalhou] = useState(false);
  const mostrarFoto = ehFotoDocenteValida(urlFoto) && !falhou;
  const corFundo = coresMateria.avatares[indice % coresMateria.avatares.length];

  return (
    <View
      style={[
        styles.moldura,
        {
          width: tamanho,
          height: tamanho,
          borderRadius: tamanho / 2,
          backgroundColor: corFundo,
          borderColor: corBorda,
          borderWidth: espessuraBorda,
        },
      ]}
    >
      {mostrarFoto ? (
        <Image
          source={{ uri: urlFoto as string }}
          style={[styles.foto, { borderRadius: tamanho / 2 }]}
          resizeMode="cover"
          onError={() => setFalhou(true)}
          accessibilityLabel={`Foto de ${nome}`}
        />
      ) : (
        <View style={styles.fallbackCentro}>
          {rotuloSuperior ? (
            <Text style={[styles.rotuloSuperior, { fontSize: Math.max(9, Math.round(tamanho * 0.085)) }]}>
              {rotuloSuperior}
            </Text>
          ) : null}
          <Text style={[styles.iniciais, { fontSize: Math.round(tamanho * 0.32) }]}>
            {obterIniciaisDocente(nome)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  moldura: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  foto: {
    width: '100%',
    height: '100%',
  },
  fallbackCentro: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotuloSuperior: {
    fontWeight: '800',
    color: theme.colors.text.secondary,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  iniciais: {
    fontWeight: '900',
    color: theme.colors.dark,
  },
});
