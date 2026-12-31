import { useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { AccessibilityContext } from '../contexts/AccessibilityContext';

const QUERY = '(prefers-reduced-motion: reduce)';

function lerPreferenciaWeb(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia(QUERY).matches;
}

/**
 * Retorna `true` quando o usuário pediu menos movimento no sistema operacional
 * ou ativou a opção "Reduzir Animações" no menu de acessibilidade do UnBook.
 */
export function useReducedMotion(): boolean {
  const [reduzido, setReduzido] = useState<boolean>(lerPreferenciaWeb);
  const a11y = useContext(AccessibilityContext);

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mql = window.matchMedia(QUERY);
      const onChange = (e: MediaQueryListEvent) => setReduzido(e.matches);
      mql.addEventListener?.('change', onChange);
      return () => mql.removeEventListener?.('change', onChange);
    }

    let ativo = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((valor) => {
        if (ativo) setReduzido(valor);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduzido);
    return () => {
      ativo = false;
      sub?.remove?.();
    };
  }, []);

  return reduzido || Boolean(a11y?.reduceMotion);
}
