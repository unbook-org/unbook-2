import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { UnBookinsToast, type UnBookinsToastData } from '../components/UnBookinsToast';
import {
  atualizarPerfilApi,
  buscarPerfilApi,
  lerTokenSessao,
  limparToken,
  loginApi,
  logoutApi,
  registrarApi,
  salvarToken,
  type AtualizarPerfilPayload,
  type LoginPayload,
  type PerfilUsuario,
  type RegisterPayload,
} from '../services/auth';

interface AuthContextValue {
  usuario: PerfilUsuario | null;
  token: string | null;
  autenticado: boolean;
  carregandoSessao: boolean;
  entrar: (payload: LoginPayload, lembrarMe?: boolean) => Promise<PerfilUsuario>;
  cadastrar: (payload: RegisterPayload) => Promise<PerfilUsuario>;
  atualizarPerfil: (payload: AtualizarPerfilPayload) => Promise<PerfilUsuario>;
  recarregarPerfil: () => Promise<PerfilUsuario | null>;
  notificarUnbookins: (ganhos: number, mensagem: string, novoSaldo?: number) => void;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<PerfilUsuario | null>(null);
  const [carregandoSessao, setCarregandoSessao] = useState<boolean>(true);
  const [toast, setToast] = useState<UnBookinsToastData | null>(null);
  const toastSeq = useRef(0);

  useEffect(() => {
    let ativo = true;
    const tokenInicial = lerTokenSessao();
    if (!tokenInicial) {
      Promise.resolve().then(() => {
        if (ativo) setCarregandoSessao(false);
      });
      return () => {
        ativo = false;
      };
    }

    buscarPerfilApi(tokenInicial)
      .then((perfil) => {
        if (!ativo) return;
        setToken(tokenInicial);
        setUsuario(perfil);
      })
      .catch(() => {
        if (!ativo) return;
        limparToken();
        setToken(null);
        setUsuario(null);
      })
      .finally(() => {
        if (ativo) setCarregandoSessao(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const notificarUnbookins = useCallback(
    (ganhos: number, mensagem: string, novoSaldo?: number) => {
      if (typeof novoSaldo === 'number') {
        setUsuario((prev) => (prev ? { ...prev, unbookins: novoSaldo } : prev));
      }
      if (ganhos > 0) {
        toastSeq.current += 1;
        setToast({ id: toastSeq.current, ganhos, mensagem });
      }
    },
    [],
  );

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const recarregarPerfil = useCallback(async () => {
    if (!token) return null;
    try {
      const perfil = await buscarPerfilApi(token);
      setUsuario(perfil);
      return perfil;
    } catch {
      return null;
    }
  }, [token]);

  const entrar = useCallback(async (payload: LoginPayload, lembrarMe = true) => {
    const resp = await loginApi(payload);
    salvarToken(resp.token, lembrarMe);
    setToken(resp.token);
    setUsuario(resp.usuario);
    return resp.usuario;
  }, []);

  const cadastrar = useCallback(
    async (payload: RegisterPayload) => {
      const resp = await registrarApi(payload);
      salvarToken(resp.token, true);
      setToken(resp.token);
      setUsuario(resp.usuario);
      notificarUnbookins(
        resp.usuario.unbookins,
        'Bônus de boas-vindas UnBook 2.0!',
        resp.usuario.unbookins,
      );
      return resp.usuario;
    },
    [notificarUnbookins],
  );

  const atualizarPerfil = useCallback(
    async (payload: AtualizarPerfilPayload) => {
      if (!token) {
        throw new Error('Sessão expirada. Faça login novamente.');
      }
      const atualizado = await atualizarPerfilApi(token, payload);
      setUsuario(atualizado);
      return atualizado;
    },
    [token],
  );

  const sair = useCallback(async () => {
    await logoutApi().catch(() => {});
    limparToken();
    setToken(null);
    setUsuario(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        autenticado: Boolean(usuario && token),
        carregandoSessao,
        entrar,
        cadastrar,
        atualizarPerfil,
        recarregarPerfil,
        notificarUnbookins,
        sair,
      }}
    >
      {children}
      <UnBookinsToast toast={toast} onDismiss={dismissToast} />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
