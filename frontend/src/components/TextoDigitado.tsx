import React, { useEffect, useState } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

interface TextoDigitadoProps {
  texto: string;
  velocidadeMs?: number;
  style?: StyleProp<TextStyle>;
  mostrarCursor?: boolean;
}

export function TextoDigitado({
  texto,
  velocidadeMs = 14,
  style,
  mostrarCursor = true,
}: TextoDigitadoProps) {
  const [indice, setIndice] = useState(0);
  const [cursorVisivel, setCursorVisivel] = useState(true);

  useEffect(() => {
    if (!texto) return;
    let pos = 0;

    const timer = setInterval(() => {
      pos = Math.min(texto.length, pos + 2);
      setIndice(pos);
      if (pos >= texto.length) {
        clearInterval(timer);
      }
    }, velocidadeMs);

    return () => clearInterval(timer);
  }, [texto, velocidadeMs]);

  useEffect(() => {
    if (!mostrarCursor || indice >= texto.length) return;
    const blink = setInterval(() => {
      setCursorVisivel((v) => !v);
    }, 420);
    return () => clearInterval(blink);
  }, [mostrarCursor, indice, texto.length]);

  const concluido = indice >= texto.length;
  const exibido = texto.slice(0, indice);

  return (
    <Text style={style}>
      {exibido}
      {mostrarCursor && !concluido ? (cursorVisivel ? '|' : ' ') : ''}
    </Text>
  );
}
