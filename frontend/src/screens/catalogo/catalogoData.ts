import type { AutocompleteMateriaItem, CursoResumo } from '../../services/api';

export type CampusFiltroCatalogo = 'TODOS' | 'DARCY' | 'FGA' | 'FCE' | 'FUP';

export interface TemaLivroBce {
  bg: string;
  lombada: string;
  texto: string;
  metaTexto: string;
  bordaBadge: string;
  badgeBg: string;
  badgeTexto: string;
  pillBg: string;
  pillTexto: string;
}

export const PALETA_LIVROS: TemaLivroBce[] = [
  {
    bg: '#1D5BFF',
    lombada: '#123FC2',
    texto: '#FFFFFF',
    metaTexto: 'rgba(255,255,255,0.88)',
    bordaBadge: '#1F1F1F',
    badgeBg: '#1F1F1F',
    badgeTexto: '#FFFFFF',
    pillBg: 'rgba(255,255,255,0.2)',
    pillTexto: '#FFFFFF',
  },
  {
    bg: '#009A5E',
    lombada: '#007346',
    texto: '#FFFFFF',
    metaTexto: 'rgba(255,255,255,0.88)',
    bordaBadge: '#1F1F1F',
    badgeBg: '#1F1F1F',
    badgeTexto: '#FFFFFF',
    pillBg: 'rgba(255,255,255,0.2)',
    pillTexto: '#FFFFFF',
  },
  {
    bg: '#F5C724',
    lombada: '#CFA30D',
    texto: '#1F1F1F',
    metaTexto: 'rgba(31,31,31,0.8)',
    bordaBadge: '#1F1F1F',
    badgeBg: '#1F1F1F',
    badgeTexto: '#FFFFFF',
    pillBg: 'rgba(31,31,31,0.12)',
    pillTexto: '#1F1F1F',
  },
  {
    bg: '#F24444',
    lombada: '#C72929',
    texto: '#FFFFFF',
    metaTexto: 'rgba(255,255,255,0.88)',
    bordaBadge: '#1F1F1F',
    badgeBg: '#1F1F1F',
    badgeTexto: '#FFFFFF',
    pillBg: 'rgba(255,255,255,0.2)',
    pillTexto: '#FFFFFF',
  },
  {
    bg: '#7C3AED',
    lombada: '#5B21B6',
    texto: '#FFFFFF',
    metaTexto: 'rgba(255,255,255,0.88)',
    bordaBadge: '#1F1F1F',
    badgeBg: '#1F1F1F',
    badgeTexto: '#FFFFFF',
    pillBg: 'rgba(255,255,255,0.2)',
    pillTexto: '#FFFFFF',
  },
  {
    bg: '#F27121',
    lombada: '#C9540F',
    texto: '#FFFFFF',
    metaTexto: 'rgba(255,255,255,0.9)',
    bordaBadge: '#1F1F1F',
    badgeBg: '#1F1F1F',
    badgeTexto: '#FFFFFF',
    pillBg: 'rgba(255,255,255,0.2)',
    pillTexto: '#FFFFFF',
  },
  {
    bg: '#232323',
    lombada: '#0E0E0E',
    texto: '#FFFFFF',
    metaTexto: 'rgba(255,255,255,0.8)',
    bordaBadge: '#FFFFFF',
    badgeBg: '#F5C724',
    badgeTexto: '#1F1F1F',
    pillBg: 'rgba(255,255,255,0.16)',
    pillTexto: '#FFFFFF',
  },
];

export function temaLivroPorIndice(idx: number, offset = 0): TemaLivroBce {
  return PALETA_LIVROS[(idx + offset) % PALETA_LIVROS.length];
}

export interface CorredorBce {
  id: string;
  label: string;
  sublabel: string;
  cor: string;
  textoCor: string;
  targetShelfId: string;
  campus?: CampusFiltroCatalogo;
}

export const CORREDORES_BCE: CorredorBce[] = [
  {
    id: 'fcte',
    label: 'Engenharias & FCTE',
    sublabel: 'Gama',
    cor: '#1D5BFF',
    textoCor: '#FFFFFF',
    targetShelfId: 'estante-fcte',
    campus: 'FGA',
  },
  {
    id: 'exatas',
    label: 'Exatas & Comp.',
    sublabel: 'CIC · MAT · IFD',
    cor: '#009A5E',
    textoCor: '#FFFFFF',
    targetShelfId: 'estante-exatas-mat',
    campus: 'DARCY',
  },
  {
    id: 'saude',
    label: 'Saúde & FCE',
    sublabel: 'Ceilândia',
    cor: '#7C3AED',
    textoCor: '#FFFFFF',
    targetShelfId: 'estante-fce',
    campus: 'FCE',
  },
  {
    id: 'planaltina',
    label: 'Planaltina',
    sublabel: 'FUP',
    cor: '#F5C724',
    textoCor: '#1F1F1F',
    targetShelfId: 'estante-fup',
    campus: 'FUP',
  },
  {
    id: 'humanas',
    label: 'Humanas & Direito',
    sublabel: 'Darcy Ribeiro',
    cor: '#F27121',
    textoCor: '#FFFFFF',
    targetShelfId: 'estante-humanas-mat',
    campus: 'DARCY',
  },
  {
    id: 'artes',
    label: 'Artes & Com.',
    sublabel: 'VIS · FAC · DIN',
    cor: '#F24444',
    textoCor: '#FFFFFF',
    targetShelfId: 'estante-artes-cursos',
    campus: 'DARCY',
  },
];

function norm(texto: string): string {
  return (texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function cursoPertenceCampus(curso: CursoResumo, campus: CampusFiltroCatalogo): boolean {
  if (campus === 'TODOS') return true;
  const sigC = (curso.campus_sigla || '').toUpperCase();
  const sigD = (curso.departamento?.codigo || '').toUpperCase();
  if (campus === 'FGA') return ['FGA', 'FCTE'].includes(sigC) || ['FGA', 'FCTE'].includes(sigD);
  if (campus === 'FCE') return ['FCE', 'FCTS'].includes(sigC) || ['FCE', 'FCTS'].includes(sigD);
  if (campus === 'FUP') return ['FUP', 'FAL'].includes(sigC) || ['FUP', 'FAL'].includes(sigD);
  return (
    !['FGA', 'FCTE', 'FCE', 'FCTS', 'FUP', 'FAL'].includes(sigC) &&
    !['FGA', 'FCTE', 'FCE', 'FCTS', 'FUP', 'FAL'].includes(sigD)
  );
}

export function filtrarCursosPorTopicos(cursos: CursoResumo[]) {
  const fcte = cursos.filter((c) => cursoPertenceCampus(c, 'FGA'));
  const fce = cursos.filter((c) => cursoPertenceCampus(c, 'FCE'));
  const fup = cursos.filter((c) => cursoPertenceCampus(c, 'FUP'));
  const darcy = cursos.filter((c) => cursoPertenceCampus(c, 'DARCY'));

  const tokensExatasEng = [
    'engenharia',
    'computacao',
    'matematica',
    'fisica',
    'estatistica',
    'quimica',
    'geofisica',
    'geologia',
    'ciencia da computacao',
  ];
  const deptosExatas = new Set(['CIC', 'MAT', 'IFD', 'EST', 'IQD', 'ENC', 'ENE', 'ENM', 'EPR', 'EFL', 'IGD']);
  const exatasEngDarcy = darcy.filter((c) => {
    const n = norm(c.nome);
    const d = (c.departamento?.codigo || '').toUpperCase();
    return deptosExatas.has(d) || tokensExatasEng.some((t) => n.includes(t));
  });

  const tokensArtesCom = [
    'direito',
    'arquitetura',
    'design',
    'jornalismo',
    'audiovisual',
    'publicidade',
    'comunicacao',
    'artes',
    'musica',
    'psicologia',
    'relacoes internacionais',
    'historia',
    'filosofia',
    'sociologia',
    'ciencias sociais',
    'letras',
  ];
  const idsExatas = new Set(exatasEngDarcy.map((c) => c.id));
  const humanasArtesDarcy = darcy.filter((c) => {
    if (idsExatas.has(c.id)) return false;
    const n = norm(c.nome);
    return tokensArtesCom.some((t) => n.includes(t));
  });

  // Prioriza cursos principais de Darcy para exibir bem variado na prateleira
  const priorizarNomes = (lista: CursoResumo[], preferidos: string[]) => {
    return [...lista].sort((a, b) => {
      const na = norm(a.nome);
      const nb = norm(b.nome);
      const ia = preferidos.findIndex((p) => na.includes(p));
      const ib = preferidos.findIndex((p) => nb.includes(p));
      const pa = ia === -1 ? 99 : ia;
      const pb = ib === -1 ? 99 : ib;
      if (pa !== pb) return pa - pb;
      return b.total_obrigatorias - a.total_obrigatorias;
    });
  };

  return {
    fcte: priorizarNomes(fcte, ['software', 'aeroespacial', 'energia', 'eletronica', 'automotiva']),
    fce: priorizarNomes(fce, ['fisioterapia', 'farmacia', 'enfermagem', 'saude coletiva', 'fonoaudiologia', 'terapia']),
    fup: priorizarNomes(fup, ['gestao ambiental', 'agronegocio', 'ciencias naturais', 'educacao do campo']),
    exatasEngDarcy: priorizarNomes(exatasEngDarcy, [
      'ciencia da computacao',
      'engenharia eletrica',
      'engenharia mecanica',
      'engenharia civil',
      'matematica - bacharelado',
      'fisica - bacharelado',
      'estatistica',
    ]),
    humanasArtesDarcy: priorizarNomes(humanasArtesDarcy, [
      'direito - bacharelado (diurno)',
      'arquitetura',
      'jornalismo',
      'audiovisual',
      'artes visuais',
      'design',
      'psicologia',
      'relacoes internacionais',
      'historia',
    ]),
  };
}

export function filtrarMateriasPorDeptos(
  materias: AutocompleteMateriaItem[],
  deptosAlvo: string[],
  limite = 8,
): AutocompleteMateriaItem[] {
  const alvo = new Set(deptosAlvo.map((d) => d.toUpperCase()));
  return materias
    .filter((m) => {
      const codDep = (m.departamento?.codigo || m.codigo_materia.replace(/[0-9]/g, '')).toUpperCase();
      return alvo.has(codDep);
    })
    .slice(0, limite);
}
