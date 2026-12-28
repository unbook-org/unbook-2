export const SEMESTRE_BUSCA_ATUAL = '2027.1';

export type SearchTab = 'todos' | 'disciplinas' | 'turmas' | 'docentes' | 'ia';

export interface FiltrosBuscaAvancados {
  termo: string;
  tab: SearchTab;
  departamentoId: string | null;
  nivel: string | null;
  cargaHoraria: string | null;
  cursoNome: string;
}

export interface OpcaoNivelEnsino {
  slug: string | null;
  label: string;
}

export const OPCOES_NIVEL_ENSINO: OpcaoNivelEnsino[] = [
  { slug: null, label: 'Todos' },
  { slug: 'graduacao', label: 'Graduação' },
  { slug: 'monitoria', label: 'Monitoria' },
  { slug: 'stricto-sensu', label: 'Stricto Sensu' },
  { slug: 'lato-sensu-especializacao', label: 'Especialização' },
  { slug: 'lato-sensu-residencia', label: 'Residência' },
  { slug: 'formacao-complementar', label: 'Complementar' },
];

export interface OpcaoCargaHoraria {
  valor: string | null;
  label: string;
}

export const OPCOES_CARGA_HORARIA: OpcaoCargaHoraria[] = [
  { valor: null, label: 'Todas' },
  { valor: '30', label: '30h' },
  { valor: '45', label: '45h' },
  { valor: '60', label: '60h' },
  { valor: '90', label: '90h' },
  { valor: '120+', label: '120h+' },
];

export function getCategoryColors(tab: SearchTab) {
  switch (tab) {
    case 'todos':
    case 'disciplinas':
      return {
        main: '#009A5E',
        bg: '#EAF7F0',
        badgeBg: '#009A5E',
        badgeText: '#FFFFFF',
      };
    case 'turmas':
      return {
        main: '#7C3AED',
        bg: '#F5F0FF',
        badgeBg: '#7C3AED',
        badgeText: '#FFFFFF',
      };
    case 'docentes':
      return {
        main: '#1349EB',
        bg: '#EEF4FF',
        badgeBg: '#1349EB',
        badgeText: '#FFFFFF',
      };
    case 'ia':
      return {
        main: '#EA580C',
        bg: '#FFF4EB',
        badgeBg: '#EA580C',
        badgeText: '#FFFFFF',
      };
  }
}

export function rotuloAbaBusca(tab: SearchTab): string {
  switch (tab) {
    case 'disciplinas':
      return 'Disciplinas';
    case 'turmas':
      return 'Turmas';
    case 'docentes':
      return 'Docentes';
    case 'ia':
      return 'Pesquisa IA';
    default:
      return 'Todos';
  }
}

export function rotuloNivelFiltro(slug: string | null): string {
  const encontrado = OPCOES_NIVEL_ENSINO.find((item) => item.slug === slug);
  return encontrado?.label ?? slug ?? 'Todos';
}
