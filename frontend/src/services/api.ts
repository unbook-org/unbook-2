import type {
  Departamento,
  DepartamentoOpcao,
  MateriaDetalhe,
  MateriaResumo,
  Pagina,
  ProfessorResumo,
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
  id?: string;
  creditos?: number | null;
  carga_horaria?: number | null;
  total_turmas?: number;
  ementa?: string | null;
  destaque?: string | null;
}

export interface AutocompleteTurmaItem {
  id: string;
  codigo_turma: string;
  semestre: string;
  horario_bruto: string;
  local_sala: string | null;
  vagas_ofertadas: number;
  vagas_ocupadas: number;
  materia: {
    id: string;
    codigo_materia: string;
    nome: string;
    creditos?: number | null;
    carga_horaria?: number | null;
    nivel_de_ensino?: string | null;
    departamento: Departamento | null;
  };
  professor: ProfessorResumo | null;
  professores?: ProfessorResumo[];
}

export interface AutocompleteProfessorItem extends ProfessorListItem {
  destaque?: string | null;
}

export type IntencaoBusca = 'docente' | 'disciplina' | 'turma' | 'geral';

export interface RespostaAutocomplete<T = AutocompleteMateriaItem | AutocompleteProfessorItem | AutocompleteTurmaItem> {
  items: T[];
  disciplinas?: AutocompleteMateriaItem[];
  turmas?: AutocompleteTurmaItem[];
  docentes?: AutocompleteProfessorItem[];
  total_estimado: number;
  total_disciplinas?: number;
  total_turmas?: number;
  total_docentes?: number;
  intencao?: IntencaoBusca;
  tempo_ms: number;
  sugestao_tab: string | null;
  fonte: 'meilisearch' | 'postgres';
}

export function buscarAutocomplete<T = AutocompleteMateriaItem>(
  {
    termo,
    tipo,
    departamentoId,
    nivel,
    cargaHoraria,
    limit = 5,
  }: {
    termo: string;
    tipo: 'todos' | 'disciplinas' | 'turmas' | 'docentes';
    departamentoId?: string | null;
    nivel?: string | null;
    cargaHoraria?: string | null;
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
  if (nivel) {
    parametros.set('nivel', nivel);
  }
  if (cargaHoraria) {
    parametros.set('carga_horaria', cargaHoraria);
  }
  return requisitar<RespostaAutocomplete<T>>(`/catalog/autocomplete?${parametros}`, sinal);
}

export interface DepartamentoRelacionadoResumo {
  id: string;
  codigo: string;
  nome: string;
  quantidade: number;
}

export interface ResumoBuscaGeral {
  total_geral: number;
  total_disciplinas: number;
  total_turmas: number;
  total_docentes: number;
  intencao?: IntencaoBusca;
  departamentos_relacionados: DepartamentoRelacionadoResumo[];
  niveis_encontrados: string[];
  cargas_horarias: number[];
  semestres_encontrados: string[];
  destaque_materia: AutocompleteMateriaItem | null;
  destaque_professor?: AutocompleteProfessorItem | null;
}

export interface RespostaBuscaGeral {
  termo: string;
  tipo: string;
  intencao?: IntencaoBusca;
  disciplinas: AutocompleteMateriaItem[];
  turmas: AutocompleteTurmaItem[];
  docentes: AutocompleteProfessorItem[];
  resumo: ResumoBuscaGeral;
  meta: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
}

export function buscarGeral(
  {
    termo,
    tipo = 'todos',
    departamentoId,
    nivel,
    cargaHoraria,
    page = 1,
    pageSize = 12,
  }: {
    termo: string;
    tipo?: 'todos' | 'disciplinas' | 'turmas' | 'docentes' | 'ia';
    departamentoId?: string | null;
    nivel?: string | null;
    cargaHoraria?: string | null;
    page?: number;
    pageSize?: number;
  },
  sinal?: AbortSignal,
) {
  const parametros = new URLSearchParams({
    termo,
    tipo: tipo === 'ia' ? 'todos' : tipo,
    page: String(page),
    page_size: String(pageSize),
  });
  if (departamentoId) {
    parametros.set('departamento', departamentoId);
  }
  if (nivel) {
    parametros.set('nivel', nivel);
  }
  if (cargaHoraria) {
    parametros.set('carga_horaria', cargaHoraria);
  }
  return requisitar<RespostaBuscaGeral>(`/catalog/busca-geral?${parametros}`, sinal);
}

