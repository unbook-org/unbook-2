import { useEffect } from 'react';
import { Platform } from 'react-native';

const STORAGE_KEY = 'unbook_pending_section';

/**
 * Escuta pedidos de rolagem cross-page vindos da Navbar ou de links internos
 * (via `sessionStorage` e `CustomEvent('unbook:scrolltosection')`).
 * Rola suavemente até o elemento assim que ele estiver visível no DOM.
 */
export function useScrollToPendingSection(): void {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    let timer: ReturnType<typeof setInterval> | null = null;
    const limparTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const tentarRolarPendente = (ev?: Event) => {
      const detailId = (ev as CustomEvent<string> | undefined)?.detail;
      let sectionId = detailId ?? null;
      if (!sectionId) {
        try {
          sectionId = window.sessionStorage.getItem(STORAGE_KEY);
        } catch {
          sectionId = null;
        }
      }
      if (!sectionId) return;

      limparTimer();
      let tentativas = 0;
      timer = setInterval(() => {
        tentativas += 1;
        const el = document.getElementById(sectionId);
        if (el && el.offsetParent !== null) {
          try {
            window.sessionStorage.removeItem(STORAGE_KEY);
          } catch {
            // Ignora erro de storage
          }
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          limparTimer();
        } else if (tentativas >= 25) {
          try {
            window.sessionStorage.removeItem(STORAGE_KEY);
          } catch {
            // Ignora erro de storage
          }
          limparTimer();
        }
      }, 60);
    };

    tentarRolarPendente();
    window.addEventListener('unbook:scrolltosection', tentarRolarPendente);
    window.addEventListener('unbook:routechange', tentarRolarPendente);
    window.addEventListener('popstate', tentarRolarPendente);

    return () => {
      limparTimer();
      window.removeEventListener('unbook:scrolltosection', tentarRolarPendente);
      window.removeEventListener('unbook:routechange', tentarRolarPendente);
      window.removeEventListener('popstate', tentarRolarPendente);
    };
  }, []);
}
