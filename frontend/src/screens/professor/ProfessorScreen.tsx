import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { CartaoTurmaUnificado, CubeTransition, SkeletonTelaDetalhes } from '../../components';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { Footer } from '../../components/Footer';
import { Navbar } from '../../components/Navbar';
import { NewsBanner } from '../../components/NewsBanner';
import { theme } from '../../constants/theme';
import { useConsulta } from '../../hooks/useConsulta';
import { ApiError, getProfessor } from '../../services/api';
import type {
  AvaliacaoComentario,
  MateriaDocente,
  ProfessorProfile,
  TurmaDocente,
} from '../../types/professor';
import {
  formatarDepartamentoCurto,
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
} from '../../utils/formatadorTexto';
import { estruturarHorario } from '../../utils/horario';
import { LARGURA_MAXIMA, coresMateria, sombra } from '../materia/estilos';
import { IconeBusca, IconeCapelo, IconeDocumento, IconeLocal, IconeVoltar } from '../materia/icones';
import { AvatarDocente } from '../materia/sections/AvatarDocente';
import { TituloSecao } from '../materia/sections/TituloSecao';
import { detectarTurno, ESTILOS_TURNO } from '../materia/turnos';

const IMG_UNB = require('../../../assets/unb-foto.png');
const DIAS_SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

type SecaoProfessor = 'resumo' | 'aulas' | 'materias' | 'turmas';

const SECOES_PROF: { id: SecaoProfessor; label: string }[] = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'aulas', label: 'Como são as aulas' },
  { id: 'materias', label: 'Matérias' },
  { id: 'turmas', label: 'Turmas' },
];

interface ProfessorScreenProps {
  identifier: string;
  origemNome?: string;
  onVoltar: () => void;
  onSelectMateria: (codigo: string) => void;
}

function buscarProfessor(
  identifier: string,
  sinal: AbortSignal,
): Promise<ProfessorProfile | null> {
  return getProfessor(identifier, sinal).catch((erro) => {
    if (erro instanceof ApiError && erro.status === 404) {
      return null;
    }
    throw erro;
  });
}

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function ProfessorScreen({
  identifier,
  origemNome,
  onVoltar,
  onSelectMateria,
}: ProfessorScreenProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isCompacto = width < 1020;
  const scrollRef = useRef<ScrollView>(null);
  const [entradaAnim] = useState(() => new Animated.Value(0));

  const [secaoAtiva, setSecaoAtiva] = useState<SecaoProfessor>('resumo');
  const [mostrarSumario, setMostrarSumario] = useState(false);
  const [fotoExpandida, setFotoExpandida] = useState(false);
  const [navbarBottom, setNavbarBottom] = useState(64);

  const [buscaTurma, setBuscaTurma] = useState('');
  const [semestreFiltro, setSemestreFiltro] = useState('todos');
  const [votosUsuario, setVotosUsuario] = useState<Record<string, 'up' | 'down' | null>>({});

  const {
    dados: professor,
    carregando,
    erro,
  } = useConsulta((sinal) => buscarProfessor(identifier, sinal), [identifier]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [identifier]);

  useEffect(() => {
    if (carregando || !professor) {
      entradaAnim.setValue(0);
      return;
    }
    Animated.timing(entradaAnim, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [carregando, professor, entradaAnim]);

  const atualizarScrollSpy = useCallback(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const navEl = document.getElementById('prof-navbar-wrapper');
    const navBottom = navEl ? Math.max(0, Math.round(navEl.getBoundingClientRect().bottom)) : 64;
    setNavbarBottom(navBottom);

    const resumoEl = document.getElementById('prof-secao-resumo');
    const passouCabecalho = resumoEl
      ? resumoEl.getBoundingClientRect().bottom < navBottom + 24
      : typeof window !== 'undefined'
        ? window.scrollY > 360
        : false;
    setMostrarSumario(passouCabecalho);

    const linhaRef = navBottom + 110;
    let ativa: SecaoProfessor = 'resumo';
    for (const item of SECOES_PROF) {
      const el = document.getElementById(`prof-secao-${item.id}`);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= linhaRef) {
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

  const handleRolarParaSecao = (secao: SecaoProfessor) => {
    setSecaoAtiva(secao);
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const elemento = document.getElementById(`prof-secao-${secao}`);
    if (!elemento) return;

    const scrollEl = scrollRef.current as unknown as {
      getScrollableNode?: () => HTMLElement | null;
      scrollTo?: (opts: { y: number; animated?: boolean }) => void;
    } | null;
    const node = scrollEl?.getScrollableNode?.();

    const navEl = document.getElementById('prof-navbar-wrapper');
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

  const semestresDisponiveis = useMemo(() => {
    const unicos = [...new Set((professor?.turmas ?? []).map((t) => t.semestre))];
    return unicos.sort().reverse();
  }, [professor]);

  const turmasFiltradas = useMemo(() => {
    const busca = normalizar(buscaTurma.trim());
    return (professor?.turmas ?? []).filter((t) => {
      if (semestreFiltro !== 'todos' && t.semestre !== semestreFiltro) return false;
      if (!busca) return true;
      const alvo = normalizar(
        `${t.materia.codigo_materia} ${t.materia.nome} ${t.codigo_turma} ${t.local_sala ?? ''} ${t.horario_bruto}`,
      );
      return alvo.includes(busca);
    });
  }, [professor, buscaTurma, semestreFiltro]);

  const nomeFormatado = professor ? formatarNomeProfessor(professor.nome_completo) : '';
  const deptoCurto = professor ? formatarDepartamentoCurto(professor.departamento) : '';
  const deptoNome = formatarNomeDepartamentoLimpo(professor?.departamento?.nome);
  const textoOrigem = origemNome ? formatarNomeProfessor(origemNome) : 'catálogo';
  const naoEncontrada = !carregando && !erro && professor === null;

  const corpoTranslateY = entradaAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });

  const handleVotar = (id: string, tipo: 'up' | 'down') => {
    setVotosUsuario((prev) => ({
      ...prev,
      [id]: prev[id] === tipo ? null : tipo,
    }));
  };

  const colunasTurmas = width >= 1060 ? 4 : width >= 800 ? 3 : width >= 540 ? 2 : 1;
  const colunasMaterias = width >= 1020 ? 3 : width >= 640 ? 2 : 1;

  return (
    <SafeAreaView style={styles.tela}>
      <CartoonAnimationStyles />

      {!carregando && professor && mostrarSumario ? (
        <View
          style={[
            styles.sumarioFlutuante,
            Platform.OS === 'web'
              ? ({
                  position: 'fixed',
                  top: navbarBottom,
                  left: 0,
                  right: 0,
                  zIndex: 990,
                  animationName: 'cartoonFadeUp',
                  animationDuration: '0.22s',
                  animationTimingFunction: 'ease-out',
                  animationFillMode: 'both',
                } as object)
              : null,
          ]}
        >
          <View style={[styles.sumarioContainer, isMobile && styles.containerMobile]}>
            {!isMobile ? (
              <View style={styles.sumarioIdentidade}>
                <View style={styles.sumarioBadge}>
                  <Text style={styles.sumarioBadgeTexto}>DOCENTE</Text>
                </View>
                <Text style={styles.sumarioNome} numberOfLines={1}>
                  {nomeFormatado}
                </Text>
              </View>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sumarioLinks}
            >
              {SECOES_PROF.map((item) => {
                const ativa = secaoAtiva === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleRolarParaSecao(item.id)}
                    style={[styles.sumarioLink, ativa && styles.sumarioLinkAtivo]}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.sumarioLinkTexto, ativa && styles.sumarioLinkTextoAtivo]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.conteudo}
        onScroll={atualizarScrollSpy}
        scrollEventThrottle={32}
      >
        <NewsBanner />
        <View nativeID="prof-navbar-wrapper" style={styles.navbarWrapper}>
          <Navbar onPressLogo={onVoltar} onPressExplore={onVoltar} onPressAbout={onVoltar} />
        </View>

        {carregando && <SkeletonTelaDetalhes />}

        {!carregando && erro && (
          <AvisoErro
            titulo="Não foi possível carregar o docente"
            descricao={erro}
            onVoltar={onVoltar}
          />
        )}

        {naoEncontrada && (
          <AvisoErro
            titulo="Docente não encontrado"
            descricao="Não encontramos este docente no catálogo da UnB. Volte para a busca para tentar outro nome."
            onVoltar={onVoltar}
          />
        )}

        {!carregando && professor && (
          <Animated.View
            style={[
              styles.bodyWrapper,
              { opacity: entradaAnim, transform: [{ translateY: corpoTranslateY }] },
            ]}
          >
            {/* 1. Capa + Cabeçalho Unificado (#FAF9F5) */}
            <View style={[styles.capaContainer, isMobile && styles.capaContainerMobile]}>
              <Image source={IMG_UNB} style={styles.capaImagem} resizeMode="cover" />
              <View style={styles.capaOverlay} />
              <View style={[styles.capaControles, isMobile && styles.capaControlesMobile]}>
                <CartoonButton
                  variant="white"
                  size="sm"
                  icon={<IconeVoltar />}
                  onPress={onVoltar}
                  accessibilityLabel={`Voltar para ${textoOrigem}`}
                >
                  Voltar para {textoOrigem}
                </CartoonButton>

                {professor.departamento ? (
                  <View style={styles.badgeCapa}>
                    <Text style={styles.textoBadgeCapa}>
                      {deptoCurto || professor.departamento.codigo}
                      {professor.departamento.campus?.sigla
                        ? ` • ${professor.departamento.campus.sigla}`
                        : ''}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.faixaCabecalho}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <View style={[styles.topoGrid, isCompacto && styles.topoGridEmpilhado]}>
                  <View style={[styles.identidadeLinha, isMobile && styles.identidadeMobile]}>
                    {/* Foto protagonista grande (clicável para expandir) */}
                    <Pressable
                      onPress={() => setFotoExpandida(true)}
                      style={({ pressed }) => [
                        styles.avatarGrandeBorda,
                        pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                        Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : undefined,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Ampliar foto de ${nomeFormatado}`}
                    >
                      <AvatarDocente
                        nome={nomeFormatado}
                        urlFoto={professor.url_foto}
                        tamanho={isMobile ? 112 : 152}
                        corBorda={theme.colors.secondary}
                        espessuraBorda={5}
                        rotuloSuperior="DOCENTE"
                      />
                    </Pressable>

                    <View style={styles.colunaTitulo}>
                      <View style={styles.tagsTopo}>
                        <View style={styles.tagVerde}>
                          <Text style={styles.textoTagVerde}>
                            {professor.titulo_academico
                              ? `${professor.titulo_academico.toUpperCase()} • DOCENTE UNB`
                              : 'DOCENTE UNB'}
                          </Text>
                        </View>
                        {professor.resumo_didatica.selo_padge ? (
                          <View style={styles.tagAmarela}>
                            <Text style={styles.textoTagAmarela}>
                              {professor.resumo_didatica.selo_padge}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <Text
                        style={[styles.titulo, isMobile && styles.tituloCompacto]}
                        accessibilityRole="header"
                      >
                        {nomeFormatado}
                      </Text>

                      <View style={styles.deptoLinha}>
                        <IconeCapelo tamanho={16} cor={theme.colors.darkCharcoal} />
                        <Text style={styles.subtituloDepto}>
                          {professor.departamento
                            ? `${professor.departamento.codigo} - ${deptoNome.toUpperCase()}`
                            : 'UNIVERSIDADE DE BRASÍLIA'}
                        </Text>
                      </View>

                      {/* Links / Info acadêmica */}
                      <View style={styles.contatosLinha}>
                        {professor.localizacao_gabinete ? (
                          <View style={styles.contatoPill}>
                            <Text style={styles.contatoTexto}>
                              Gabinete: {professor.localizacao_gabinete}
                            </Text>
                          </View>
                        ) : null}
                        {professor.email_institucional ? (
                          <Pressable
                            onPress={() =>
                              Linking.openURL(`mailto:${professor.email_institucional}`)
                            }
                            style={styles.contatoPillLink}
                          >
                            <Text style={styles.contatoTextoLink}>
                              {professor.email_institucional}
                            </Text>
                          </Pressable>
                        ) : null}
                        {professor.url_lattes ? (
                          <Pressable
                            onPress={() => Linking.openURL(professor.url_lattes as string)}
                            style={styles.contatoPillLink}
                          >
                            <Text style={styles.contatoTextoLink}>Currículo Lattes ↗</Text>
                          </Pressable>
                        ) : null}
                      </View>

                      {/* Badges */}
                      {professor.resumo_didatica.badges.length > 0 ? (
                        <View style={styles.badgesLista}>
                          {professor.resumo_didatica.badges.slice(0, 6).map((b) => (
                            <View key={b} style={styles.badgeItem}>
                              <Text style={styles.badgeTexto}>{b}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      {/* Barra "Nesta página" */}
                      <View style={styles.barraAncoras}>
                        <Text style={styles.rotuloAncoras}>Nesta página</Text>
                        <View style={styles.linksAncoras}>
                          {SECOES_PROF.map((item) => {
                            const ativa = secaoAtiva === item.id;
                            return (
                              <Pressable
                                key={item.id}
                                onPress={() => handleRolarParaSecao(item.id)}
                                style={[styles.linkAncora, ativa && styles.linkAncoraAtivo]}
                                accessibilityRole="button"
                              >
                                <Text style={[styles.textoAncora, ativa && styles.textoAncoraAtivo]}>
                                  {item.label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* 3 cartões de métricas empilhados à direita */}
                  <View style={[styles.colunaMetricas, isCompacto && styles.colunaMetricasLarga]}>
                    <BlocoMetrica
                      valor={
                        professor.resumo_didatica.media_didatica != null
                          ? `${professor.resumo_didatica.media_didatica.toFixed(1)}`
                          : '—'
                      }
                      rotulo="DIDÁTICA MÉDIA"
                      subrotulo={`${professor.resumo_didatica.total_avaliacoes} avaliações`}
                      cor={theme.colors.warning}
                      icone={<IconeDocumento tamanho={16} cor={theme.colors.dark} />}
                    />
                    <BlocoMetrica
                      valor={String(professor.materias.length).padStart(2, '0')}
                      rotulo="DISCIPLINAS"
                      subrotulo="No catálogo da UnB"
                      cor={coresMateria.horas}
                      icone={<IconeCapelo tamanho={16} cor={theme.colors.dark} />}
                    />
                    <BlocoMetrica
                      valor={String(professor.turmas.length).padStart(2, '0')}
                      rotulo="TURMAS"
                      subrotulo="Turmas registradas"
                      cor={theme.colors.secondary}
                      icone={<IconeCapelo tamanho={16} cor={theme.colors.dark} />}
                    />
                  </View>
                </View>

                {/* Resumo executivo abaixo do topoGrid */}
                <View nativeID="prof-secao-resumo" style={styles.resumoBloco}>
                  <Text style={styles.rotuloTopicos}>SOBRE O DOCENTE</Text>
                  <Text style={styles.textoResumo}>
                    {professor.resumo_ia?.resumo_executivo ||
                      professor.resumo_didatica.resumo_executivo ||
                      `Docente vinculado(a) a ${deptoNome || 'Universidade de Brasília'}. Confira abaixo o histórico de disciplinas, turmas ofertadas e opiniões dos alunos.`}
                  </Text>
                </View>
              </View>
            </View>

            {/* 2. Como são as aulas (caixa tracejada) */}
            <View nativeID="prof-secao-aulas" style={styles.faixaBranca}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <View
                  style={[
                    styles.caixaTracejada,
                    isMobile && styles.caixaTracejadaMobile,
                    Platform.OS === 'web' ? ({ borderStyle: 'dashed' } as object) : null,
                  ]}
                >
                  <TituloSecao
                    tag="01 / COMO SÃO AS AULAS"
                    corTag={theme.colors.secondary}
                    corTextoTag={theme.colors.white}
                    titulo={`Experiência com ${nomeFormatado}`}
                    subtitulo="Termômetros de didática, presença e comentários enviados por estudantes."
                    centralizado
                  />

                  <View style={[styles.aulasGrid, isCompacto && styles.aulasGridEmpilhado]}>
                    <View style={styles.aulasColunaMetricas}>
                      <BarraMetrica
                        rotulo="Didática"
                        valor={
                          professor.resumo_didatica.media_didatica != null
                            ? `${professor.resumo_didatica.media_didatica.toFixed(1)} / 5`
                            : 'Sem dados'
                        }
                        percentual={
                          professor.resumo_didatica.media_didatica != null
                            ? (professor.resumo_didatica.media_didatica / 5) * 100
                            : 0
                        }
                        cor={theme.colors.secondary}
                      />
                      <BarraMetrica
                        rotulo="Avaliação justa"
                        valor={
                          professor.resumo_didatica.avaliacao_justa_percentual != null
                            ? `${Math.round(professor.resumo_didatica.avaliacao_justa_percentual)}%`
                            : 'Sem dados'
                        }
                        percentual={professor.resumo_didatica.avaliacao_justa_percentual ?? 0}
                        cor={theme.colors.primary}
                      />
                      <BarraMetrica
                        rotulo="Cobra presença"
                        valor={
                          professor.resumo_didatica.cobra_presenca_percentual != null
                            ? `${Math.round(professor.resumo_didatica.cobra_presenca_percentual)}%`
                            : 'Sem dados'
                        }
                        percentual={professor.resumo_didatica.cobra_presenca_percentual ?? 0}
                        cor={theme.colors.warning}
                      />
                      <BarraMetrica
                        rotulo="Dificuldade percebida"
                        valor={
                          professor.resumo_didatica.media_dificuldade != null
                            ? `${professor.resumo_didatica.media_dificuldade.toFixed(1)} / 5`
                            : 'Sem dados'
                        }
                        percentual={
                          professor.resumo_didatica.media_dificuldade != null
                            ? (professor.resumo_didatica.media_dificuldade / 5) * 100
                            : 0
                        }
                        cor="#EA580C"
                      />
                    </View>

                    <View style={styles.aulasColunaComentarios}>
                      {(professor.avaliacoes ?? []).length === 0 ? (
                        <View style={styles.vazioComentarios}>
                          <Text style={styles.vazioTitulo}>Ainda sem relatos publicados</Text>
                          <Text style={styles.vazioTexto}>
                            Os comentários e avaliações anônimas dos estudantes aparecerão aqui assim
                            que forem enviados nas turmas deste docente.
                          </Text>
                        </View>
                      ) : (
                        (professor.avaliacoes ?? []).slice(0, 4).map((av) => (
                          <CartaoComentario
                            key={av.id}
                            avaliacao={av}
                            voto={votosUsuario[av.id] ?? null}
                            onVotar={(tipo) => handleVotar(av.id, tipo)}
                          />
                        ))
                      )}
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* 3. Matérias lecionadas (faixa amarela) + CubeTransition */}
            <CubeTransition
              color={theme.colors.white}
              targetBgColor={theme.colors.warning}
              direction="down"
              flipX={false}
            />
            <View nativeID="prof-secao-materias" style={styles.faixaAmarela}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <TituloSecao
                  tag="02 / DISCIPLINAS"
                  corTag={theme.colors.white}
                  titulo="Matérias que leciona"
                  subtitulo="Toque em uma disciplina para abrir a ementa, pré-requisitos e todas as turmas."
                  centralizado
                />

                {professor.materias.length === 0 ? (
                  <View style={styles.avisoAmarelo}>
                    <Text style={styles.avisoAmareloTexto}>
                      Nenhuma disciplina vinculada a este docente no momento.
                    </Text>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.materiasGrid,
                      Platform.OS === 'web'
                        ? ({
                            display: 'grid',
                            gridTemplateColumns: `repeat(${colunasMaterias}, minmax(0, 1fr))`,
                            gap: '18px',
                          } as object)
                        : null,
                    ]}
                  >
                    {professor.materias.map((m) => (
                      <CartaoMateriaDocente
                        key={m.id}
                        materia={m}
                        onPress={() => onSelectMateria(m.codigo_materia)}
                      />
                    ))}
                  </View>
                )}
              </View>
            </View>

            {/* 4. Turmas ofertadas (faixa verde + CubeTransition) */}
            <CubeTransition
              color={theme.colors.warning}
              targetBgColor={theme.colors.secondary}
              direction="down"
              flipX={true}
            />
            <View nativeID="prof-secao-turmas" style={styles.faixaVerde}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <TituloSecao
                  tag="03 / TURMAS"
                  corTag={theme.colors.white}
                  titulo="Turmas deste docente"
                  subtitulo="Compare horários, salas e vagas. Clique para abrir a página da disciplina."
                  temaEscuro
                />

                <View style={[styles.filtrosLinha, isMobile && styles.filtrosLinhaMobile]}>
                  <View style={styles.campoBusca}>
                    <IconeBusca />
                    <TextInput
                      value={buscaTurma}
                      onChangeText={setBuscaTurma}
                      placeholder="Buscar por matéria, turma ou sala..."
                      placeholderTextColor={theme.colors.gray}
                      style={styles.inputBusca}
                    />
                  </View>

                  {semestresDisponiveis.length > 1 ? (
                    <View style={styles.chipsSemestre}>
                      {['todos', ...semestresDisponiveis].map((sem) => {
                        const ativo = semestreFiltro === sem;
                        return (
                          <Pressable
                            key={sem}
                            onPress={() => setSemestreFiltro(sem)}
                            style={[styles.chipSemestre, ativo && styles.chipSemestreAtivo]}
                          >
                            <Text
                              style={[
                                styles.textoChipSemestre,
                                ativo && styles.textoChipSemestreAtivo,
                              ]}
                            >
                              {sem === 'todos' ? 'Todos' : sem}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>

                {turmasFiltradas.length === 0 ? (
                  <View style={styles.avisoVerde}>
                    <Text style={styles.avisoVerdeTexto}>
                      Nenhuma turma encontrada para os filtros selecionados.
                    </Text>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.gradeTurmas,
                      Platform.OS === 'web'
                        ? ({
                            display: 'grid',
                            gridTemplateColumns: `repeat(${colunasTurmas}, minmax(0, 1fr))`,
                            gap: '16px',
                          } as object)
                        : null,
                    ]}
                  >
                    {turmasFiltradas.map((t) => (
                      <CartaoTurmaProf
                        key={t.id}
                        turma={t}
                        onAbrirMateria={() => onSelectMateria(t.materia.codigo_materia)}
                      />
                    ))}
                  </View>
                )}
              </View>
            </View>

            <CubeTransition
              color={theme.colors.secondary}
              targetBgColor={theme.colors.white}
              direction="down"
              flipX={true}
            />
          </Animated.View>
        )}

        <View style={styles.espacador} />
        <Footer />
      </ScrollView>

      {/* Modal com foto expandida do docente */}
      {professor ? (
        <Modal
          visible={fotoExpandida}
          transparent
          animationType="fade"
          onRequestClose={() => setFotoExpandida(false)}
        >
          <Pressable
            style={styles.fotoModalOverlay}
            onPress={() => setFotoExpandida(false)}
          >
            <Pressable
              style={styles.fotoModalCard}
              onPress={(e) => e.stopPropagation?.()}
            >
              <AvatarDocente
                nome={nomeFormatado}
                urlFoto={professor.url_foto}
                tamanho={240}
                corBorda={theme.colors.secondary}
                espessuraBorda={5}
              />
              <Text style={styles.fotoModalNome}>{nomeFormatado}</Text>
              <CartoonButton
                variant="primary"
                size="sm"
                onPress={() => setFotoExpandida(false)}
              >
                Fechar
              </CartoonButton>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

function BlocoMetrica({
  valor,
  rotulo,
  subrotulo,
  cor,
  icone,
}: {
  valor: string;
  rotulo: string;
  subrotulo: string;
  cor: string;
  icone: React.ReactNode;
}) {
  return (
    <View style={[styles.metricaCard, { backgroundColor: cor }]}>
      <View style={styles.metricaEsquerda}>
        <View style={styles.metricaIcone}>{icone}</View>
        <Text style={styles.metricaValor}>{valor}</Text>
      </View>
      <View style={styles.metricaTextos}>
        <Text style={styles.metricaRotulo}>{rotulo}</Text>
        <Text style={styles.metricaSubrotulo} numberOfLines={1}>
          {subrotulo}
        </Text>
      </View>
    </View>
  );
}

function BarraMetrica({
  rotulo,
  valor,
  percentual,
  cor,
}: {
  rotulo: string;
  valor: string;
  percentual: number;
  cor: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentual));
  return (
    <View style={styles.barraItem}>
      <View style={styles.barraTopo}>
        <Text style={styles.barraRotulo}>{rotulo}</Text>
        <Text style={styles.barraValor}>{valor}</Text>
      </View>
      <View style={styles.barraFundo}>
        <View style={[styles.barraFill, { width: `${clamped}%`, backgroundColor: cor }]} />
      </View>
    </View>
  );
}

function CartaoComentario({
  avaliacao,
  voto,
  onVotar,
}: {
  avaliacao: AvaliacaoComentario;
  voto: 'up' | 'down' | null;
  onVotar: (tipo: 'up' | 'down') => void;
}) {
  return (
    <View style={styles.comentarioCard}>
      <View style={styles.comentarioTopo}>
        <Text style={styles.comentarioAutor}>
          {avaliacao.emoji_vibe} {avaliacao.autor_anonimo}
          {avaliacao.semestre ? ` · ${avaliacao.semestre}` : ''}
        </Text>
        <Text style={styles.comentarioNota}>Didática {avaliacao.nota_didatica}/5</Text>
      </View>
      {avaliacao.comentario ? (
        <Text style={styles.comentarioTexto}>{avaliacao.comentario}</Text>
      ) : null}
      <View style={styles.comentarioVotos}>
        <Pressable
          onPress={() => onVotar('up')}
          style={[styles.votoBtn, voto === 'up' && styles.votoBtnAtivo]}
        >
          <Text style={styles.votoTexto}>
            ▲ {avaliacao.upvotes + (voto === 'up' ? 1 : 0)}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onVotar('down')}
          style={[styles.votoBtn, voto === 'down' && styles.votoBtnAtivo]}
        >
          <Text style={styles.votoTexto}>
            ▼ {avaliacao.downvotes + (voto === 'down' ? 1 : 0)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function CartaoMateriaDocente({
  materia,
  onPress,
}: {
  materia: MateriaDocente;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={[styles.materiaCard, hover && styles.materiaCardHover]}
      accessibilityRole="link"
    >
      <View style={styles.materiaCodigoPill}>
        <Text style={styles.materiaCodigoTexto}>{materia.codigo_materia}</Text>
      </View>
      <Text style={styles.materiaNome} numberOfLines={2}>
        {formatarNomeProfessor(materia.nome)}
      </Text>
      <Text style={styles.materiaMeta}>
        {materia.creditos} créditos · {materia.carga_horaria}h
      </Text>
      <Text style={styles.materiaLink}>Ver matéria →</Text>
    </Pressable>
  );
}

function CartaoTurmaProf({
  turma,
  onAbrirMateria,
}: {
  turma: TurmaDocente;
  onAbrirMateria: () => void;
}) {
  return (
    <CartaoTurmaUnificado
      codigoTurma={turma.codigo_turma}
      semestre={turma.semestre}
      horarioBruto={turma.horario_bruto}
      localSala={turma.local_sala}
      vagasOfertadas={turma.vagas_ofertadas}
      vagasOcupadas={turma.vagas_ocupadas}
      tituloTopo={turma.materia.codigo_materia}
      subtituloTopo={formatarNomeProfessor(turma.materia.nome)}
      acaoLabel="Abrir matéria →"
      onPressCard={onAbrirMateria}
      onPressAcao={onAbrirMateria}
    />
  );
}

function AvisoErro({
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
      <Text style={styles.avisoTitulo}>{titulo}</Text>
      <Text style={styles.avisoDescricao}>{descricao}</Text>
      <CartoonButton variant="secondary" onPress={onVoltar}>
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
  navbarWrapper: {
    width: '100%',
    zIndex: 999,
    ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 0 } as object) : null),
  },
  bodyWrapper: {
    width: '100%',
  },
  carregando: {
    marginVertical: 96,
  },
  espacador: {
    flexGrow: 1,
  },
  container: {
    width: '100%',
    maxWidth: LARGURA_MAXIMA,
    alignSelf: 'center',
    paddingHorizontal: 32,
  },
  containerMobile: {
    paddingHorizontal: 16,
  },
  sumarioFlutuante: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    ...sombra(3),
  },
  sumarioContainer: {
    width: '100%',
    maxWidth: LARGURA_MAXIMA,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  sumarioIdentidade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 320,
  },
  sumarioBadge: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  sumarioBadgeTexto: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  sumarioNome: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  sumarioLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sumarioLink: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 3,
  },
  sumarioLinkAtivo: {
    backgroundColor: theme.colors.dark,
  },
  sumarioLinkTexto: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  sumarioLinkTextoAtivo: {
    color: theme.colors.white,
    fontWeight: '900',
  },
  capaContainer: {
    width: '100%',
    height: 170,
    position: 'relative',
    backgroundColor: theme.colors.dark,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    overflow: 'hidden',
  },
  capaContainerMobile: {
    height: 135,
  },
  capaImagem: {
    width: '100%',
    height: '100%',
  },
  capaOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 20, 0.25)',
  },
  capaControles: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    maxWidth: LARGURA_MAXIMA,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  capaControlesMobile: {
    paddingHorizontal: 16,
  },
  badgeCapa: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...sombra(2),
  },
  textoBadgeCapa: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  faixaCabecalho: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    paddingVertical: 30,
  },
  topoGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 28,
  },
  topoGridEmpilhado: {
    flexDirection: 'column',
    gap: 20,
  },
  identidadeLinha: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  identidadeMobile: {
    flexDirection: 'column',
    gap: 16,
  },
  avatarGrandeBorda: {
    borderRadius: 9999,
    borderWidth: 3,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.dark,
    overflow: 'hidden',
  },
  colunaTitulo: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 10,
  },
  tagsTopo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagVerde: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...sombra(2),
  },
  textoTagVerde: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.8,
  },
  tagAmarela: {
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textoTagAmarela: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  titulo: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 40,
    letterSpacing: -0.7,
  },
  tituloCompacto: {
    fontSize: 25,
    lineHeight: 30,
  },
  deptoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtituloDepto: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.text.secondary,
  },
  contatosLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  contatoPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  contatoTexto: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  contatoPillLink: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  contatoTextoLink: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  badgesLista: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badgeItem: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeTexto: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  barraAncoras: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: theme.colors.lightGray,
  },
  rotuloAncoras: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  linksAncoras: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  linkAncora: {
    paddingVertical: 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  linkAncoraAtivo: {
    borderBottomColor: theme.colors.dark,
  },
  textoAncora: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  textoAncoraAtivo: {
    fontWeight: '900',
    color: theme.colors.dark,
  },
  colunaMetricas: {
    width: 320,
    gap: 10,
  },
  colunaMetricasLarga: {
    width: '100%',
  },
  metricaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...sombra(3),
  },
  metricaEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 86,
  },
  metricaIcone: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.45)',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricaValor: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  metricaTextos: {
    flex: 1,
    gap: 1,
  },
  metricaRotulo: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  metricaSubrotulo: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.dark,
    opacity: 0.85,
  },
  resumoBloco: {
    marginTop: 20,
    gap: 8,
  },
  rotuloTopicos: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.8,
  },
  textoResumo: {
    fontSize: 15.5,
    lineHeight: 25,
    color: theme.colors.text.primary,
  },
  faixaBranca: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingVertical: 44,
  },
  caixaTracejada: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 32,
  },
  caixaTracejadaMobile: {
    padding: 18,
  },
  aulasGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 32,
  },
  aulasGridEmpilhado: {
    flexDirection: 'column',
  },
  aulasColunaMetricas: {
    flex: 1,
    width: '100%',
    gap: 14,
  },
  barraItem: {
    gap: 6,
  },
  barraTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barraRotulo: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  barraValor: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  barraFundo: {
    height: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    overflow: 'hidden',
  },
  barraFill: {
    height: '100%',
  },
  aulasColunaComentarios: {
    flex: 1.2,
    width: '100%',
    gap: 12,
  },
  vazioComentarios: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 20,
    gap: 6,
  },
  vazioTitulo: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  vazioTexto: {
    fontSize: 13.5,
    lineHeight: 20,
    color: theme.colors.text.secondary,
  },
  comentarioCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 16,
    gap: 8,
    ...sombra(3),
  },
  comentarioTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  comentarioAutor: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  comentarioNota: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  comentarioTexto: {
    fontSize: 13.5,
    lineHeight: 20,
    color: theme.colors.text.primary,
  },
  comentarioVotos: {
    flexDirection: 'row',
    gap: 8,
  },
  votoBtn: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: theme.colors.background,
  },
  votoBtnAtivo: {
    backgroundColor: theme.colors.warning,
  },
  votoTexto: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  faixaAmarela: {
    width: '100%',
    backgroundColor: theme.colors.warning,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: theme.colors.dark,
    paddingVertical: 48,
  },
  materiasGrid: {
    width: '100%',
    gap: 18,
  },
  materiaCard: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 20,
    gap: 10,
    ...sombra(3),
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.16s ease' } as object)
      : {}),
  },
  materiaCardHover: {
    transform: [{ translateY: -3 }],
  },
  materiaCodigoPill: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  materiaCodigoTexto: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
  },
  materiaNome: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 21,
  },
  materiaMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  materiaLink: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.primary,
    marginTop: 4,
  },
  avisoAmarelo: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 20,
    alignItems: 'center',
  },
  avisoAmareloTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  faixaVerde: {
    width: '100%',
    backgroundColor: theme.colors.secondary,
    paddingVertical: 48,
  },
  filtrosLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 22,
  },
  filtrosLinhaMobile: {
    flexDirection: 'column',
  },
  campoBusca: {
    flex: 1,
    minWidth: 240,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inputBusca: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  chipsSemestre: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipSemestre: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipSemestreAtivo: {
    backgroundColor: theme.colors.dark,
  },
  textoChipSemestre: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  textoChipSemestreAtivo: {
    color: theme.colors.white,
  },
  avisoVerde: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 20,
  },
  avisoVerdeTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  gradeTurmas: {
    width: '100%',
    gap: 16,
  },
  turmaCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
  },
  turmaFaixa: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    gap: 8,
  },
  turmaCodigoBadge: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  turmaCodigoTexto: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  turmaTurnoPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  turmaTurnoTexto: {
    fontSize: 9.5,
    fontWeight: '900',
  },
  turmaCorpo: {
    padding: 14,
    gap: 12,
    flexGrow: 1,
  },
  turmaMateriaCod: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  turmaMateriaNome: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 19,
  },
  semana: {
    flexDirection: 'row',
    gap: 4,
  },
  dia: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.lightGray,
    backgroundColor: theme.colors.background,
  },
  textoDia: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.gray,
  },
  turmaHorario: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turmaLocalLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 'auto',
  },
  turmaLocalTexto: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  turmaVagas: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.secondary,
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
  avisoTitulo: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  avisoDescricao: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
  },
  fotoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 20, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  fotoModalCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 3,
    borderColor: theme.colors.dark,
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 16,
    maxWidth: 360,
    width: '100%',
    ...sombra(6),
  },
  fotoModalNome: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
});
