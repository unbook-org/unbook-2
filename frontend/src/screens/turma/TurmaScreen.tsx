import React, { useMemo, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CubeTransition, SkeletonTelaDetalhes } from '../../components';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { Footer } from '../../components/Footer';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { theme } from '../../constants/theme';
import { useConsulta } from '../../hooks/useConsulta';
import { ApiError, getMateria, getProfessor } from '../../services/api';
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
  onVoltarParaMateria: () => void;
  onSelectProfessor?: (slug: string, origemNome?: string) => void;
  onNavigateGrade?: () => void;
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

const INDICADORES_INICIAIS: IndicadorMetodologia[] = [
  {
    id: 'provasCondizentes',
    pergunta: 'A cobrança nas provas foi condizente com a aula?',
    subtitulo: 'Alinhamento entre conteúdo e avaliação',
    sim: 7.8,
    nao: 2.2,
  },
  {
    id: 'materialOnline',
    pergunta: 'Disponibiliza material no Aprender3 ou SIGAA?',
    subtitulo: 'Slides, listas e bibliografia digital',
    sim: 8.6,
    nao: 1.4,
  },
  {
    id: 'chamada',
    pergunta: 'Realiza chamada obrigatória em sala?',
    subtitulo: 'Controle de presença pelo docente',
    sim: 6.2,
    desconsidera: 2.0,
    nao: 1.8,
  },
  {
    id: 'monitoria',
    pergunta: 'Tem monitoria ativa para a disciplina?',
    subtitulo: 'Apoio para dúvidas e listas',
    sim: 6.5,
    nao: 3.5,
  },
];

const COMENTARIOS_INICIAIS: AvaliacaoTurmaComentario[] = [
  {
    id: 'c-1',
    autor: 'Anônimo #2392',
    curso: 'Engenharia de Software',
    semestre: '2025.1',
    nota: 4.5,
    palavraChave: 'didática',
    texto:
      'Aulas muito bem estruturadas e cobrança justa nas listas. Recomendo fazer as provas antigas antes da P1!',
    likes: 24,
    dislikes: 2,
    timestamp: 1749000000000,
  },
  {
    id: 'c-2',
    autor: 'Estudante #8104',
    curso: 'Ciência da Computação',
    semestre: '2024.2',
    nota: 4.0,
    palavraChave: 'organizado',
    texto:
      'Explica a teoria com calma e tira dúvidas no final da aula. Disponibiliza todo o material no Aprender3.',
    likes: 18,
    dislikes: 1,
    timestamp: 1730000000000,
  },
];

export function TurmaScreen({
  codigoMateria,
  nivel,
  professorSlug,
  turmaInicialId,
  onVoltarParaMateria,
  onSelectProfessor,
  onNavigateGrade,
}: TurmaScreenProps) {
  const scrollRef = useRef<ScrollView>(null);
  const [tentativa, setTentativa] = useState(0);
  const [modalAvaliacaoAberto, setModalAvaliacaoAberto] = useState(false);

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

  const [indicadores, setIndicadores] = useState<IndicadorMetodologia[]>(INDICADORES_INICIAIS);
  const [resultados, setResultados] = useState<EstatisticasResultado>({
    passei: 18,
    tranquei: 3,
    reprovei: 2,
  });
  const [desfechosPorSemestre, setDesfechosPorSemestre] = useState<DesfechoSemestreItem[]>([
    { semestre: '2025.1', passei: 4, tranquei: 1, reprovei: 1 },
    { semestre: '2025.2', passei: 5, tranquei: 1, reprovei: 0 },
    { semestre: '2026.1', passei: 4, tranquei: 1, reprovei: 1 },
    { semestre: '2026.2', passei: 5, tranquei: 0, reprovei: 0 },
  ]);
  const [emojiPrincipal, setEmojiPrincipal] = useState('😎');
  const [emojiContagens, setEmojiContagens] = useState<Record<string, number>>({
    '😎': 11,
    '🙂': 6,
    '🤔': 3,
    '🫠': 2,
    '🥱': 1,
    '😠': 0,
  });
  const [palavrasChave, setPalavrasChave] = useState<string[]>([
    'didática',
    'provasJustas',
    'aprender3',
    'recomendo',
  ]);
  const [comentarios, setComentarios] = useState<AvaliacaoTurmaComentario[]>(COMENTARIOS_INICIAIS);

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

  const handleEnviarAvaliacaoModal = (payload: AvaliacaoCompletaPayload) => {
    setEmojiPrincipal(payload.emoji);
    setEmojiContagens((prev) => ({
      ...prev,
      [payload.emoji]: (prev[payload.emoji] ?? 0) + 1,
    }));
    setResultados((prev) => ({
      ...prev,
      [payload.resultado]: prev[payload.resultado] + 1,
    }));
    const semAlvo = payload.semestre || semestreBadge;
    setDesfechosPorSemestre((prev) => {
      const existe = prev.some((item) => item.semestre === semAlvo);
      if (existe) {
        return prev.map((item) =>
          item.semestre === semAlvo
            ? { ...item, [payload.resultado]: item[payload.resultado] + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          semestre: semAlvo,
          passei: payload.resultado === 'passei' ? 1 : 0,
          tranquei: payload.resultado === 'tranquei' ? 1 : 0,
          reprovei: payload.resultado === 'reprovei' ? 1 : 0,
        },
      ].sort((a, b) => a.semestre.localeCompare(b.semestre));
    });

    setIndicadores((prev) =>
      prev.map((ind) => {
        if (ind.id === 'provasCondizentes') {
          if (payload.provasCondizentes === null) return ind;
          return {
            ...ind,
            sim: payload.provasCondizentes ? Number((ind.sim + 0.5).toFixed(1)) : ind.sim,
            nao: !payload.provasCondizentes ? Number((ind.nao + 0.5).toFixed(1)) : ind.nao,
          };
        }
        if (ind.id === 'materialOnline') {
          if (payload.materialOnline === null) return ind;
          return {
            ...ind,
            sim: payload.materialOnline ? Number((ind.sim + 0.5).toFixed(1)) : ind.sim,
            nao: !payload.materialOnline ? Number((ind.nao + 0.5).toFixed(1)) : ind.nao,
          };
        }
        if (ind.id === 'chamada') {
          if (payload.chamada === 'nao_sei') return ind;
          return {
            ...ind,
            sim: payload.chamada === 'sim' ? Number((ind.sim + 0.5).toFixed(1)) : ind.sim,
            nao: payload.chamada === 'nao' ? Number((ind.nao + 0.5).toFixed(1)) : ind.nao,
            desconsidera:
              payload.chamada === 'desconsidera'
                ? Number(((ind.desconsidera ?? 0) + 0.5).toFixed(1))
                : ind.desconsidera,
          };
        }
        if (payload.monitoria === null) return ind;
        return {
          ...ind,
          sim: payload.monitoria ? Number((ind.sim + 0.5).toFixed(1)) : ind.sim,
          nao: !payload.monitoria ? Number((ind.nao + 0.5).toFixed(1)) : ind.nao,
        };
      }),
    );

    if (payload.palavraPercepcao) {
      const limpa = payload.palavraPercepcao.replace(/^#/, '').trim();
      if (limpa) {
        setPalavrasChave((prev) => [limpa, ...prev.filter((p) => p !== limpa)].slice(0, 8));
      }
    }

    if (payload.comentario) {
      setComentarios((prev) => [
        {
          id: `c-${Date.now()}`,
          autor: `Anônimo #${Math.floor(1000 + Math.random() * 8999)}`,
          curso: 'Estudante UnB',
          semestre: payload.semestre || semestreBadge,
          nota: payload.nota,
          palavraChave: payload.palavraPercepcao?.replace(/^#/, '').trim() || undefined,
          texto: payload.comentario!,
          likes: 0,
          dislikes: 0,
          timestamp: Date.now(),
        },
        ...prev,
      ]);
    }
  };

  const handleAdicionarComentario = (novo: { texto: string; nota: number; semestre: string }) => {
    setComentarios((prev) => [
      {
        id: `c-${Date.now()}`,
        autor: `Anônimo #${Math.floor(1000 + Math.random() * 8999)}`,
        curso: 'Estudante UnB',
        semestre: novo.semestre,
        nota: novo.nota,
        texto: novo.texto,
        likes: 0,
        dislikes: 0,
        timestamp: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleReagirComentario = (id: string, tipo: 'like' | 'dislike') => {
    setComentarios((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              likes: tipo === 'like' ? c.likes + 1 : c.likes,
              dislikes: tipo === 'dislike' ? c.dislikes + 1 : c.dislikes,
            }
          : c,
      ),
    );
  };

  const nomeProfPrincipal = professoresOferta[0]
    ? formatarNomeProfessor(professoresOferta[0].nome_completo)
    : undefined;

  const analiseTexto = useMemo(() => {
    const total = Math.max(1, resultados.passei + resultados.tranquei + resultados.reprovei);
    const pctPassei = Math.round((resultados.passei / total) * 100);
    const pct = (id: IndicadorMetodologia['id']) => {
      const ind = indicadores.find((i) => i.id === id);
      if (!ind) return 0;
      return Math.round((ind.sim / Math.max(0.1, ind.sim + ind.nao + (ind.desconsidera ?? 0))) * 100);
    };
    const pctProvas = pct('provasCondizentes');
    const pctMaterial = pct('materialOnline');
    const quem = nomeProfPrincipal ? `com ${nomeProfPrincipal}` : 'nesta oferta';
    const sinteseProvas =
      pctProvas >= 70
        ? 'provas alinhadas ao conteúdo dado em sala'
        : 'provas com nível de cobrança exigente';
    const sinteseMaterial =
      pctMaterial >= 70
        ? 'disponibilização frequente de material online'
        : 'pouco material complementar postado no Aprender3/SIGAA';

    return `Entre ${total} ${total === 1 ? 'avaliação registrada' : 'avaliações registradas'} ${quem}, ${pctPassei}% dos estudantes relataram aprovação. Os relatos apontam ${sinteseProvas} e ${sinteseMaterial}.`;
  }, [resultados, indicadores, nomeProfPrincipal]);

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
          onPressLogo={onVoltarParaMateria}
          onPressExplore={onVoltarParaMateria}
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
              palavrasChave={palavrasChave}
              onVoltar={onVoltarParaMateria}
              onAcessarProfessor={
                onSelectProfessor
                  ? (slug) => onSelectProfessor(slug, formatarNomeProfessor(materia.nome))
                  : undefined
              }
              onAbrirAvaliacao={() => setModalAvaliacaoAberto(true)}
            />

            <View nativeID="secao-turma-vibe">
              <RaioXTurmaSection
                emojiPrincipal={emojiPrincipal}
                totalAvaliacoes={resultados.passei + resultados.tranquei + resultados.reprovei}
                emojiContagens={emojiContagens}
                resultados={resultados}
                desfechosPorSemestre={desfechosPorSemestre}
                analiseTexto={analiseTexto}
                onAbrirAvaliacao={() => setModalAvaliacaoAberto(true)}
              />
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
              <RaioXSalaDetalhadoSection
                indicadores={indicadores}
                cargaHoraria={materia.carga_horaria}
              />
            </View>

            <CubeTransition
              color={theme.colors.white}
              targetBgColor="#1349EB"
              direction="down"
              flipX={false}
            />

            <View nativeID="secao-turma-comentarios" style={styles.secaoAzul}>
              <ComentariosTurmaSection
                comentarios={comentarios}
                onAdicionarComentario={handleAdicionarComentario}
                onReagirComentario={handleReagirComentario}
              />
            </View>
          </View>
        )}

        <Footer />
      </ScrollView>

      <ModalAvaliacaoTurma
        visible={modalAvaliacaoAberto}
        codigoMateria={materia?.codigo_materia ?? codigoMateria}
        nomeProfessor={nomeProfPrincipal}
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
});
