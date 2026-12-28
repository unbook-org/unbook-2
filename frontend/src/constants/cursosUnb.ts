export type SiglaCampusUnb = 'FCE' | 'DARCY' | 'FGA' | 'FUP';

export interface CursoUnbOpcao {
  id: string;
  nome: string;
  campus: string;
  siglaCampus: SiglaCampusUnb;
}

export interface GrupoCursosUnb {
  siglaCampus: SiglaCampusUnb;
  campus: string;
  cursos: string[];
}

export const CURSOS_UNB_POR_CAMPUS: GrupoCursosUnb[] = [
  {
    siglaCampus: 'FCE',
    campus: 'Campus UnB Ceilândia (FCE)',
    cursos: [
      'Enfermagem',
      'Farmácia',
      'Fisioterapia',
      'Fonoaudiologia',
      'Saúde Coletiva',
      'Terapia Ocupacional',
    ],
  },
  {
    siglaCampus: 'DARCY',
    campus: 'Campus Darcy Ribeiro',
    cursos: [
      'Administração',
      'Agronomia',
      'Arquitetura e Urbanismo',
      'Arquivologia',
      'Artes Cênicas',
      'Artes Visuais',
      'Biblioteconomia',
      'Biotecnologia',
      'Ciência Política',
      'Ciências Ambientais',
      'Ciências Biológicas',
      'Ciências Contábeis',
      'Ciências Econômicas',
      'Ciências Farmacêuticas',
      'Ciências Sociais',
      'Comunicação Organizacional',
      'Comunicação Social – Publicidade e Propaganda',
      'Comunicação Social – Audiovisual',
      'Design',
      'Direito',
      'Educação Física',
      'Enfermagem e Obstetrícia',
      'Engenharia Ambiental',
      'Engenharia Civil',
      'Engenharia de Computação',
      'Engenharia de Redes de Comunicação',
      'Engenharia de Produção',
      'Engenharia Elétrica',
      'Engenharia Florestal',
      'Engenharia Mecânica',
      'Engenharia Mecatrônica',
      'Engenharia Química',
      'Estatística',
      'Filosofia',
      'Física',
      'Geofísica',
      'Geografia',
      'Geologia',
      'Gestão de Políticas Públicas',
      'Gestão de Agronegócios',
      'História',
      'Jornalismo',
      'Letras',
      'Matemática',
      'Medicina',
      'Medicina Veterinária',
      'Museologia',
      'Música',
      'Nutrição',
      'Odontologia',
      'Pedagogia',
      'Psicologia',
      'Química',
      'Química Tecnológica',
      'Relações Internacionais',
      'Saúde Coletiva',
      'Serviço Social',
      'Teoria, Crítica e História da Arte',
      'Turismo',
    ],
  },
  {
    siglaCampus: 'FGA',
    campus: 'Campus UnB Gama (FGA)',
    cursos: [
      'Engenharia Aeroespacial',
      'Engenharia Automotiva',
      'Engenharia de Energia',
      'Engenharia de Software',
      'Engenharia Eletrônica',
    ],
  },
  {
    siglaCampus: 'FUP',
    campus: 'Campus UnB Planaltina (FUP)',
    cursos: [
      'Ciências Naturais',
      'Educação do Campo',
      'Gestão Ambiental',
      'Gestão do Agronegócio',
    ],
  },
];

function gerarSlugCurso(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const CURSOS_UNB: CursoUnbOpcao[] = CURSOS_UNB_POR_CAMPUS.flatMap((grupo) =>
  grupo.cursos.map((nome) => ({
    id: `${grupo.siglaCampus.toLowerCase()}-${gerarSlugCurso(nome)}`,
    nome,
    campus: grupo.campus,
    siglaCampus: grupo.siglaCampus,
  })),
);
