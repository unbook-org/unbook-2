import type {
  DepartamentoOpcao,
  MateriaDetalhe,
  MateriaResumo,
  Pagina,
} from '../types/materia';
import type { ProfessorListItem, ProfessorProfile } from '../types/professor';
import type { NivelEnsino } from '../utils/nivelEnsino';

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api'
).replace(/\/+$/, '');

export const TAMANHO_MINIMO_BUSCA = 3;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function requisitar<Resposta>(
  caminho: string,
  sinal?: AbortSignal,
  opcoes?: RequestInit,
): Promise<Resposta> {
  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      signal: sinal,
      ...opcoes,
    });
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'AbortError') {
      throw erro;
    }
    throw new ApiError('Não foi possível conectar ao servidor.', 0);
  }

  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    throw new ApiError(corpo?.error ?? 'Erro inesperado no servidor.', resposta.status);
  }
  return corpo as Resposta;
}

export interface FiltrosBusca {
  termo: string;
  departamentoId: string | null;
  pagina: number;
}

export function buscarMaterias(
  { termo, departamentoId, pagina }: FiltrosBusca,
  sinal?: AbortSignal,
) {
  const parametros = new URLSearchParams({ page: String(pagina), page_size: '10' });
  if (termo) {
    parametros.set('termo', termo);
  }
  if (departamentoId) {
    parametros.set('departamento', departamentoId);
  }
  return requisitar<Pagina<MateriaResumo>>(`/catalog/materia/busca?${parametros}`, sinal);
}

export function listarDepartamentos(sinal?: AbortSignal) {
  return requisitar<DepartamentoOpcao[]>('/catalog/departamentos', sinal);
}

export function getMateria(codigo: string, nivel: NivelEnsino, sinal?: AbortSignal) {
  return requisitar<MateriaDetalhe>(
    `/catalog/materia/${encodeURIComponent(codigo)}?nivel=${nivel}`,
    sinal,
  );
}

export function getProfessor(identifier: string, sinal?: AbortSignal) {
  return requisitar<ProfessorProfile>(
    `/catalog/professores/${encodeURIComponent(identifier)}`,
    sinal,
  );
}

export function listarProfessores(
  { busca, departamento, pagina = 1, limite = 20 }: { busca?: string; departamento?: string; pagina?: number; limite?: number },
  sinal?: AbortSignal,
) {
  const parametros = new URLSearchParams({ page: String(pagina), page_size: String(limite) });
  if (busca) {
    parametros.set('busca', busca);
  }
  if (departamento) {
    parametros.set('departamento', departamento);
  }
  return requisitar<Pagina<ProfessorListItem>>(`/catalog/professores?${parametros}`, sinal);
}

export interface AutocompleteMateriaItem extends MateriaResumo {
  creditos?: number | null;
  total_turmas?: number;
  destaque?: string | null;
}

export interface AutocompleteProfessorItem extends ProfessorListItem {
  destaque?: string | null;
}

export interface RespostaAutocomplete<T = AutocompleteMateriaItem | AutocompleteProfessorItem> {
  items: T[];
  disciplinas?: AutocompleteMateriaItem[];
  docentes?: AutocompleteProfessorItem[];
  total_estimado: number;
  total_disciplinas?: number;
  total_docentes?: number;
  tempo_ms: number;
  sugestao_tab: string | null;
  fonte: 'meilisearch' | 'postgres';
}

export function buscarAutocomplete<T = AutocompleteMateriaItem>(
  {
    termo,
    tipo,
    departamentoId,
    limit = 5,
  }: {
    termo: string;
    tipo: 'todos' | 'disciplinas' | 'docentes';
    departamentoId?: string | null;
    limit?: number;
  },
  sinal?: AbortSignal,
) {
  const parametros = new URLSearchParams({
    termo,
    tipo,
    limit: String(limit),
  });
  if (departamentoId) {
    parametros.set('departamento', departamentoId);
  }
  return requisitar<RespostaAutocomplete<T>>(`/catalog/autocomplete?${parametros}`, sinal);
}

