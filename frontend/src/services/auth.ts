import { Platform } from 'react-native';
import { API_URL, ApiError } from './api';

const TOKEN_STORAGE_KEY = 'unbook_auth_token_v1';

export interface PerfilUsuario {
  id: string;
  email: string;
  apelido_anonimo: string;
  curso_nome: string;
  curso_codigo?: string | null;
  sticker_avatar: string;
  semestre_ingresso: string;
  exibir_curso_avaliacoes: boolean;
  perfil_privado: boolean;
  unbookins: number;
  ira_calculado: number;
  creditos_integralizados: number;
  materias_salvas_count: number;
  avaliacoes_count: number;
  atualizado_em: string;
}

export interface TransacaoUnbookins {
  id: string;
  quantidade: number;
  operacao: 'credito' | 'debito' | 'bonus_calouro' | string;
  descricao: string;
  criada_em: string;
}

export interface MinhaAvaliacao {
  id: string;
  materia_id: string;
  turma_id: string | null;
  codigo_materia: string;
  materia_nome: string;
  nivel_de_ensino: string | null;
  professor_nome: string | null;
  professor_slug: string | null;
  semestre_cursado: string | null;
  nota_didatica: number;
  status_aprovacao: string;
  emoji_vibe: string;
  palavra_percepcao: string;
  comentario: string | null;
  criado_em: string;
}

export interface AtividadePerfil {
  unbookins: number;
  transacoes: TransacaoUnbookins[];
  avaliacoes: MinhaAvaliacao[];
}

export type StatusMateriaAluno = 'concluida' | 'cursando' | 'planejada' | 'remover';

export interface ContextoAvaliacao {
  id: string;
  codigo_materia: string;
  professor_slug: string | null;
  turma_id: string | null;
  status_aprovacao: string;
  nota_didatica: number;
  emoji_vibe: string;
  semestre_cursado: string | null;
}

export interface MateriaStatusAluno {
  codigo_materia: string;
  status: string;
  mencao_obtida: string | null;
}

export interface ContextoAcademico {
  curso_nome: string;
  curso_codigo?: string | null;
  avaliacoes: ContextoAvaliacao[];
  materias_status: MateriaStatusAluno[];
  naturezas_curso: Record<string, string>;
}

export interface AuthResposta {
  token: string;
  usuario: PerfilUsuario;
}

export interface RegisterPayload {
  nome: string;
  email: string;
  senha: string;
  curso_nome?: string;
  curso_codigo?: string | null;
  semestre_ingresso?: string;
}

export interface LoginPayload {
  email: string;
  senha: string;
}

export interface AtualizarPerfilPayload {
  apelido_anonimo?: string;
  curso_nome?: string;
  curso_codigo?: string | null;
  semestre_ingresso?: string;
  sticker_avatar?: string;
  exibir_curso_avaliacoes?: boolean;
  perfil_privado?: boolean;
}

let tokenMemoria: string | null = null;

export function lerTokenSalvo(): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return tokenMemoria;
    }
  }
  return tokenMemoria;
}

export function salvarToken(token: string, persistir = true): void {
  tokenMemoria = token;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      if (persistir) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        window.sessionStorage?.setItem(TOKEN_STORAGE_KEY, token);
      }
    } catch {
      // ignora restrição de storage
    }
  }
}

export function lerTokenSessao(): string | null {
  const local = lerTokenSalvo();
  if (local) return local;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.sessionStorage) {
    try {
      return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return tokenMemoria;
    }
  }
  return tokenMemoria;
}

export function limparToken(): void {
  tokenMemoria = null;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage?.removeItem(TOKEN_STORAGE_KEY);
      window.sessionStorage?.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignora
    }
  }
}

async function requisitarAuth<T>(
  caminho: string,
  opcoes?: RequestInit,
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opcoes?.headers as Record<string, string> | undefined) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      headers,
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor.', 0);
  }

  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    throw new ApiError(
      corpo?.error ?? corpo?.detail ?? 'Erro inesperado no servidor.',
      resposta.status,
    );
  }
  return corpo as T;
}

export function registrarApi(payload: RegisterPayload): Promise<AuthResposta> {
  return requisitarAuth<AuthResposta>('/perfil/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginApi(payload: LoginPayload): Promise<AuthResposta> {
  return requisitarAuth<AuthResposta>('/perfil/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutApi(): Promise<{ ok: boolean }> {
  return requisitarAuth<{ ok: boolean }>('/perfil/auth/logout', {
    method: 'POST',
  });
}

export function buscarPerfilApi(token: string): Promise<PerfilUsuario> {
  return requisitarAuth<PerfilUsuario>('/perfil/me', { method: 'GET' }, token);
}

export function atualizarPerfilApi(
  token: string,
  payload: AtualizarPerfilPayload,
): Promise<PerfilUsuario> {
  return requisitarAuth<PerfilUsuario>(
    '/perfil/me',
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function buscarAtividadePerfilApi(
  token: string,
  signal?: AbortSignal,
): Promise<AtividadePerfil> {
  return requisitarAuth<AtividadePerfil>(
    '/perfil/me/atividade',
    { method: 'GET', signal },
    token,
  );
}

export function buscarContextoAcademicoApi(
  token: string,
  signal?: AbortSignal,
): Promise<ContextoAcademico> {
  return requisitarAuth<ContextoAcademico>(
    '/perfil/me/contexto-academico',
    { method: 'GET', signal },
    token,
  );
}

export function atualizarStatusMateriaApi(
  token: string,
  payload: {
    codigo_materia: string;
    status: StatusMateriaAluno;
    mencao_obtida?: string | null;
  },
): Promise<{
  codigo_materia: string;
  status: string | null;
  mencao_obtida: string | null;
}> {
  return requisitarAuth<{
    codigo_materia: string;
    status: string | null;
    mencao_obtida: string | null;
  }>(
    '/perfil/me/materias-status',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token,
  );
}
