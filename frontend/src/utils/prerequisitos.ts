import type { ArvoreRequisito, Requisito } from '../types/materia';

export interface ResultadoPrerequisitos {
  todosAtendidos: boolean;
  faltantes: Requisito[];
  totalRequisitos: number;
}

interface ResultadoNo {
  atendido: boolean;
  faltantes: string[];
}

function normalizarCodigo(codigo: string): string {
  return codigo.trim().toUpperCase();
}

function avaliarNo(no: ArvoreRequisito, concluidos: Set<string>): ResultadoNo {
  if ('codigo' in no) {
    const cod = normalizarCodigo(no.codigo);
    if (!cod) return { atendido: true, faltantes: [] };
    return concluidos.has(cod)
      ? { atendido: true, faltantes: [] }
      : { atendido: false, faltantes: [cod] };
  }

  const filhos = Array.isArray(no.condicao) ? no.condicao : [];
  if (filhos.length === 0) {
    return { atendido: true, faltantes: [] };
  }

  const resultados = filhos.map((filho) => avaliarNo(filho, concluidos));
  if (no['relação'] === 'OR') {
    if (resultados.some((res) => res.atendido)) {
      return { atendido: true, faltantes: [] };
    }
    return {
      atendido: false,
      faltantes: resultados.flatMap((res) => res.faltantes),
    };
  }

  const faltantes = resultados
    .filter((res) => !res.atendido)
    .flatMap((res) => res.faltantes);
  return {
    atendido: faltantes.length === 0,
    faltantes,
  };
}

export function avaliarPrerequisitosMateria(
  preRequisitos: Requisito[] | undefined,
  arvore: ArvoreRequisito | ArvoreRequisito[] | null | undefined,
  codigosConcluidos: Set<string>,
): ResultadoPrerequisitos {
  const lista = preRequisitos ?? [];
  const mapaNomes = new Map<string, string | null>();
  for (const req of lista) {
    const cod = normalizarCodigo(req.codigo);
    if (cod && !mapaNomes.has(cod)) {
      mapaNomes.set(cod, req.nome ?? null);
    }
  }

  const concluidosNorm = new Set<string>();
  codigosConcluidos.forEach((cod) => concluidosNorm.add(normalizarCodigo(cod)));

  const nosRaiz = Array.isArray(arvore) ? arvore : arvore ? [arvore] : [];
  if (nosRaiz.length > 0) {
    const faltantesCodigos: string[] = [];
    let atendido = true;
    for (const no of nosRaiz) {
      const res = avaliarNo(no, concluidosNorm);
      if (!res.atendido) {
        atendido = false;
        faltantesCodigos.push(...res.faltantes);
      }
    }

    const vistos = new Set<string>();
    const faltantes: Requisito[] = [];
    for (const cod of faltantesCodigos) {
      if (vistos.has(cod)) continue;
      vistos.add(cod);
      faltantes.push({ codigo: cod, nome: mapaNomes.get(cod) ?? null });
    }

    const totalRequisitos = Math.max(lista.length, faltantes.length);
    return {
      todosAtendidos: atendido,
      faltantes,
      totalRequisitos,
    };
  }

  if (lista.length === 0) {
    return { todosAtendidos: true, faltantes: [], totalRequisitos: 0 };
  }

  const vistos = new Set<string>();
  const faltantes: Requisito[] = [];
  for (const req of lista) {
    const cod = normalizarCodigo(req.codigo);
    if (!cod || vistos.has(cod) || concluidosNorm.has(cod)) continue;
    vistos.add(cod);
    faltantes.push({ codigo: cod, nome: req.nome ?? null });
  }

  return {
    todosAtendidos: faltantes.length === 0,
    faltantes,
    totalRequisitos: lista.length,
  };
}
