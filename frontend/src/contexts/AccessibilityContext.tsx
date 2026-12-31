import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

export type FontScale = 100 | 112 | 125;

export interface AccessibilityPrefs {
  fontScale: FontScale;
  highContrast: boolean;
  reduceMotion: boolean;
  highlightLinks: boolean;
}

export interface AccessibilityContextValue extends AccessibilityPrefs {
  hasCustomPrefs: boolean;
  setFontScale: (scale: FontScale) => void;
  toggleHighContrast: () => void;
  toggleReduceMotion: () => void;
  toggleHighlightLinks: () => void;
  resetPrefs: () => void;
}

const STORAGE_KEY = 'unbook_accessibility_prefs_v1';

const DEFAULT_PREFS: AccessibilityPrefs = {
  fontScale: 100,
  highContrast: false,
  reduceMotion: false,
  highlightLinks: false,
};

function validarFontScale(valor: unknown): FontScale {
  if (valor === 112 || valor === 125) return valor;
  return 100;
}

function lerPrefsArmazenadas(): AccessibilityPrefs {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return DEFAULT_PREFS;
  }
  try {
    const bruto = window.localStorage.getItem(STORAGE_KEY);
    if (!bruto) return DEFAULT_PREFS;
    const parsed = JSON.parse(bruto) as Partial<AccessibilityPrefs>;
    return {
      fontScale: validarFontScale(parsed.fontScale),
      highContrast: Boolean(parsed.highContrast),
      reduceMotion: Boolean(parsed.reduceMotion),
      highlightLinks: Boolean(parsed.highlightLinks),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function aplicarAtributosHtml(prefs: AccessibilityPrefs): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const root = document.documentElement;

  if (prefs.fontScale !== 100) {
    root.setAttribute('data-a11y-font', String(prefs.fontScale));
  } else {
    root.removeAttribute('data-a11y-font');
  }

  if (prefs.highContrast) {
    root.setAttribute('data-a11y-contrast', 'high');
  } else {
    root.removeAttribute('data-a11y-contrast');
  }

  if (prefs.reduceMotion) {
    root.setAttribute('data-a11y-reduced-motion', 'true');
  } else {
    root.removeAttribute('data-a11y-reduced-motion');
  }

  if (prefs.highlightLinks) {
    root.setAttribute('data-a11y-links', 'true');
  } else {
    root.removeAttribute('data-a11y-links');
  }
}

export const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(lerPrefsArmazenadas);

  useEffect(() => {
    aplicarAtributosHtml(prefs);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      } catch {
        // Ignora erro de quota / modo privado restrito
      }
    }
  }, [prefs]);

  const setFontScale = useCallback((fontScale: FontScale) => {
    setPrefs((prev) => ({ ...prev, fontScale }));
  }, []);

  const toggleHighContrast = useCallback(() => {
    setPrefs((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  }, []);

  const toggleReduceMotion = useCallback(() => {
    setPrefs((prev) => ({ ...prev, reduceMotion: !prev.reduceMotion }));
  }, []);

  const toggleHighlightLinks = useCallback(() => {
    setPrefs((prev) => ({ ...prev, highlightLinks: !prev.highlightLinks }));
  }, []);

  const resetPrefs = useCallback(() => {
    setPrefs(DEFAULT_PREFS);
  }, []);

  const hasCustomPrefs =
    prefs.fontScale !== 100 ||
    prefs.highContrast ||
    prefs.reduceMotion ||
    prefs.highlightLinks;

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      ...prefs,
      hasCustomPrefs,
      setFontScale,
      toggleHighContrast,
      toggleReduceMotion,
      toggleHighlightLinks,
      resetPrefs,
    }),
    [
      prefs,
      hasCustomPrefs,
      setFontScale,
      toggleHighContrast,
      toggleReduceMotion,
      toggleHighlightLinks,
      resetPrefs,
    ],
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility deve ser usado dentro de <AccessibilityProvider>');
  }
  return ctx;
}
