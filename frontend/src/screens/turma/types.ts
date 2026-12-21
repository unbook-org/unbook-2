export type ResultadoCursado = 'reprovei' | 'tranquei' | 'passei';
export type ChamadaStatus = 'nao' | 'desconsidera' | 'sim' | 'nao_sei';

export interface IndicadorMetodologia {
  id: 'provasCondizentes' | 'materialOnline' | 'chamada' | 'monitoria';
  pergunta: string;
  subtitulo: string;
  sim: number;
  nao: number;
  desconsidera?: number;
}

export interface EstatisticasResultado {
  passei: number;
  tranquei: number;
  reprovei: number;
}

export interface DesfechoSemestreItem extends EstatisticasResultado {
  semestre: string;
}

export interface AvaliacaoTurmaComentario {
  id: string;
  autor: string;
  curso: string;
  semestre: string;
  nota: number;
  palavraChave?: string;
  texto: string;
  likes: number;
  dislikes: number;
  timestamp: number;
}

export interface AvaliacaoCompletaPayload {
  resultado: ResultadoCursado;
  emoji: string;
  vibeBadge: string;
  provasCondizentes: boolean | null;
  materialOnline: boolean | null;
  chamada: ChamadaStatus;
  monitoria: boolean | null;
  palavraPercepcao?: string;
  comentario?: string;
  semestre: string;
  nota: number;
}
