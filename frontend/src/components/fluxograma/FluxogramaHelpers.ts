import type { FluxogramaCurso, FluxogramaMateria } from '../../services/api';
import type { ContextoAcademico, ContextoAvaliacao } from '../../services/auth';
import { avaliarPrerequisitosMateria } from '../../utils/prerequisitos';

export type StatusMateriaFluxo =
  | 'aprovada'
  | 'feita'
  | 'reprovada'
  | 'trancada'
  | 'liberada'
  | 'bloqueada';

export type EstadoDestaqueFluxo =
  | 'normal'
  | 'ativo'
  | 'prerequisito'
  | 'desbloqueia'
  | 'esmaecido';

export interface DadosContextoFluxo {
  avaliacoesPorCodigo: Map<string, ContextoAvaliacao>;
  concluidasManualmente: Set<string>;
  codigosConcluidos: Set<string>;
}

export interface RelacoesHoverFluxo {
  ativo: string;
  prerequisitosDiretos: Set<string>;
  prerequisitosTransitivos: Set<string>;
  desbloqueiaDiretos: Set<string>;
  desbloqueiaTransitivos: Set<string>;
}

export interface ResumoProgressoFluxo {
  obrigFeitas: number;
  obrigTotal: number;
  optFeitas: number;
  optTotal: number;
  creditosObrigFeitos: number;
  creditosObrigMeta: number;
  creditosOptFeitos: number;
  creditosOptMeta: number;
  percentualObrig: number;
}

export function normalizarCodigo(codigo: string): string {
  return (codigo || '').trim().toUpperCase();
}

export function construirDadosContextoFluxo(
  contexto: ContextoAcademico | null,
): DadosContextoFluxo {
  const avaliacoesPorCodigo = new Map<string, ContextoAvaliacao>();
  const concluidasManualmente = new Set<string>();
  const codigosConcluidos = new Set<string>();

  if (contexto) {
    for (const av of contexto.avaliacoes) {
      const cod = normalizarCodigo(av.codigo_materia);
      if (!cod) continue;
      const atual = avaliacoesPorCodigo.get(cod);
      if (!atual || (atual.status_aprovacao !== 'passei' && av.status_aprovacao === 'passei')) {
        avaliacoesPorCodigo.set(cod, av);
      }
      if (av.status_aprovacao === 'passei') {
        codigosConcluidos.add(cod);
      }
    }

    for (const st of contexto.materias_status) {
      const cod = normalizarCodigo(st.codigo_materia);
      if (!cod) continue;
      if (st.status === 'concluida') {
        concluidasManualmente.add(cod);
        codigosConcluidos.add(cod);
      }
    }
  }

  return {
    avaliacoesPorCodigo,
    concluidasManualmente,
    codigosConcluidos,
  };
}

export function calcularStatusMateriaFluxo(
  materia: FluxogramaMateria,
  dadosContexto: DadosContextoFluxo,
  autenticado: boolean,
): StatusMateriaFluxo {
  const cod = normalizarCodigo(materia.codigo_materia);
  const avaliacao = dadosContexto.avaliacoesPorCodigo.get(cod);
  if (avaliacao?.status_aprovacao === 'passei') return 'aprovada';
  if (dadosContexto.concluidasManualmente.has(cod)) return 'feita';
  if (avaliacao?.status_aprovacao === 'reprovei') return 'reprovada';
  if (avaliacao?.status_aprovacao === 'tranquei') return 'trancada';

  if (materia.pre_requisitos.length === 0) return 'liberada';
  if (!autenticado) return 'bloqueada';

  const analise = avaliarPrerequisitosMateria(
    materia.pre_requisitos,
    materia.pre_requisito_arvore,
    dadosContexto.codigosConcluidos,
  );
  return analise.todosAtendidos ? 'liberada' : 'bloqueada';
}

export function construirMapaMateriasFluxo(
  fluxo: FluxogramaCurso | null,
): Map<string, FluxogramaMateria> {
  const mapa = new Map<string, FluxogramaMateria>();
  if (!fluxo) return mapa;
  for (const sem of fluxo.semestres) {
    for (const mat of sem.materias) {
      mapa.set(normalizarCodigo(mat.codigo_materia), mat);
    }
  }
  for (const mat of fluxo.optativas) {
    const cod = normalizarCodigo(mat.codigo_materia);
    if (!mapa.has(cod)) {
      mapa.set(cod, mat);
    }
  }
  return mapa;
}

export function calcularRelacoesHover(
  codigoAlvo: string | null,
  mapaMaterias: Map<string, FluxogramaMateria>,
): RelacoesHoverFluxo | null {
  if (!codigoAlvo) return null;
  const ativo = normalizarCodigo(codigoAlvo);
  const matAtiva = mapaMaterias.get(ativo);
  if (!matAtiva) return null;

  const prerequisitosDiretos = new Set<string>(
    matAtiva.pre_requisitos.map((r) => normalizarCodigo(r.codigo)).filter(Boolean),
  );
  const prerequisitosTransitivos = new Set<string>();
  const filaPre = [...prerequisitosDiretos];
  while (filaPre.length > 0) {
    const atual = filaPre.shift()!;
    if (prerequisitosTransitivos.has(atual) || atual === ativo) continue;
    prerequisitosTransitivos.add(atual);
    const m = mapaMaterias.get(atual);
    if (!m) continue;
    for (const p of m.pre_requisitos) {
      const pCod = normalizarCodigo(p.codigo);
      if (pCod && !prerequisitosTransitivos.has(pCod) && pCod !== ativo) {
        filaPre.push(pCod);
      }
    }
  }

  const desbloqueiaDiretos = new Set<string>(
    matAtiva.desbloqueia.map((c) => normalizarCodigo(c)).filter(Boolean),
  );
  const desbloqueiaTransitivos = new Set<string>();
  const filaDes = [...desbloqueiaDiretos];
  while (filaDes.length > 0) {
    const atual = filaDes.shift()!;
    if (desbloqueiaTransitivos.has(atual) || atual === ativo) continue;
    desbloqueiaTransitivos.add(atual);
    const m = mapaMaterias.get(atual);
    if (!m) continue;
    for (const d of m.desbloqueia) {
      const dCod = normalizarCodigo(d);
      if (dCod && !desbloqueiaTransitivos.has(dCod) && dCod !== ativo) {
        filaDes.push(dCod);
      }
    }
  }

  return {
    ativo,
    prerequisitosDiretos,
    prerequisitosTransitivos,
    desbloqueiaDiretos,
    desbloqueiaTransitivos,
  };
}

export function obterEstadoDestaqueCard(
  codigoMateria: string,
  relacoes: RelacoesHoverFluxo | null,
): EstadoDestaqueFluxo {
  if (!relacoes) return 'normal';
  const cod = normalizarCodigo(codigoMateria);
  if (cod === relacoes.ativo) return 'ativo';
  if (relacoes.prerequisitosTransitivos.has(cod)) return 'prerequisito';
  if (relacoes.desbloqueiaTransitivos.has(cod)) return 'desbloqueia';
  return 'esmaecido';
}

export function calcularProgressoFluxo(
  fluxo: FluxogramaCurso,
  dadosContexto: DadosContextoFluxo,
): ResumoProgressoFluxo {
  let obrigFeitas = 0;
  let obrigTotal = 0;
  let creditosObrigFeitos = 0;
  let creditosObrigSoma = 0;

  for (const sem of fluxo.semestres) {
    for (const mat of sem.materias) {
      obrigTotal += 1;
      creditosObrigSoma += mat.creditos || 0;
      if (dadosContexto.codigosConcluidos.has(normalizarCodigo(mat.codigo_materia))) {
        obrigFeitas += 1;
        creditosObrigFeitos += mat.creditos || 0;
      }
    }
  }

  let optFeitas = 0;
  let creditosOptFeitos = 0;
  for (const mat of fluxo.optativas) {
    if (dadosContexto.codigosConcluidos.has(normalizarCodigo(mat.codigo_materia))) {
      optFeitas += 1;
      creditosOptFeitos += mat.creditos || 0;
    }
  }

  const creditosObrigMeta =
    fluxo.curso.total_creditos_obrigatorios > 0
      ? fluxo.curso.total_creditos_obrigatorios
      : creditosObrigSoma;
  const creditosOptMeta = fluxo.curso.total_creditos_optativos || 0;
  const percentualObrig =
    obrigTotal > 0 ? Math.round((obrigFeitas / obrigTotal) * 100) : 0;

  return {
    obrigFeitas,
    obrigTotal,
    optFeitas,
    optTotal: fluxo.optativas.length,
    creditosObrigFeitos,
    creditosObrigMeta,
    creditosOptFeitos,
    creditosOptMeta,
    percentualObrig,
  };
}
