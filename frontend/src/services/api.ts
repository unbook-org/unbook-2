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

// ---------------------------------------------------------------------------
// Cursos de Graduação e Fluxograma Curricular
// ---------------------------------------------------------------------------

export interface CursoResumo {
  id: string;
  codigo: string;
  nome: string;
  grau: string;
  turno: string;
  modalidade: string;
  periodo_entrada_vigor: string;
  departamento: { codigo: string; nome: string } | null;
  campus_sigla: string | null;
  total_creditos_obrigatorios: number;
  total_creditos_optativos: number;
  ch_total_minima: number;
  ch_obrigatoria: number;
  ch_optativa_minima: number;
  ch_complementar_minima: number;
  prazo_minimo: number;
  prazo_medio: number;
  prazo_maximo: number;
  total_obrigatorias: number;
  total_optativas: number;
}

export interface FluxogramaMateria {
  id: string;
  codigo_materia: string;
  nome: string;
  slug: string;
  creditos: number;
  carga_horaria: number;
  nivel_de_ensino: string | null;
  departamento_codigo: string | null;
  semestre_ideal: number;
  natureza: 'obrigatoria' | 'optativa' | string;
  pre_requisitos: { codigo: string; nome: string | null }[];
  co_requisitos: { codigo: string; nome: string | null }[];
  equivalencias: { codigo: string; nome: string | null }[];
  pre_requisito_arvore: any;
  co_requisito_arvore: any;
  desbloqueia: string[];
}

export interface FluxogramaSemestre {
  semestre: number;
  total_creditos: number;
  total_ch: number;
  materias: FluxogramaMateria[];
}

export interface FluxogramaCurso {
  curso: CursoResumo;
  semestres: FluxogramaSemestre[];
  optativas: FluxogramaMateria[];
}

export function listarCursosApi(
  {
    q,
    campus,
    grau,
    turno,
  }: {
    q?: string | null;
    campus?: string | null;
    grau?: string | null;
    turno?: string | null;
  } = {},
  sinal?: AbortSignal,
): Promise<CursoResumo[]> {
  const parametros = new URLSearchParams();
  if (q && q.trim()) parametros.set('q', q.trim());
  if (campus && campus !== 'TODOS') parametros.set('campus', campus);
  if (grau && grau.trim()) parametros.set('grau', grau.trim());
  if (turno && turno.trim()) parametros.set('turno', turno.trim());
  const qs = parametros.toString();
  return requisitar<CursoResumo[]>(`/catalog/cursos${qs ? `?${qs}` : ''}`, sinal);
}

export function buscarFluxogramaCursoApi(
  {
    id,
    codigo,
    nome,
  }: {
    id?: string | null;
    codigo?: string | null;
    nome?: string | null;
  },
  sinal?: AbortSignal,
): Promise<FluxogramaCurso> {
  if (id && id.trim()) {
    return requisitar<FluxogramaCurso>(
      `/catalog/cursos/${encodeURIComponent(id.trim())}/fluxograma`,
      sinal,
    );
  }
  const parametros = new URLSearchParams();
  if (codigo && codigo.trim()) parametros.set('codigo', codigo.trim());
  if (nome && nome.trim()) parametros.set('nome', nome.trim());
  return requisitar<FluxogramaCurso>(`/catalog/cursos/fluxograma?${parametros}`, sinal);
}

