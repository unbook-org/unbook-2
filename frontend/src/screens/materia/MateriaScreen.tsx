import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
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
import { ApiError, getMateria } from '../../services/api';
import type { MateriaDetalhe, Turma } from '../../types/materia';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { nivelDaApi, type NivelEnsino } from '../../utils/nivelEnsino';
import { sombra } from './estilos';
import {
  CabecalhoMateria,
  DocentesSection,
  FeedbacksSection,
  PerguntasSection,
  RequisitosSection,
  SECOES_SUMARIO,
  SumarioFlutuante,
  TurmasSection,
  type SecaoMateria,
} from './sections';

interface MateriaScreenProps {
  codigo: string;
  nivel: NivelEnsino;
  onVoltar: () => void;
  onSelectMateria: (codigo: string, nivel: NivelEnsino) => void;
  onSelectProfessor?: (identifier: string, origemNome?: string) => void;
  onSelectTurma?: (turma: Turma) => void;
  onNavigateLogin?: () => void;
  onNavigateCadastro?: () => void;
}

// 404 vira `null` para a tela distinguir "não encontrada" de falhas de rede/servidor.
function buscarMateria(
  codigo: string,
  nivel: NivelEnsino,
  sinal: AbortSignal,
): Promise<MateriaDetalhe | null> {
  return getMateria(codigo, nivel, sinal).catch((erro) => {
    if (erro instanceof ApiError && erro.status === 404) {
      return null;
    }
    throw erro;
  });
}

export function MateriaScreen({
  codigo,
  nivel,
  onVoltar,
  onSelectMateria,
  onSelectProfessor,
  onSelectTurma,
  onNavigateLogin,
  onNavigateCadastro,
}: MateriaScreenProps) {
  const { autenticado } = useAuth();
  const scrollRef = useRef<ScrollView>(null);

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
  const [secaoAtiva, setSecaoAtiva] = useState<SecaoMateria>('ementa');
  const [mostrarSumario, setMostrarSumario] = useState(false);
  const [navbarBottom, setNavbarBottom] = useState(64);
  const [filtroProfessor, setFiltroProfessor] = useState<{
    nome: string;
    chave: number;
  } | null>(null);
  const [entradaAnim] = useState(() => new Animated.Value(0));

  const {
    dados: materia,
    carregando,
    erro,
  } = useConsulta(
    (sinal) => buscarMateria(codigo, nivel, sinal),
    [codigo, nivel],
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [codigo]);

  const atualizarScrollSpy = React.useCallback(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const navEl = document.getElementById('materia-navbar-wrapper');
    const navBottom = navEl ? Math.max(0, Math.round(navEl.getBoundingClientRect().bottom)) : 64;
    setNavbarBottom(navBottom);

    const ementaEl = document.getElementById('secao-ementa');
    const passouCabecalho = ementaEl
      ? ementaEl.getBoundingClientRect().bottom < navBottom + 24
      : (typeof window !== 'undefined' ? window.scrollY > 360 : false);
    setMostrarSumario(passouCabecalho);

    const linhaReferencia = navBottom + 110;
    let ativa: SecaoMateria = 'ementa';
    for (const item of SECOES_SUMARIO) {
      const el = document.getElementById(`secao-${item.id}`);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= linhaReferencia) {
        ativa = item.id;
      }
    }
    setSecaoAtiva(ativa);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onScroll = () => atualizarScrollSpy();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [atualizarScrollSpy]);

  useEffect(() => {
    if (carregando || !materia) {
      entradaAnim.setValue(0);
      return;
    }
    Animated.timing(entradaAnim, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [carregando, materia, entradaAnim]);

  const corpoTranslateY = entradaAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });
  const requisitosTranslateY = entradaAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [26, 26, 0],
  });
  const feedbacksTranslateY = entradaAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [30, 30, 0],
  });
  const docentesTranslateY = entradaAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [32, 32, 0],
  });

  // Os requisitos guardam só o código: abrem no mesmo nível da matéria exibida.
  const nivelAtual = nivelDaApi(materia?.nivel_de_ensino) ?? nivel;
  const naoEncontrada = !carregando && !erro && materia === null;

  const handleRolarParaSecao = (secao: SecaoMateria) => {
    setSecaoAtiva(secao);
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const elemento = document.getElementById(`secao-${secao}`);
    if (!elemento) return;

    const scrollEl = scrollRef.current as unknown as {
      getScrollableNode?: () => HTMLElement | null;
      scrollTo?: (opts: { y: number; animated?: boolean }) => void;
    } | null;
    const node = scrollEl?.getScrollableNode?.();

    const navEl = document.getElementById('materia-navbar-wrapper');
    const navBottom = navEl ? Math.max(0, navEl.getBoundingClientRect().bottom) : 64;
    const offset = navBottom + 56;

    if (node && node.scrollHeight > node.clientHeight + 4) {
      const targetY =
        node.scrollTop +
        (elemento.getBoundingClientRect().top - node.getBoundingClientRect().top) -
        offset;
      scrollEl?.scrollTo?.({ y: Math.max(0, targetY), animated: true });
    } else if (typeof window !== 'undefined') {
      const targetY = elemento.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
    }
  };

  const handleSelecionarTurmasDocente = (nomeProfessor: string) => {
    setFiltroProfessor({ nome: nomeProfessor, chave: Date.now() });
    handleRolarParaSecao('turmas');
  };

  const handleAcessarTurma = (turma: Turma) => {
    onSelectTurma?.(turma);
  };

  const handleAcessarProfessor = (slugProfessor: string) => {
    if (onSelectProfessor) {
      onSelectProfessor(
        slugProfessor,
        materia ? formatarNomeProfessor(materia.nome) : undefined,
      );
    }
  };

  const temDocentes = (materia?.turmas ?? []).some((t) =>
    Boolean(t.professor?.slug || (t.professores && t.professores.some((p) => Boolean(p?.slug)))),
  );

  return (
    <SafeAreaView style={styles.tela}>
      <CartoonAnimationStyles />
      {!carregando && materia ? (
        <SumarioFlutuante
          codigo={materia.codigo_materia}
          nomeMateria={formatarNomeProfessor(materia.nome)}
          secaoAtiva={secaoAtiva}
          visivel={mostrarSumario}
          mostrarTurmas={temDocentes}
          topOffset={navbarBottom}
          onSelecionarSecao={handleRolarParaSecao}
        />
      ) : null}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.conteudo}
        onScroll={atualizarScrollSpy}
        scrollEventThrottle={32}
      >
        <NewsBanner />
        <View nativeID="materia-navbar-wrapper" style={styles.navbarWrapper}>
          <Navbar
            onPressLogo={onVoltar}
            onPressExplore={onVoltar}
            onPressAbout={onVoltar}
          />
        </View>

        {carregando && <SkeletonTelaDetalhes />}

        {!carregando && erro && (
          <Aviso
            titulo="Não foi possível carregar a matéria"
            descricao={erro}
            onVoltar={onVoltar}
          />
        )}

        {naoEncontrada && (
          <Aviso
            titulo="Matéria não encontrada"
            descricao={`Não encontramos nenhuma matéria com o código ${codigo.toUpperCase()}. Confira o código ou volte para a busca.`}
            onVoltar={onVoltar}
          />
        )}

        {!carregando && materia && (
          <Animated.View
            style={[
              styles.bodyWrapper,
              { opacity: entradaAnim, transform: [{ translateY: corpoTranslateY }] },
            ]}
          >
            {/* 1. Capa + Cabeçalho + "Nesta página" + Ementa */}
            <CabecalhoMateria
              materia={materia}
              secaoAtiva={secaoAtiva}
              mostrarTurmas={temDocentes}
              onVoltar={onVoltar}
              onRolarParaSecao={handleRolarParaSecao}
            />

            {/* 2. Requisitos (fundo branco) */}
            <Animated.View
              nativeID="secao-requisitos"
              style={[styles.secaoCheia, { transform: [{ translateY: requisitosTranslateY }] }]}
            >
              <RequisitosSection
                materia={materia}
                onSelectMateria={(codigoRequisito) =>
                  onSelectMateria(codigoRequisito, nivelAtual)
                }
              />
            </Animated.View>

            {/* 3. Feedbacks da matéria (caixa tracejada — restrito com blur + texto embaralhado) */}
            <Animated.View
              nativeID="secao-feedbacks"
              style={[styles.secaoCheia, { transform: [{ translateY: feedbacksTranslateY }] }]}
            >
              <ConteudoRestritoBlur
                bloqueado={!autenticado}
                titulo="Feedbacks exclusivos para estudantes"
                descricao="Entre com seu e-mail da UnB para desbloquear opiniões, dicas de preparação e panoramas desta matéria."
                onEntrar={irParaLogin}
                onCadastrar={irParaCadastro}
              >
                <FeedbacksSection
                  materia={
                    autenticado
                      ? materia
                      : {
                          ...materia,
                          resumo_ia: {
                            resumo_claro: ofuscarTexto(
                              materia.resumo_ia?.resumo_claro ??
                                'Conteudo exclusivo protegido para estudantes verificados da Universidade de Brasilia.',
                              11,
                            ),
                            topicos_chave: [],
                            o_que_esperar: [
                              ofuscarTexto(
                                'Dica protegida sobre o ritmo da disciplina e cobranca em provas.',
                                19,
                              ),
                              ofuscarTexto(
                                'Orientacao dos estudantes sobre listas, projetos e preparacao.',
                                29,
                              ),
                              ofuscarTexto(
                                'Resumo das avaliacoes anonimas registradas nas ultimas turmas.',
                                37,
                              ),
                            ],
                            dicas_preparo: ofuscarTexto(
                              'Revise os conteudos base e acompanhe o cronograma recomendado pelos alunos que ja cursaram.',
                              43,
                            ),
                          },
                        }
                  }
                />
              </ConteudoRestritoBlur>
            </Animated.View>

            {/* 4. Docentes (faixa amarela com avatares circulares) */}
            <Animated.View
              nativeID="secao-docentes"
              style={[styles.secaoCheia, { transform: [{ translateY: docentesTranslateY }] }]}
            >
              <DocentesSection
                key={materia.id}
                turmas={materia.turmas ?? []}
                onAcessarProfessor={
                  onSelectProfessor ? handleAcessarProfessor : undefined
                }
                onAcessarTurma={handleAcessarTurma}
                onSelecionarTurmasDocente={handleSelecionarTurmasDocente}
              />
            </Animated.View>

            {/* 5. Perguntas frequentes (fundo branco) */}
            <View nativeID="secao-perguntas" style={styles.secaoCheia}>
              <PerguntasSection materia={materia} />
            </View>

            {/* 6. Turmas (faixa verde) + Transição quadriculada (oculta quando não há docentes) */}
            {temDocentes ? (
              <View nativeID="secao-turmas" style={styles.secaoCheia}>
                <TurmasSection
                  key={materia.id}
                  turmas={materia.turmas ?? []}
                  filtroProfessor={filtroProfessor}
                  onAcessarTurma={handleAcessarTurma}
                  onAcessarProfessor={handleAcessarProfessor}
                />
                <CubeTransition
                  color={theme.colors.secondary}
                  targetBgColor={theme.colors.white}
                  direction="down"
                  flipX={true}
                />
              </View>
            ) : null}
          </Animated.View>
        )}

        <View style={styles.espacador} />
        <Footer />
      </ScrollView>
    </SafeAreaView>
  );
}

function Aviso({
  titulo,
  descricao,
  onVoltar,
}: {
  titulo: string;
  descricao: string;
  onVoltar: () => void;
}) {
  return (
    <View style={styles.aviso}>
      <Text style={styles.tituloAviso}>{titulo}</Text>
      <Text style={styles.descricaoAviso}>{descricao}</Text>
      <CartoonButton
        variant="secondary"
        onPress={onVoltar}
        style={styles.botaoAviso}
      >
        Voltar para a busca
      </CartoonButton>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  conteudo: {
    flexGrow: 1,
    backgroundColor: theme.colors.white,
  },
  bodyWrapper: {
    width: '100%',
  },
  navbarWrapper: {
    width: '100%',
    zIndex: 999,
    ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 0 } as object) : null),
  },
  secaoCheia: {
    width: '100%',
    ...(Platform.OS === 'web' ? ({ scrollMarginTop: 124 } as object) : null),
  },
  carregando: {
    marginVertical: 96,
  },
  espacador: {
    flexGrow: 1,
  },
  aviso: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 12,
    marginVertical: 64,
    marginHorizontal: 16,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 28,
    ...sombra(6),
  },
  tituloAviso: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  descricaoAviso: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
  },
  botaoAviso: {
    marginTop: 8,
  },
});
