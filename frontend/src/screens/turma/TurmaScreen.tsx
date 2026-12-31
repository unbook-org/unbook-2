import React, { useMemo, useRef, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ConteudoRestritoBlur,
  CubeTransition,
  SkeletonTelaDetalhes,
  ofuscarNumero,
  ofuscarTexto,
} from '../../components';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { Footer } from '../../components/Footer';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { ApiError, getMateria, getProfessor } from '../../services/api';
import {
  criarComentarioTurmaApi,
  criarRespostaApi,
  deletarComentarioApi,
  deletarRespostaApi,
  denunciarComentarioApi,
  denunciarRespostaApi,
  editarComentarioApi,
  editarRespostaApi,
  enviarAvaliacaoTurmaApi,
  getResumoTurmaAvaliacoes,
  reagirAvaliacaoApi,
  reagirRespostaApi,
  type MotivoDenunciaId,
  type ResumoTurmaAvaliacoes,
} from '../../services/reviews';
import type { MateriaDetalhe, ProfessorResumo, Turma } from '../../types/materia';
import type { ProfessorProfile } from '../../types/professor';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { semestreAtual } from '../../utils/horario';
import type { NivelEnsino } from '../../utils/nivelEnsino';
import {
  ComentariosTurmaSection,
  HeroTurmaSection,
  ModalAvaliacaoTurma,
  RaioXSalaDetalhadoSection,
  RaioXTurmaSection,
  TurmasOfertadasSection,
} from './sections';
import type {
  AvaliacaoCompletaPayload,
  AvaliacaoTurmaComentario,
  DesfechoSemestreItem,
  EstatisticasResultado,
  IndicadorMetodologia,
} from './types';

export interface TurmaScreenProps {
  codigoMateria: string;
  nivel: NivelEnsino;
  professorSlug?: string | null;
  turmaInicialId?: string | null;
  abrirAvaliacaoInicial?: boolean;
  semestreInicial?: string | null;
  onVoltarParaMateria: () => void;
  onNavigateHome?: () => void;
  onSelectProfessor?: (slug: string, origemNome?: string) => void;
  onNavigateGrade?: () => void;
  onNavigateLogin?: () => void;
  onNavigateCadastro?: () => void;
}

function buscarMateria(
  codigo: string,
  nivel: NivelEnsino,
  sinal: AbortSignal,
): Promise<MateriaDetalhe | null> {
  return getMateria(codigo, nivel, sinal).catch((erro) => {
    if (erro instanceof ApiError && erro.status === 404) return null;
    throw erro;
  });
}

function buscarProfessor(
  slug: string | null | undefined,
  sinal: AbortSignal,
): Promise<ProfessorProfile | null> {
  if (!slug) return Promise.resolve(null);
  return getProfessor(slug, sinal).catch((erro) => {
    if (erro instanceof ApiError && erro.status === 404) return null;
    throw erro;
  });
}

const INDICADORES_VAZIOS: IndicadorMetodologia[] = [
  {
    id: 'provasCondizentes',
    pergunta: 'A cobrança nas provas foi condizente com a aula?',
    subtitulo: 'Alinhamento entre conteúdo e avaliação',
    sim: 0,
    nao: 0,
  },
  {
    id: 'materialOnline',
    pergunta: 'Disponibiliza material no Aprender3 ou SIGAA?',
    subtitulo: 'Slides, listas e bibliografia digital',
    sim: 0,
    nao: 0,
  },
  {
    id: 'chamada',
    pergunta: 'Realiza chamada obrigatória em sala?',
    subtitulo: 'Controle de presença pelo docente',
    sim: 0,
    desconsidera: 0,
    nao: 0,
  },
  {
    id: 'monitoria',
    pergunta: 'Tem monitoria ativa para a disciplina?',
    subtitulo: 'Apoio para dúvidas e listas',
    sim: 0,
    nao: 0,
  },
];

const RESULTADOS_VAZIOS: EstatisticasResultado = {
  passei: 0,
  tranquei: 0,
  reprovei: 0,
};

const EMOJI_CONTAGENS_VAZIAS: Record<string, number> = {
  '😎': 0,
  '🙂': 0,
  '🤔': 0,
  '🫠': 0,
  '🥱': 0,
  '😠': 0,
};

export function TurmaScreen({
  codigoMateria,
  nivel,
  professorSlug,
  turmaInicialId,
  abrirAvaliacaoInicial = false,
  semestreInicial = null,
  onVoltarParaMateria,
  onNavigateHome,
  onSelectProfessor,
  onNavigateGrade,
  onNavigateLogin,
  onNavigateCadastro,
}: TurmaScreenProps) {
  const { autenticado, token, notificarUnbookins } = useAuth();
  const scrollRef = useRef<ScrollView>(null);
  const [tentativa, setTentativa] = useState(0);
  const [modalAvaliacaoAberto, setModalAvaliacaoAberto] = useState(() =>
    Boolean(abrirAvaliacaoInicial && autenticado),
  );
  const [jaAvaliou, setJaAvaliou] = useState(false);
  const [erroAvaliacao, setErroAvaliacao] = useState<string | null>(null);

  const irParaLogin = () => {
    if (onNavigateLogin) {
      onNavigateLogin();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/login');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const irParaCadastro = () => {
    if (onNavigateCadastro) {
      onNavigateCadastro();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/cadastro');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleAbrirAvaliacao = () => {
    if (!autenticado) {
      irParaLogin();
      return;
    }
    setModalAvaliacaoAberto(true);
  };

  const {
    dados: materia,
    carregando: carregandoMateria,
    erro: erroMateria,
  } = useConsulta(
    (sinal) => buscarMateria(codigoMateria, nivel, sinal),
    [codigoMateria, nivel, tentativa],
  );
  const tentarNovamente = () => setTentativa((t) => t + 1);

  const { dados: perfilProfessor } = useConsulta(
    (sinal) => buscarProfessor(professorSlug, sinal),
    [professorSlug],
  );

  const [indicadores, setIndicadores] = useState<IndicadorMetodologia[]>(INDICADORES_VAZIOS);
  const [resultados, setResultados] = useState<EstatisticasResultado>(RESULTADOS_VAZIOS);
  const [desfechosPorSemestre, setDesfechosPorSemestre] = useState<DesfechoSemestreItem[]>([]);
  const [emojiPrincipal, setEmojiPrincipal] = useState('😎');
  const [emojiContagens, setEmojiContagens] = useState<Record<string, number>>(EMOJI_CONTAGENS_VAZIAS);
  const [palavrasChave, setPalavrasChave] = useState<string[]>([]);
  const [comentarios, setComentarios] = useState<AvaliacaoTurmaComentario[]>([]);
  const [resumoChave, setResumoChave] = useState<string>('');

  const chaveResumoAtual = `${materia?.id ?? ''}|${professorSlug ?? ''}`;
  const resumoSincronizado = Boolean(materia?.id) && resumoChave === chaveResumoAtual;

  const indicadoresAtuais = resumoSincronizado ? indicadores : INDICADORES_VAZIOS;
  const resultadosAtuais = resumoSincronizado ? resultados : RESULTADOS_VAZIOS;
  const desfechosAtuais = resumoSincronizado ? desfechosPorSemestre : [];
  const emojiPrincipalAtual = resumoSincronizado ? emojiPrincipal : '😎';
  const emojiContagensAtuais = resumoSincronizado ? emojiContagens : EMOJI_CONTAGENS_VAZIAS;
  const palavrasChaveAtuais = resumoSincronizado ? palavrasChave : [];
  const comentariosAtuais = resumoSincronizado ? comentarios : [];
  const jaAvaliouAtual = resumoSincronizado && jaAvaliou;

  const aplicarResumoTurma = (resumo: ResumoTurmaAvaliacoes, chave?: string) => {
    if (chave) setResumoChave(chave);
    setJaAvaliou(Boolean(resumo.ja_avaliou));
    setEmojiPrincipal(resumo.emoji_principal || '😎');
    setEmojiContagens(resumo.emoji_contagens);
    setResultados(resumo.resultados);
    setDesfechosPorSemestre(resumo.desfechos_por_semestre);
    setIndicadores(resumo.indicadores);
    setPalavrasChave(resumo.palavras_chave);
    setComentarios(
      resumo.comentarios.map((c) => ({
        id: c.id,
        autor: c.autor,
        curso: c.curso,
        semestre: c.semestre,
        nota: c.nota,
        palavraChave: c.palavra_chave ?? undefined,
        texto: c.texto,
        gifId: c.gif_id ?? null,
        likes: c.likes,
        dislikes: c.dislikes,
        minhaReacao: c.minha_reacao ?? null,
        ehMeu: Boolean(c.eh_meu),
        editado: Boolean(c.editado),
        denunciadoPorMim: Boolean(c.denunciado_por_mim),
        respostas: (c.respostas ?? []).map((r) => ({
          id: r.id,
          avaliacaoId: r.avaliacao_id,
          autor: r.autor,
          curso: r.curso,
          mencionadoAutor: r.mencionado_autor ?? undefined,
          texto: r.texto,
          gifId: r.gif_id ?? null,
          likes: r.likes,
          dislikes: r.dislikes,
          minhaReacao: r.minha_reacao ?? null,
          ehMeu: Boolean(r.eh_meu),
          editado: Boolean(r.editado),
          denunciadoPorMim: Boolean(r.denunciado_por_mim),
          timestamp: r.timestamp,
        })),
        timestamp: c.timestamp,
      })),
    );
  };

  React.useEffect(() => {
    if (!materia?.id) return;
    const controller = new AbortController();
    let ativo = true;
    const chaveRequisicao = `${materia.id}|${professorSlug ?? ''}`;

    getResumoTurmaAvaliacoes(materia.id, professorSlug, token, controller.signal)
      .then((resumo) => {
        if (ativo) {
          setErroAvaliacao(null);
          aplicarResumoTurma(resumo, chaveRequisicao);
        }
      })
      .catch((erro) => {
        if (!ativo) return;
        if (erro instanceof Error && erro.name === 'AbortError') return;
        setErroAvaliacao(
          erro instanceof ApiError
            ? erro.message
            : 'Não foi possível carregar avaliações e comentários desta turma.',
        );
      });

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [materia?.id, professorSlug, token]);

  const { turmasOfertadas, professoresOferta, semestreBadge } = useMemo(() => {
    const todas = materia?.turmas ?? [];
    let filtradas: Turma[] = [];

    if (professorSlug) {
      filtradas = todas.filter((t) => {
        const lista =
          t.professores && t.professores.length > 0
            ? t.professores
            : t.professor
              ? [t.professor]
              : [];
        return lista.some((p) => p.slug === professorSlug);
      });
    }

    if (filtradas.length === 0 && turmaInicialId) {
      const encontrada = todas.find((t) => t.id === turmaInicialId);
      if (encontrada) filtradas = [encontrada];
    }

    if (filtradas.length === 0) {
      filtradas = todas;
    }

    const profMap = new Map<string, ProfessorResumo>();
    for (const t of filtradas) {
      const lista =
        t.professores && t.professores.length > 0
          ? t.professores
          : t.professor
            ? [t.professor]
            : [];
      for (const p of lista) {
        if (!profMap.has(p.slug)) profMap.set(p.slug, p);
      }
    }

    if (profMap.size === 0 && perfilProfessor) {
      profMap.set(perfilProfessor.slug, {
        nome_completo: perfilProfessor.nome_completo,
        slug: perfilProfessor.slug,
        url_foto: perfilProfessor.url_foto,
      });
    }

    const semestres = [...new Set(filtradas.map((t) => t.semestre))].sort().reverse();
    return {
      turmasOfertadas: filtradas,
      professoresOferta: [...profMap.values()],
      semestreBadge: semestres[0] ?? semestreAtual(),
    };
  }, [materia, professorSlug, turmaInicialId, perfilProfessor]);

  const handleEnviarAvaliacaoModal = async (payload: AvaliacaoCompletaPayload) => {
    if (!autenticado || !token || !materia?.id) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      const resp = await enviarAvaliacaoTurmaApi(token, {
        materia_id: materia.id,
        professor_slug: professorSlug ?? professoresOferta[0]?.slug ?? null,
        turma_id: turmasOfertadas[0]?.id ?? null,
        resultado: payload.resultado,
        emoji: payload.emoji,
        provas_condizentes: payload.provasCondizentes,
        material_online: payload.materialOnline,
        chamada: payload.chamada,
        monitoria: payload.monitoria,
        palavra_percepcao: payload.palavraPercepcao,
        comentario: payload.comentario,
        semestre: payload.semestre || semestreBadge,
        nota: payload.nota,
      });
      aplicarResumoTurma(resp.resumo_turma, chaveResumoAtual);
      if (resp.unbookins_ganhos > 0) {
        notificarUnbookins(
          resp.unbookins_ganhos,
          resp.mensagem_recompensa,
          resp.saldo_unbookins,
        );
      }
    } catch (erro) {
      setErroAvaliacao(
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível salvar sua avaliação agora.',
      );
    }
  };

  const handleAdicionarComentario = async (novo: {
    texto: string;
    gifId?: string | null;
  }) => {
    if (!autenticado || !token || !materia?.id) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      const c = await criarComentarioTurmaApi(token, {
        materia_id: materia.id,
        professor_slug: professorSlug ?? professoresOferta[0]?.slug ?? null,
        turma_id: turmasOfertadas[0]?.id ?? null,
        texto: novo.texto,
        gif_id: novo.gifId ?? '',
        semestre: semestreBadge,
      });
      setComentarios((prev) => [
        {
          id: c.id,
          autor: c.autor,
          curso: c.curso,
          semestre: c.semestre,
          nota: c.nota,
          palavraChave: c.palavra_chave ?? undefined,
          texto: c.texto,
          gifId: c.gif_id ?? null,
          likes: c.likes,
          dislikes: c.dislikes,
          minhaReacao: c.minha_reacao ?? null,
          ehMeu: Boolean(c.eh_meu),
          editado: Boolean(c.editado),
          denunciadoPorMim: Boolean(c.denunciado_por_mim),
          respostas: [],
          timestamp: c.timestamp,
        },
        ...prev,
      ]);
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível publicar seu comentário.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleReagirComentario = async (id: string, tipo: 'like' | 'dislike') => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    try {
      const resp = await reagirAvaliacaoApi(token, id, tipo);
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                likes: resp.likes,
                dislikes: resp.dislikes,
                minhaReacao: resp.minha_reacao,
              }
            : c,
        ),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível registrar sua reação.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleEditarComentario = async (
    id: string,
    payload: { texto: string; gifId?: string | null },
  ) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      const updated = await editarComentarioApi(token, id, {
        texto: payload.texto,
        gif_id: payload.gifId ?? '',
      });
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                texto: updated.texto,
                gifId: updated.gif_id ?? null,
                editado: Boolean(updated.editado),
              }
            : c,
        ),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível editar o comentário.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleDeletarComentario = async (id: string) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      await deletarComentarioApi(token, id);
      setComentarios((prev) => prev.filter((c) => c.id !== id));
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível excluir o comentário.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleDenunciarComentario = async (
    id: string,
    motivo: MotivoDenunciaId,
    detalhe: string,
  ) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      await denunciarComentarioApi(token, id, motivo, detalhe);
      setComentarios((prev) =>
        prev.map((c) => (c.id === id ? { ...c, denunciadoPorMim: true } : c)),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError ? erro.message : 'Não foi possível enviar a denúncia.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleCriarResposta = async (
    avaliacaoId: string,
    payload: { texto: string; gifId?: string | null; mencionadoAutor?: string | null },
  ) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      const r = await criarRespostaApi(token, avaliacaoId, {
        texto: payload.texto,
        gif_id: payload.gifId ?? '',
        mencionado_autor: payload.mencionadoAutor ?? '',
      });
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === avaliacaoId
            ? {
                ...c,
                respostas: [
                  ...(c.respostas ?? []),
                  {
                    id: r.id,
                    avaliacaoId: r.avaliacao_id,
                    autor: r.autor,
                    curso: r.curso,
                    mencionadoAutor: r.mencionado_autor ?? undefined,
                    texto: r.texto,
                    gifId: r.gif_id ?? null,
                    likes: r.likes,
                    dislikes: r.dislikes,
                    minhaReacao: r.minha_reacao ?? null,
                    ehMeu: Boolean(r.eh_meu),
                    editado: Boolean(r.editado),
                    denunciadoPorMim: Boolean(r.denunciado_por_mim),
                    timestamp: r.timestamp,
                  },
                ],
              }
            : c,
        ),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível enviar a resposta.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleEditarResposta = async (
    avaliacaoId: string,
    respostaId: string,
    payload: { texto: string; gifId?: string | null },
  ) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      const r = await editarRespostaApi(token, respostaId, {
        texto: payload.texto,
        gif_id: payload.gifId ?? '',
      });
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === avaliacaoId
            ? {
                ...c,
                respostas: (c.respostas ?? []).map((item) =>
                  item.id === respostaId
                    ? {
                        ...item,
                        texto: r.texto,
                        gifId: r.gif_id ?? null,
                        editado: Boolean(r.editado),
                      }
                    : item,
                ),
              }
            : c,
        ),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível editar a resposta.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleDeletarResposta = async (avaliacaoId: string, respostaId: string) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      await deletarRespostaApi(token, respostaId);
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === avaliacaoId
            ? {
                ...c,
                respostas: (c.respostas ?? []).filter((item) => item.id !== respostaId),
              }
            : c,
        ),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível excluir a resposta.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleReagirResposta = async (
    avaliacaoId: string,
    respostaId: string,
    tipo: 'like' | 'dislike',
  ) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    try {
      const resp = await reagirRespostaApi(token, respostaId, tipo);
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === avaliacaoId
            ? {
                ...c,
                respostas: (c.respostas ?? []).map((item) =>
                  item.id === respostaId
                    ? {
                        ...item,
                        likes: resp.likes,
                        dislikes: resp.dislikes,
                        minhaReacao: resp.minha_reacao,
                      }
                    : item,
                ),
              }
            : c,
        ),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível registrar sua reação.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const handleDenunciarResposta = async (
    avaliacaoId: string,
    respostaId: string,
    motivo: MotivoDenunciaId,
    detalhe: string,
  ) => {
    if (!autenticado || !token) {
      irParaLogin();
      return;
    }
    setErroAvaliacao(null);
    try {
      await denunciarRespostaApi(token, respostaId, motivo, detalhe);
      setComentarios((prev) =>
        prev.map((c) =>
          c.id === avaliacaoId
            ? {
                ...c,
                respostas: (c.respostas ?? []).map((item) =>
                  item.id === respostaId ? { ...item, denunciadoPorMim: true } : item,
                ),
              }
            : c,
        ),
      );
    } catch (erro) {
      const msg =
        erro instanceof ApiError ? erro.message : 'Não foi possível enviar a denúncia.';
      setErroAvaliacao(msg);
      throw new Error(msg);
    }
  };

  const nomeProfPrincipal = professoresOferta[0]
    ? formatarNomeProfessor(professoresOferta[0].nome_completo)
    : undefined;

  const analiseTexto = useMemo(() => {
    const total = resultadosAtuais.passei + resultadosAtuais.tranquei + resultadosAtuais.reprovei;
    if (total === 0) {
      return 'Ainda não há avaliações registradas para esta oferta. Seja o primeiro a avaliar e ganhe +10 U$ UnBookins!';
    }
    const pctPassei = Math.round((resultadosAtuais.passei / total) * 100);
    const pct = (id: IndicadorMetodologia['id']) => {
      const ind = indicadoresAtuais.find((i) => i.id === id);
      if (!ind) return null;
      const denom = ind.sim + ind.nao + (ind.desconsidera ?? 0);
      if (denom <= 0) return null;
      return Math.round((ind.sim / denom) * 100);
    };
    const pctProvas = pct('provasCondizentes');
    const pctMaterial = pct('materialOnline');
    const quem = nomeProfPrincipal ? `com ${nomeProfPrincipal}` : 'nesta oferta';
    const partes: string[] = [];
    if (pctProvas !== null) {
      partes.push(
        pctProvas >= 70
          ? 'provas alinhadas ao conteúdo dado em sala'
          : 'provas com nível de cobrança exigente',
      );
    }
    if (pctMaterial !== null) {
      partes.push(
        pctMaterial >= 70
          ? 'disponibilização frequente de material online'
          : 'pouco material complementar postado no Aprender3/SIGAA',
      );
    }
    const complemento =
      partes.length > 0 ? ` Os relatos apontam ${partes.join(' e ')}.` : '';
    return `Entre ${total} ${total === 1 ? 'avaliação registrada' : 'avaliações registradas'} ${quem}, ${pctPassei}% dos estudantes relataram aprovação.${complemento}`;
  }, [resultadosAtuais, indicadoresAtuais, nomeProfPrincipal]);

  // Dados fictícios/embaralhados usados no DOM quando deslogado (anti-DevTools)
  const resultadosExibidos: EstatisticasResultado = autenticado
    ? resultadosAtuais
    : {
        passei: ofuscarNumero(resultadosAtuais.passei, 1),
        tranquei: ofuscarNumero(resultadosAtuais.tranquei, 2),
        reprovei: ofuscarNumero(resultadosAtuais.reprovei, 3),
      };
  const emojiContagensExibidas: Record<string, number> = autenticado
    ? emojiContagensAtuais
    : {
        '😎': 7,
        '🙂': 5,
        '🤔': 4,
        '🫠': 3,
        '🥱': 2,
        '😠': 1,
      };
  const desfechosExibidos: DesfechoSemestreItem[] = autenticado
    ? desfechosAtuais
    : desfechosAtuais.map((d, i) => ({
        semestre: d.semestre,
        passei: ofuscarNumero(d.passei, i + 10),
        tranquei: ofuscarNumero(d.tranquei, i + 20),
        reprovei: ofuscarNumero(d.reprovei, i + 30),
      }));
  const analiseExibida = autenticado ? analiseTexto : ofuscarTexto(analiseTexto, 53);
  const indicadoresExibidos: IndicadorMetodologia[] = autenticado
    ? indicadoresAtuais
    : indicadoresAtuais.map((ind, i) => ({
        ...ind,
        sim: ofuscarNumero(ind.sim * 10, i + 1) / 10,
        nao: ofuscarNumero(ind.nao * 10, i + 5) / 10,
        desconsidera:
          ind.desconsidera !== undefined
            ? ofuscarNumero(ind.desconsidera * 10, i + 9) / 10
            : undefined,
      }));
  const comentariosExibidos: AvaliacaoTurmaComentario[] = autenticado
    ? comentariosAtuais
    : comentariosAtuais.map((c, i) => ({
        ...c,
        autor: ofuscarTexto(c.autor, i + 3),
        curso: ofuscarTexto(c.curso, i + 7),
        palavraChave: c.palavraChave ? ofuscarTexto(c.palavraChave, i + 11) : undefined,
        texto: ofuscarTexto(c.texto, i + 17),
        gifId: undefined,
        likes: ofuscarNumero(c.likes, i + 21),
        dislikes: ofuscarNumero(c.dislikes, i + 25),
        respostas: (c.respostas ?? []).map((r, j) => ({
          ...r,
          autor: ofuscarTexto(r.autor, i + j + 29),
          curso: ofuscarTexto(r.curso, i + j + 33),
          mencionadoAutor: r.mencionadoAutor
            ? ofuscarTexto(r.mencionadoAutor, i + j + 37)
            : undefined,
          texto: ofuscarTexto(r.texto, i + j + 41),
          gifId: undefined,
          likes: ofuscarNumero(r.likes, i + j + 45),
          dislikes: ofuscarNumero(r.dislikes, i + j + 49),
        })),
      }));

  return (
    <SafeAreaView style={styles.tela}>
      <CartoonAnimationStyles />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <NewsBanner />
        <Navbar
          onPressLogo={onNavigateHome ?? onVoltarParaMateria}
          onPressExplore={onNavigateHome ?? onVoltarParaMateria}
          onPressSchedule={onNavigateGrade}
        />

        {carregandoMateria ? (
          <SkeletonTelaDetalhes />
        ) : erroMateria ? (
          <View style={styles.centralizado}>
            <Text style={styles.tituloErro}>Não foi possível carregar a turma</Text>
            <Text style={styles.textoCarregando}>{erroMateria}</Text>
            <CartoonButton variant="primary" size="md" onPress={tentarNovamente}>
              Tentar novamente
            </CartoonButton>
          </View>
        ) : !materia ? (
          <View style={styles.centralizado}>
            <Text style={styles.tituloErro}>Disciplina não encontrada</Text>
            <CartoonButton variant="secondary" size="md" onPress={onVoltarParaMateria}>
              Voltar
            </CartoonButton>
          </View>
        ) : (
          <View style={styles.conteudo}>
            <HeroTurmaSection
              materia={materia}
              professores={professoresOferta}
              perfilProfessor={perfilProfessor}
              semestreBadge={semestreBadge}
              turmasCount={turmasOfertadas.length}
              palavrasChave={palavrasChaveAtuais}
              jaAvaliou={autenticado && jaAvaliouAtual}
              onVoltar={onVoltarParaMateria}
              onAcessarProfessor={
                onSelectProfessor
                  ? (slug) => onSelectProfessor(slug, formatarNomeProfessor(materia.nome))
                  : undefined
              }
              onAbrirAvaliacao={handleAbrirAvaliacao}
            />

            <View nativeID="secao-turma-vibe">
              {erroAvaliacao ? (
                <View style={styles.bannerErroAvaliacao}>
                  <Text style={styles.bannerErroTxt}>{erroAvaliacao}</Text>
                </View>
              ) : null}
              <ConteudoRestritoBlur
                bloqueado={!autenticado}
                titulo="Avaliações bloqueadas para visitantes"
                descricao="Entre com seu e-mail institucional da UnB para ver a vibe da turma, taxas de aprovação e enviar sua avaliação."
                onEntrar={irParaLogin}
                onCadastrar={irParaCadastro}
              >
                <RaioXTurmaSection
                  emojiPrincipal={autenticado ? emojiPrincipalAtual : '🤔'}
                  totalAvaliacoes={
                    resultadosExibidos.passei +
                    resultadosExibidos.tranquei +
                    resultadosExibidos.reprovei
                  }
                  emojiContagens={emojiContagensExibidas}
                  resultados={resultadosExibidos}
                  desfechosPorSemestre={desfechosExibidos}
                  analiseTexto={analiseExibida}
                  onAbrirAvaliacao={handleAbrirAvaliacao}
                />
              </ConteudoRestritoBlur>
            </View>

            <CubeTransition
              color={theme.colors.white}
              targetBgColor={theme.colors.secondary}
              direction="down"
              flipX={false}
            />

            <View nativeID="secao-turma-turmas-ofertadas">
              <TurmasOfertadasSection
                materia={materia}
                turmas={turmasOfertadas}
                todasTurmasMateria={materia.turmas}
                departamentoNome={materia.departamento?.nome}
                turmaDestaqueId={turmaInicialId}
                onIrParaGrade={onNavigateGrade}
              />
            </View>

            <CubeTransition
              color={theme.colors.secondary}
              targetBgColor={theme.colors.white}
              direction="down"
              flipX={true}
            />

            <View nativeID="secao-turma-raio-x-sala">
              <ConteudoRestritoBlur
                bloqueado={!autenticado}
                titulo="Raio-X exclusivo para estudantes"
                descricao="Faça login com seu e-mail da UnB para consultar critérios de prova, chamada, monitoria e material online."
                onEntrar={irParaLogin}
                onCadastrar={irParaCadastro}
              >
                <RaioXSalaDetalhadoSection
                  indicadores={indicadoresExibidos}
                  cargaHoraria={materia.carga_horaria}
                />
              </ConteudoRestritoBlur>
            </View>

            <CubeTransition
              color={theme.colors.white}
              targetBgColor="#1349EB"
              direction="down"
              flipX={false}
            />

            <View nativeID="secao-turma-comentarios" style={styles.secaoAzul}>
              <ConteudoRestritoBlur
                bloqueado={!autenticado}
                titulo="Comentários protegidos"
                descricao="Entre com sua conta estudantil para ler os relatos anônimos e comentar sua experiência nesta turma."
                onEntrar={irParaLogin}
                onCadastrar={irParaCadastro}
              >
                <ComentariosTurmaSection
                  comentarios={comentariosExibidos}
                  onAdicionarComentario={
                    autenticado ? handleAdicionarComentario : () => irParaLogin()
                  }
                  onReagirComentario={
                    autenticado ? handleReagirComentario : () => irParaLogin()
                  }
                  onEditarComentario={
                    autenticado ? handleEditarComentario : () => irParaLogin()
                  }
                  onDeletarComentario={
                    autenticado ? handleDeletarComentario : () => irParaLogin()
                  }
                  onDenunciarComentario={
                    autenticado ? handleDenunciarComentario : () => irParaLogin()
                  }
                  onCriarResposta={
                    autenticado ? handleCriarResposta : () => irParaLogin()
                  }
                  onEditarResposta={
                    autenticado ? handleEditarResposta : () => irParaLogin()
                  }
                  onDeletarResposta={
                    autenticado ? handleDeletarResposta : () => irParaLogin()
                  }
                  onReagirResposta={
                    autenticado ? handleReagirResposta : () => irParaLogin()
                  }
                  onDenunciarResposta={
                    autenticado ? handleDenunciarResposta : () => irParaLogin()
                  }
                />
              </ConteudoRestritoBlur>
            </View>
          </View>
        )}

        <Footer />
      </ScrollView>

      <ModalAvaliacaoTurma
        key={semestreInicial ?? 'padrao'}
        visible={modalAvaliacaoAberto}
        codigoMateria={materia?.codigo_materia ?? codigoMateria}
        nomeProfessor={nomeProfPrincipal}
        semestreInicial={semestreInicial}
        onClose={() => setModalAvaliacaoAberto(false)}
        onSubmit={handleEnviarAvaliacaoModal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    flexGrow: 1,
  },
  centralizado: {
    flex: 1,
    minHeight: 380,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 14,
  },
  textoCarregando: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
  },
  tituloErro: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  conteudo: {
    flex: 1,
  },
  secaoVerde: {
    width: '100%',
    backgroundColor: theme.colors.secondary,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
  },
  secaoAzul: {
    width: '100%',
    backgroundColor: '#1349EB',
  },
  bannerErroAvaliacao: {
    marginHorizontal: 24,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 10,
  },
  bannerErroTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
    textAlign: 'center',
  },
});
