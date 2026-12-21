import { API_URL, ApiError } from './api';
import type {
  DesfechoSemestreItem,
  EstatisticasResultado,
  IndicadorMetodologia,
} from '../screens/turma/types';

export interface AvaliacaoComentarioApi {
  id: string;
  autor: string;
  curso: string;
  semestre: string;
  nota: number;
  palavra_chave?: string | null;
  texto: string;
  likes: number;
  dislikes: number;
  minha_reacao?: 'like' | 'dislike' | null;
  timestamp: number;
}

export interface ResumoTurmaAvaliacoes {
  total_avaliacoes: number;
  emoji_principal: string;
  emoji_contagens: Record<string, number>;
  resultados: EstatisticasResultado;
  desfechos_por_semestre: DesfechoSemestreItem[];
  indicadores: IndicadorMetodologia[];
  palavras_chave: string[];
  comentarios: AvaliacaoComentarioApi[];
  ja_avaliou: boolean;
}

export interface CriarAvaliacaoPayloadApi {
  materia_id: string;
  professor_slug?: string | null;
  turma_id?: string | null;
  resultado: 'reprovei' | 'tranquei' | 'passei';
  emoji: string;
  provas_condizentes?: boolean | null;
  material_online?: boolean | null;
  chamada?: 'nao' | 'desconsidera' | 'sim' | 'nao_sei';
  monitoria?: boolean | null;
  palavra_percepcao?: string;
  comentario?: string;
  semestre?: string;
  nota: number;
  dificuldade?: number;
}

export interface CriarAvaliacaoResposta {
  id: string;
  atualizada: boolean;
  unbookins_ganhos: number;
  saldo_unbookins: number;
  mensagem_recompensa: string;
  resumo_turma: ResumoTurmaAvaliacoes;
}

export interface ReacaoResposta {
  likes: number;
  dislikes: number;
  minha_reacao: 'like' | 'dislike' | null;
}

async function requisitarReview<T>(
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
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'AbortError') {
      throw erro;
    }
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

export function getResumoTurmaAvaliacoes(
  materiaId: string,
  professorSlug?: string | null,
  token?: string | null,
  signal?: AbortSignal,
): Promise<ResumoTurmaAvaliacoes> {
  const params = new URLSearchParams({ materia_id: materiaId });
  if (professorSlug) {
    params.set('professor_slug', professorSlug);
  }
  return requisitarReview<ResumoTurmaAvaliacoes>(
    `/reviews/turma?${params.toString()}`,
    { method: 'GET', signal },
    token,
  );
}

export function enviarAvaliacaoTurmaApi(
  token: string,
  payload: CriarAvaliacaoPayloadApi,
): Promise<CriarAvaliacaoResposta> {
  return requisitarReview<CriarAvaliacaoResposta>(
    '/reviews/avaliacoes',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function reagirAvaliacaoApi(
  token: string,
  avaliacaoId: string,
  tipo: 'like' | 'dislike',
): Promise<ReacaoResposta> {
  return requisitarReview<ReacaoResposta>(
    `/reviews/avaliacoes/${avaliacaoId}/reagir`,
    {
      method: 'POST',
      body: JSON.stringify({ tipo }),
    },
    token,
  );
}
