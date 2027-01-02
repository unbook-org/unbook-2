import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { Footer } from '../../components/Footer';
import { Navbar } from '../../components/Navbar';
import { SkeletonBlock } from '../../components/SkeletonLoader';
import { SEMESTRE_BUSCA_ATUAL } from '../../constants/filtrosBusca';
import { curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useConsulta } from '../../hooks/useConsulta';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useScrollToPendingSection } from '../../hooks/useScrollToPendingSection';
import {
  buscarGeral,
  listarCursosApi,
  listarDepartamentos,
  type AutocompleteMateriaItem,
  type CursoResumo,
} from '../../services/api';
import { nivelDaApi, type NivelEnsino } from '../../utils/nivelEnsino';
import {
  CORREDORES_BCE,
  cursoPertenceCampus,
  filtrarCursosPorTopicos,
  filtrarMateriasPorDeptos,
  temaLivroPorIndice,
  type CampusFiltroCatalogo,
} from './catalogoData';
import {
  CaixaCursoBce,
  CardLivroMateria,
  EstanteCursosBce,
  EstanteMateriasBce,
} from './EstanteBce';
import { HeroBibliotecaBce } from './HeroBibliotecaBce';
import {
  PainelLateralBce,
  type FiltroTipoAcervo,
  type ItemPreviewBce,
} from './PainelLateralBce';

const BCE_FUNDO = require('../../../assets/bce_fundo.jpeg');
const SIDEBAR_FECHADA_W = 48;
const SIDEBAR_ABERTA_W = 348;

export interface CatalogoScreenProps {
  onVoltarHome: () => void;
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onSelectCurso?: (codigo: string, nome?: string) => void;
  onNavigateGrade?: () => void;
  onNavigateComoFunciona?: () => void;
  onNavigateComoAjudar?: () => void;
  onNavigateLogin?: () => void;
  onNavigateCadastro?: () => void;
}

const OPCOES_CAMPUS_TOKENS: Record<CampusFiltroCatalogo, string[]> = {
  TODOS: [],
  DARCY: ['DARCY', 'CIC', 'MAT', 'IF', 'IQ', 'FT', 'EST', 'ECON', 'ADM', 'DIR'],
  FGA: ['FGA', 'GAMA', 'FCTE'],
  FCE: ['FCE', 'CEILANDIA', 'CEILÂNDIA', 'FCTS'],
  FUP: ['FUP', 'FAL', 'PLANALTINA'],
};

export function CatalogoScreen({
  onVoltarHome,
  onSelectMateria,
  onSelectCurso,
  onNavigateGrade,
  onNavigateComoFunciona,
  onNavigateComoAjudar,
  onNavigateLogin,
  onNavigateCadastro,
}: CatalogoScreenProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const reducedMotion = useReducedMotion();

  const [inputTermo, setInputTermo] = useState('');
  const [termoBuscado, setTermoBuscado] = useState('');
  const [tipoAcervo, setTipoAcervo] = useState<FiltroTipoAcervo>('tudo');
  const [campusFiltro, setCampusFiltro] = useState<CampusFiltroCatalogo>('TODOS');
  const [departamentoId, setDepartamentoId] = useState<string | null>(null);
  const [nivelEnsino, setNivelEnsino] = useState<string | null>(null);
  const [cargaHoraria, setCargaHoraria] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [retryKey, setRetryKey] = useState(0);
  const [sidebarAberta, setSidebarAberta] = useState(false);
  const [hoverStrip, setHoverStrip] = useState(false);

  // Estado da Ficha Catalográfica (lateral direita)
  const [itemFixado, setItemFixado] = useState<ItemPreviewBce>(null);
  const [itemHover, setItemHover] = useState<ItemPreviewBce>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollRef = useRef<ScrollView>(null);
  useScrollToPendingSection();

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('aba')?.toLowerCase() === 'fluxograma') {
      const cod = params.get('curso');
      if (cod && onSelectCurso) {
        onSelectCurso(cod);
        return;
      }
      Promise.resolve().then(() => setTipoAcervo('caixas'));
      setTimeout(() => {
        document.getElementById('catalogo-estantes')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 220);
    }
  }, [onSelectCurso]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const definirHover = (item: ItemPreviewBce) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      setItemHover(item);
    }, 35);
  };

  // Dados reais do acervo
  const cursosReq = useConsulta((sinal) => listarCursosApi({}, sinal), [retryKey]);
  const departamentos = useConsulta((sinal) => listarDepartamentos(sinal), []);
  const topMateriasReq = useConsulta(
    (sinal) => buscarGeral({ termo: '', tipo: 'disciplinas', page: 1, pageSize: 30 }, sinal),
    [retryKey],
  );
  const exatasMateriasReq = useConsulta(
    (sinal) => buscarGeral({ termo: 'calculo', tipo: 'disciplinas', page: 1, pageSize: 20 }, sinal),
    [retryKey],
  );
  const humanasMateriasReq = useConsulta(
    (sinal) => buscarGeral({ termo: 'direito', tipo: 'disciplinas', page: 1, pageSize: 20 }, sinal),
    [retryKey],
  );

  // Busca filtrada paginada de livros (matérias)
  const resultadoBusca = useConsulta(
    (sinal) =>
      buscarGeral(
        {
          termo: termoBuscado,
          tipo: 'disciplinas',
          departamentoId,
          nivel: nivelEnsino,
          cargaHoraria,
          page: pagina,
          pageSize: 12,
        },
        sinal,
      ),
    [termoBuscado, departamentoId, nivelEnsino, cargaHoraria, pagina, retryKey],
  );

  const cursos = useMemo(() => cursosReq.dados ?? [], [cursosReq.dados]);
  const gruposCursos = useMemo(() => filtrarCursosPorTopicos(cursos), [cursos]);

  const cursoDestaque = useMemo(
    () => cursos.find((c) => c.codigo === '6360/2') ?? cursos[0] ?? null,
    [cursos],
  );

  const materiasTop = useMemo(
    () => (topMateriasReq.dados?.disciplinas ?? []).slice(0, 10),
    [topMateriasReq.dados],
  );

  const materiasExatas = useMemo(() => {
    const combinadas = [
      ...(topMateriasReq.dados?.disciplinas ?? []),
      ...(exatasMateriasReq.dados?.disciplinas ?? []),
    ];
    const unicas = Array.from(new Map(combinadas.map((m) => [m.id, m])).values());
    const filtradas = filtrarMateriasPorDeptos(
      unicas,
      ['CIC', 'MAT', 'IFD', 'EST', 'IQD', 'FGA', 'FCTE', 'ENC', 'ENE'],
      10,
    );
    return filtradas.length >= 3 ? filtradas : (exatasMateriasReq.dados?.disciplinas ?? []).slice(0, 8);
  }, [topMateriasReq.dados, exatasMateriasReq.dados]);

  const materiasHumanas = useMemo(() => {
    const combinadas = [
      ...(topMateriasReq.dados?.disciplinas ?? []),
      ...(humanasMateriasReq.dados?.disciplinas ?? []),
    ];
    const unicas = Array.from(new Map(combinadas.map((m) => [m.id, m])).values());
    const filtradas = filtrarMateriasPorDeptos(
      unicas,
      ['DIR', 'ECO', 'ADM', 'HIS', 'PSI', 'POL', 'SOL', 'REL', 'FIL', 'COM', 'FAC', 'DIN', 'VIS'],
      10,
    );
    return filtradas.length >= 3 ? filtradas : (humanasMateriasReq.dados?.disciplinas ?? []).slice(0, 8);
  }, [topMateriasReq.dados, humanasMateriasReq.dados]);

  const departamentosFiltrados = useMemo(() => {
    const lista = departamentos.dados ?? [];
    if (campusFiltro === 'TODOS') return lista;
    if (campusFiltro === 'DARCY') {
      const outrosTokens = ['FGA', 'GAMA', 'FCTE', 'FCE', 'CEILANDIA', 'CEILÂNDIA', 'FCTS', 'FUP', 'FAL', 'PLANALTINA'];
      return lista.filter((d) => {
        const alvo = `${d.codigo} ${d.nome}`.toUpperCase();
        return !outrosTokens.some((tok) => alvo.includes(tok));
      });
    }
    const tokens = OPCOES_CAMPUS_TOKENS[campusFiltro];
    return lista.filter((d) => {
      const alvo = `${d.codigo} ${d.nome}`.toUpperCase();
      return tokens.some((tok) => alvo.includes(tok));
    });
  }, [departamentos.dados, campusFiltro]);

  const cursosFiltrados = useMemo(() => {
    const termo = termoBuscado
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    return cursos.filter((c) => {
      if (!cursoPertenceCampus(c, campusFiltro)) return false;
      if (!termo) return true;
      const alvo = `${c.codigo} ${c.nome} ${c.departamento?.codigo || ''} ${c.departamento?.nome || ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return alvo.includes(termo);
    });
  }, [cursos, campusFiltro, termoBuscado]);

  const totalDisciplinas = resultadoBusca.dados?.resumo.total_disciplinas ?? 0;
  const disciplinas = resultadoBusca.dados?.disciplinas ?? [];

  const filtrosAtivosCount =
    (termoBuscado.length > 0 ? 1 : 0) +
    (tipoAcervo !== 'tudo' ? 1 : 0) +
    (campusFiltro !== 'TODOS' ? 1 : 0) +
    (departamentoId !== null ? 1 : 0) +
    (nivelEnsino !== null ? 1 : 0) +
    (cargaHoraria !== null ? 1 : 0);

  const modoBuscaAtivo = filtrosAtivosCount > 0;

  const rolarParaId = (id: string) => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const limparFiltros = () => {
    setInputTermo('');
    setTermoBuscado('');
    setTipoAcervo('tudo');
    setCampusFiltro('TODOS');
    setDepartamentoId(null);
    setNivelEnsino(null);
    setCargaHoraria(null);
    setPagina(1);
  };

  const abrirMateria = (mat: AutocompleteMateriaItem) => {
    onSelectMateria(mat.codigo_materia, nivelDaApi(mat.nivel_de_ensino) ?? 'graduacao');
  };

  const abrirCurso = (curso: CursoResumo) => {
    if (onSelectCurso) {
      onSelectCurso(curso.codigo, curso.nome);
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.assign(`/curso?codigo=${encodeURIComponent(curso.codigo)}`);
    }
  };

  const selecionarPreviewMateria = (mat: AutocompleteMateriaItem) => {
    setItemFixado({ tipo: 'materia', dados: mat });
    if (isDesktop) {
      setSidebarAberta(true);
    } else {
      rolarParaId('catalogo-busca');
    }
  };

  const selecionarPreviewCurso = (curso: CursoResumo) => {
    abrirCurso(curso);
  };

  const itemPreviewAtivo = itemFixado ?? itemHover;
  const selecionadoMateriaCod =
    itemPreviewAtivo?.tipo === 'materia' ? itemPreviewAtivo.dados.codigo_materia : null;
  const selecionadoCursoCod =
    itemPreviewAtivo?.tipo === 'curso' ? itemPreviewAtivo.dados.codigo : null;

  const painelLateralNode = (
    <PainelLateralBce
      inputTermo={inputTermo}
      onChangeTermo={setInputTermo}
      onSubmitBusca={() => {
        setTermoBuscado(inputTermo.trim());
        setPagina(1);
      }}
      tipoAcervo={tipoAcervo}
      onChangeTipoAcervo={(t) => {
        setTipoAcervo(t);
        setPagina(1);
      }}
      campusFiltro={campusFiltro}
      onChangeCampus={(c) => {
        setCampusFiltro(c);
        setDepartamentoId(null);
        setPagina(1);
      }}
      departamentos={departamentosFiltrados}
      carregandoDepartamentos={departamentos.carregando}
      erroDepartamentos={departamentos.erro}
      departamentoId={departamentoId}
      onChangeDepartamento={(id) => {
        setDepartamentoId(id);
        setPagina(1);
      }}
      nivelEnsino={nivelEnsino}
      onChangeNivel={(slug) => {
        setNivelEnsino(slug);
        setPagina(1);
      }}
      cargaHoraria={cargaHoraria}
      onChangeCargaHoraria={(v) => {
        setCargaHoraria(v);
        setPagina(1);
      }}
      filtrosAtivosCount={filtrosAtivosCount}
      onLimparFiltros={limparFiltros}
      itemPreview={itemPreviewAtivo}
      previewFixado={itemFixado !== null}
      onLimparPreviewFixado={() => setItemFixado(null)}
      cursoDestaque={cursoDestaque}
      onAbrirMateria={abrirMateria}
      onAbrirCurso={abrirCurso}
    />
  );

  const larguraSidebarDesktop = isDesktop
    ? sidebarAberta
      ? SIDEBAR_ABERTA_W
      : SIDEBAR_FECHADA_W
    : 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <CartoonAnimationStyles />
      <View style={styles.navbarWrap}>
        <Navbar
          onPressLogo={onVoltarHome}
          onPressExplore={onVoltarHome}
          onPressCatalog={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
          onPressSchedule={onNavigateGrade}
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={onNavigateComoAjudar}
          onPressLogin={onNavigateLogin}
          onPressRegister={onNavigateCadastro}
        />
      </View>

      {/* DUAS DIVS IRMÃS NA HORIZONTAL: ESQUERDA (HERO + ESTANTES + FOOTER) | DIREITA (BUSCA RETRÁTIL) */}
      <View style={[styles.bodySplitRow, !isDesktop && styles.bodySplitCol]}>
        <ScrollView
          ref={scrollRef}
          style={styles.leftScrollCol}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 1. HERO ESTILO BOOKLY COM bce_fundo.jpeg TRANSLÚCIDA + PRATELEIRA */}
          <HeroBibliotecaBce
            totalCursos={cursos.length}
            onExplorar={() => rolarParaId('catalogo-estantes')}
          />

          {/* 2. ÁREA DO ACERVO 100% DA LARGURA (PRESO NAS BORDAS) */}
          <View style={styles.workspaceOuter}>
          <Image
            source={BCE_FUNDO}
            style={styles.workspaceBgImage}
            resizeMode="cover"
            accessible={false}
          />
          <View style={styles.workspaceBgWash} pointerEvents="none" />

          <View nativeID="catalogo-estantes" style={styles.libraryFrame}>
            {/* Barra verde superior */}
            <View style={styles.topGreenBar}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.corredoresRow}
              >
                <Pressable
                  onPress={limparFiltros}
                  style={[
                    styles.corredorPill,
                    !modoBuscaAtivo && styles.corredorPillAtivo,
                  ]}
                >
                  <Text
                    style={[
                      styles.corredorPillTxt,
                      !modoBuscaAtivo && styles.corredorPillTxtAtivo,
                    ]}
                  >
                    Acervo Completo
                  </Text>
                </Pressable>
                {CORREDORES_BCE.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => {
                      limparFiltros();
                      setTimeout(() => rolarParaId(c.targetShelfId), 60);
                    }}
                    style={styles.corredorPill}
                  >
                    <View style={[styles.corredorDot, { backgroundColor: c.cor }]} />
                    <Text style={styles.corredorPillTxt}>{c.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {isDesktop ? (
                <View style={styles.statsBadgeRow}>
                  <Text style={styles.statsBadgeTxt}>
                    {cursos.length || 152} CURSOS ·{' '}
                    {totalDisciplinas > 0 ? totalDisciplinas.toLocaleString('pt-BR') : '22k+'} MATÉRIAS ·{' '}
                    {SEMESTRE_BUSCA_ATUAL}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Corpo em 2 colunas: Estantes Metálicas BCE (esq) + Buscador/Ficha (dir) */}
            <View style={[styles.columnsRow, !isDesktop && styles.columnsRowStack]}>
              {/* PAINEL LATERAL NO TOPO QUANDO MOBILE */}
              {!isDesktop ? (
                <View nativeID="catalogo-busca" style={styles.sidebarMobile}>
                  {painelLateralNode}
                </View>
              ) : null}

              {/* COLUNA ESQUERDA: ESTANTES METÁLICAS DA BCE */}
              <View style={[styles.shelvesCol, isDesktop && styles.shelvesColDesktop]}>
                {cursosReq.carregando && cursos.length === 0 ? (
                  <View style={styles.skeletonStack}>
                    <SkeletonBlock height={190} borderRadius={4} />
                    <SkeletonBlock height={250} borderRadius={4} />
                    <SkeletonBlock height={190} borderRadius={4} />
                  </View>
                ) : modoBuscaAtivo ? (
                  <View nativeID="catalogo-lista" style={styles.filteredWrap}>
                    <View style={styles.filteredHeader}>
                      <View>
                        <Text style={styles.filteredTitle}>Resultados na BCE</Text>
                        <Text style={styles.filteredSub}>
                          {tipoAcervo !== 'livros' ? `${cursosFiltrados.length} caixas de cursos` : ''}
                          {tipoAcervo === 'tudo' ? ' · ' : ''}
                          {tipoAcervo !== 'caixas' ? `${totalDisciplinas} livros de matérias` : ''}
                        </Text>
                      </View>
                      <CartoonButton
                        variant="dark"
                        appearance="outline"
                        size="sm"
                        onPress={limparFiltros}
                      >
                        Ver todas as estantes
                      </CartoonButton>
                    </View>

                    {/* Caixas de Cursos filtradas */}
                    {tipoAcervo !== 'livros' && cursosFiltrados.length > 0 ? (
                      <View style={styles.resultadoGrupo}>
                        <Text style={styles.grupoLabel}>
                          CAIXAS DE CURSOS ({cursosFiltrados.length})
                        </Text>
                        <View style={styles.gridCaixas}>
                          {cursosFiltrados.slice(0, 24).map((curso, idx) => (
                            <CaixaCursoBce
                              key={curso.id}
                              curso={curso}
                              tema={temaLivroPorIndice(idx)}
                              index={idx}
                              selecionado={selecionadoCursoCod === curso.codigo}
                              emPrateleira={false}
                              onPress={() => selecionarPreviewCurso(curso)}
                              onAbrirDireto={() => abrirCurso(curso)}
                              onHoverPreview={() => {
                                if (!itemFixado) definirHover({ tipo: 'curso', dados: curso });
                              }}
                            />
                          ))}
                        </View>
                      </View>
                    ) : null}

                    {/* Livros de Matérias filtrados */}
                    {tipoAcervo !== 'caixas' ? (
                      resultadoBusca.carregando && !resultadoBusca.dados ? (
                        <SkeletonBlock height={180} borderRadius={4} />
                      ) : resultadoBusca.erro && !resultadoBusca.dados ? (
                        <View style={styles.emptyBox}>
                          <Text style={styles.emptyTitle}>Erro ao consultar livros</Text>
                          <Text style={styles.emptyDesc}>{resultadoBusca.erro}</Text>
                          <CartoonButton
                            variant="primary"
                            size="sm"
                            onPress={() => setRetryKey((k) => k + 1)}
                          >
                            Tentar novamente
                          </CartoonButton>
                        </View>
                      ) : disciplinas.length === 0 ? (
                        <View style={styles.emptyBox}>
                          <Text style={styles.emptyTitle}>Nenhum livro encontrado</Text>
                          <Text style={styles.emptyDesc}>
                            Tente outro termo ou remova algum filtro no painel ao lado.
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.resultadoGrupo}>
                          <Text style={styles.grupoLabel}>
                            LIVROS DE MATÉRIAS ({totalDisciplinas})
                          </Text>
                          <View style={styles.gridLivros}>
                            {disciplinas.map((mat, idx) => (
                              <CardLivroMateria
                                key={mat.id}
                                materia={mat}
                                tema={temaLivroPorIndice(idx, 1)}
                                index={idx}
                                selecionado={selecionadoMateriaCod === mat.codigo_materia}
                                emPrateleira={false}
                                onPress={() => selecionarPreviewMateria(mat)}
                                onAbrirDireto={() => abrirMateria(mat)}
                                onHoverPreview={() => {
                                  if (!itemFixado) definirHover({ tipo: 'materia', dados: mat });
                                }}
                              />
                            ))}
                          </View>

                          {resultadoBusca.dados && resultadoBusca.dados.meta.total_pages > 1 ? (
                            <View style={styles.paginacaoRow}>
                              <CartoonButton
                                variant="dark"
                                appearance="outline"
                                size="sm"
                                disabled={pagina <= 1}
                                leftIcon={<ArrowLeft size={14} color={theme.colors.dark} strokeWidth={2.5} />}
                                onPress={() => {
                                  setPagina((p) => Math.max(1, p - 1));
                                  rolarParaId('catalogo-estantes');
                                }}
                              >
                                Anterior
                              </CartoonButton>
                              <Text style={styles.paginacaoTxt}>
                                {pagina} / {resultadoBusca.dados.meta.total_pages}
                              </Text>
                              <CartoonButton
                                variant="dark"
                                size="sm"
                                disabled={pagina >= resultadoBusca.dados.meta.total_pages}
                                rightIcon={<ArrowRight size={14} color={theme.colors.white} strokeWidth={2.5} />}
                                onPress={() => {
                                  setPagina((p) => p + 1);
                                  rolarParaId('catalogo-estantes');
                                }}
                              >
                                Próxima
                              </CartoonButton>
                            </View>
                          ) : null}
                        </View>
                      )
                    ) : null}
                  </View>
                ) : (
                  /* MODO ESTANTES INTERCALADAS DA BCE */
                  <View nativeID="catalogo-lista" style={styles.shelvesStack}>
                    <EstanteMateriasBce
                      nativeId="estante-top"
                      numero="01"
                      siglaPlaca="TOP"
                      titulo="MAIS PROCURADAS NA UNB"
                      subtitulo="Livros com mais turmas ofertadas neste semestre"
                      corPlaca={theme.colors.warning}
                      materias={materiasTop}
                      colorOffset={0}
                      selecionadoCodigo={selecionadoMateriaCod}
                      onSelectMateria={selecionarPreviewMateria}
                      onAbrirMateriaDireto={abrirMateria}
                      onHoverMateria={(mat) => {
                        if (!itemFixado) definirHover({ tipo: 'materia', dados: mat });
                      }}
                      onVerTodas={() => {
                        setTipoAcervo('livros');
                        setPagina(1);
                        setSidebarAberta(true);
                      }}
                    />

                    <View nativeID="catalogo-cursos">
                      <EstanteCursosBce
                        nativeId="estante-fcte"
                        numero="02"
                        siglaPlaca="FCTE"
                        titulo="CAIXAS DE CURSOS — GAMA (FCTE)"
                        subtitulo="Cada caixa contém o fluxograma completo do curso"
                        corPlaca={theme.colors.primary}
                        cursos={gruposCursos.fcte}
                        colorOffset={0}
                        selecionadoCodigo={selecionadoCursoCod}
                        onSelectCurso={selecionarPreviewCurso}
                        onAbrirCursoDireto={abrirCurso}
                        onHoverCurso={(curso) => {
                          if (!itemFixado) definirHover({ tipo: 'curso', dados: curso });
                        }}
                        onVerTodos={() => {
                          setTipoAcervo('caixas');
                          setCampusFiltro('FGA');
                          setSidebarAberta(true);
                        }}
                      />
                    </View>

                    <EstanteMateriasBce
                      nativeId="estante-exatas-mat"
                      numero="03"
                      siglaPlaca="EXA"
                      titulo="EXATAS & COMPUTAÇÃO"
                      subtitulo="CIC · MAT · IFD · EST · FCTE"
                      corPlaca={theme.colors.secondary}
                      materias={materiasExatas}
                      colorOffset={1}
                      selecionadoCodigo={selecionadoMateriaCod}
                      onSelectMateria={selecionarPreviewMateria}
                      onAbrirMateriaDireto={abrirMateria}
                      onHoverMateria={(mat) => {
                        if (!itemFixado) definirHover({ tipo: 'materia', dados: mat });
                      }}
                      onVerTodas={() => {
                        setTipoAcervo('livros');
                        setInputTermo('calculo');
                        setTermoBuscado('calculo');
                        setSidebarAberta(true);
                      }}
                    />

                    <EstanteCursosBce
                      nativeId="estante-exatas-cursos"
                      numero="04"
                      siglaPlaca="ENG"
                      titulo="ENGENHARIAS & EXATAS — DARCY"
                      subtitulo="Ciência da Computação, Engenharias, Física, Matemática..."
                      corPlaca={theme.colors.secondary}
                      cursos={gruposCursos.exatasEngDarcy}
                      colorOffset={2}
                      selecionadoCodigo={selecionadoCursoCod}
                      onSelectCurso={selecionarPreviewCurso}
                      onAbrirCursoDireto={abrirCurso}
                      onHoverCurso={(curso) => {
                        if (!itemFixado) definirHover({ tipo: 'curso', dados: curso });
                      }}
                      onVerTodos={() => {
                        setTipoAcervo('caixas');
                        setCampusFiltro('DARCY');
                        setSidebarAberta(true);
                      }}
                    />

                    <EstanteCursosBce
                      nativeId="estante-fce"
                      numero="05"
                      siglaPlaca="FCE"
                      titulo="SAÚDE — CEILÂNDIA (FCE)"
                      subtitulo="Fisioterapia, Farmácia, Enfermagem, Saúde Coletiva..."
                      corPlaca="#7C3AED"
                      cursos={gruposCursos.fce}
                      colorOffset={4}
                      selecionadoCodigo={selecionadoCursoCod}
                      onSelectCurso={selecionarPreviewCurso}
                      onAbrirCursoDireto={abrirCurso}
                      onHoverCurso={(curso) => {
                        if (!itemFixado) definirHover({ tipo: 'curso', dados: curso });
                      }}
                      onVerTodos={() => {
                        setTipoAcervo('caixas');
                        setCampusFiltro('FCE');
                        setSidebarAberta(true);
                      }}
                    />

                    <EstanteMateriasBce
                      nativeId="estante-humanas-mat"
                      numero="06"
                      siglaPlaca="HUM"
                      titulo="HUMANAS, DIREITO & SOCIAIS"
                      subtitulo="DIR · ECO · ADM · HIS · PSI · FAC"
                      corPlaca="#F27121"
                      materias={materiasHumanas}
                      colorOffset={5}
                      selecionadoCodigo={selecionadoMateriaCod}
                      onSelectMateria={selecionarPreviewMateria}
                      onAbrirMateriaDireto={abrirMateria}
                      onHoverMateria={(mat) => {
                        if (!itemFixado) definirHover({ tipo: 'materia', dados: mat });
                      }}
                      onVerTodas={() => {
                        setTipoAcervo('livros');
                        setInputTermo('direito');
                        setTermoBuscado('direito');
                        setSidebarAberta(true);
                      }}
                    />

                    <EstanteCursosBce
                      nativeId="estante-fup"
                      numero="07"
                      siglaPlaca="FUP"
                      titulo="PLANALTINA — FUP"
                      subtitulo="Ciências Naturais, Gestão Ambiental, Agronegócio..."
                      corPlaca={theme.colors.warning}
                      cursos={gruposCursos.fup}
                      colorOffset={1}
                      selecionadoCodigo={selecionadoCursoCod}
                      onSelectCurso={selecionarPreviewCurso}
                      onAbrirCursoDireto={abrirCurso}
                      onHoverCurso={(curso) => {
                        if (!itemFixado) definirHover({ tipo: 'curso', dados: curso });
                      }}
                      onVerTodos={() => {
                        setTipoAcervo('caixas');
                        setCampusFiltro('FUP');
                        setSidebarAberta(true);
                      }}
                    />

                    <EstanteCursosBce
                      nativeId="estante-artes-cursos"
                      numero="08"
                      siglaPlaca="ART"
                      titulo="ARTES, DIREITO & COMUNICAÇÃO"
                      subtitulo="Arquitetura, Design, Audiovisual, Jornalismo, Artes..."
                      corPlaca="#F24444"
                      cursos={gruposCursos.humanasArtesDarcy}
                      colorOffset={3}
                      selecionadoCodigo={selecionadoCursoCod}
                      onSelectCurso={selecionarPreviewCurso}
                      onAbrirCursoDireto={abrirCurso}
                      onHoverCurso={(curso) => {
                        if (!itemFixado) definirHover({ tipo: 'curso', dados: curso });
                      }}
                      onVerTodos={() => {
                        setTipoAcervo('caixas');
                        setCampusFiltro('DARCY');
                        setSidebarAberta(true);
                      }}
                    />
                  </View>
                )}
              </View>
            </View>
          </View>
          </View>

          <Footer
            onPressHowItWorks={onNavigateComoFunciona}
            onPressDonate={onNavigateComoAjudar}
          />
        </ScrollView>

        {/* DIV DIREITA: FAIXA RETRÁTIL NO FLUXO FLEX — ENCOLHE/EXPANDE A COLUNA ESQUERDA */}
        {isDesktop ? (
          <View
            nativeID="catalogo-busca"
            style={[
              styles.sidebarRailDesktop,
              { width: larguraSidebarDesktop },
              Platform.OS === 'web' && !reducedMotion
                ? ({
                    transitionProperty: 'width',
                    transitionDuration: '300ms',
                    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    willChange: 'width',
                  } as object)
                : null,
            ]}
          >
            <View style={styles.sidebarRailInner}>
              {/* Face Expandida */}
              <View
                style={[
                  styles.sidebarExpandedContainer,
                  sidebarAberta ? styles.faceVisivel : styles.faceExpandidaOculta,
                  Platform.OS === 'web' && !reducedMotion
                    ? ({
                        transitionProperty: 'opacity, transform',
                        transitionDuration: '240ms',
                        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                      } as object)
                    : null,
                ]}
                pointerEvents={sidebarAberta ? 'auto' : 'none'}
              >
                <View style={styles.sidebarExpandedTopBar}>
                  <Pressable
                    onPress={() => setSidebarAberta(false)}
                    accessibilityRole="button"
                    accessibilityLabel="Recolher busca do acervo"
                    style={({ pressed }) => [
                      styles.sidebarCollapseBtn,
                      pressed && styles.sidebarHandlePressed,
                    ]}
                  >
                    <ChevronRight size={18} color={theme.colors.dark} strokeWidth={2.7} />
                  </Pressable>
                  <Search size={14} color={theme.colors.dark} strokeWidth={2.6} />
                  <Text style={styles.sidebarExpandedTitle}>BUSCA DO ACERVO</Text>
                </View>

                <ScrollView
                  style={styles.sidebarScroll}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {painelLateralNode}
                </ScrollView>
              </View>

              {/* Face Colapsada */}
              <Pressable
                onPress={() => setSidebarAberta(true)}
                onHoverIn={() => setHoverStrip(true)}
                onHoverOut={() => setHoverStrip(false)}
                {...(Platform.OS === 'web'
                  ? ({
                      onMouseEnter: () => setHoverStrip(true),
                      onMouseLeave: () => setHoverStrip(false),
                    } as object)
                  : {})}
                accessibilityRole="button"
                accessibilityLabel="Expandir busca do acervo"
                accessibilityState={{ expanded: sidebarAberta }}
                pointerEvents={sidebarAberta ? 'none' : 'auto'}
                style={({ pressed }) => [
                  styles.sidebarCollapsedStrip,
                  hoverStrip && !sidebarAberta && styles.sidebarCollapsedStripHover,
                  sidebarAberta ? styles.faceColapsadaOculta : styles.faceVisivel,
                  pressed && styles.sidebarHandlePressed,
                  Platform.OS === 'web' && !reducedMotion
                    ? ({
                        transitionProperty: 'opacity, transform, background-color',
                        transitionDuration: '220ms',
                        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                      } as object)
                    : null,
                ]}
              >
                <View
                  style={[
                    styles.stripArrowBox,
                    hoverStrip && !reducedMotion && styles.stripArrowBoxHover,
                    Platform.OS === 'web' && !reducedMotion
                      ? ({
                          transitionProperty: 'transform',
                          transitionDuration: '180ms',
                          transitionTimingFunction: curvaCss.saida,
                        } as object)
                      : null,
                  ]}
                >
                  <ChevronLeft size={18} color={theme.colors.dark} strokeWidth={2.8} />
                </View>
                <Search size={16} color={theme.colors.dark} strokeWidth={2.5} />
                <Text
                  style={[
                    styles.stripVerticalLabel,
                    Platform.OS === 'web'
                      ? ({ writingMode: 'vertical-rl', textOrientation: 'mixed' } as object)
                      : null,
                  ]}
                >
                  BUSCAR NO ACERVO
                </Text>
                {filtrosAtivosCount > 0 ? (
                  <View style={styles.handleCountBadge}>
                    <Text style={styles.handleCountBadgeTxt}>{filtrosAtivosCount}</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3EFE4',
    ...(Platform.OS === 'web'
      ? ({ height: '100vh', overflow: 'hidden' } as object)
      : {}),
  },
  bodySplitRow: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
    minHeight: 0,
    zIndex: 1,
  },
  bodySplitCol: {
    flexDirection: 'column',
  },
  leftScrollCol: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
  scrollContent: {
    flexGrow: 1,
  },
  workspaceOuter: {
    position: 'relative',
    width: '100%',
    backgroundColor: '#FAF8F2',
  },
  workspaceBgImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    opacity: 0.08,
  },
  workspaceBgWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(250, 248, 242, 0.5)',
  },
  libraryFrame: {
    width: '100%',
    backgroundColor: 'transparent',
    zIndex: 2,
    ...(Platform.OS === 'web'
      ? ({ overflow: 'visible' } as object)
      : { overflow: 'hidden' }),
  },
  topGreenBar: {
    width: '100%',
    backgroundColor: theme.colors.background,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  corredoresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  corredorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  corredorPillAtivo: {
    backgroundColor: theme.colors.dark,
  },
  corredorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.dark,
  },
  corredorPillTxt: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  corredorPillTxtAtivo: {
    color: theme.colors.white,
  },
  statsBadgeRow: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexShrink: 0,
  },
  statsBadgeTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.warning,
    letterSpacing: 0.6,
  },
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  columnsRowStack: {
    flexDirection: 'column',
  },
  shelvesCol: {
    flex: 1,
    minWidth: 0,
    padding: 18,
  },
  shelvesColDesktop: {
    padding: 24,
  },
  navbarWrap: {
    width: '100%',
    zIndex: 999,
    ...(Platform.OS === 'web'
      ? ({ overflow: 'visible' } as object)
      : {}),
  },
  sidebarRailDesktop: {
    flexShrink: 0,
    alignSelf: 'stretch',
    minHeight: 0,
    zIndex: 50,
    backgroundColor: '#FAF7EE',
    borderLeftWidth: 2.5,
    borderLeftColor: theme.colors.dark,
    overflow: 'hidden',
  },
  sidebarRailInner: {
    flex: 1,
    position: 'relative',
    minHeight: 0,
  },
  faceVisivel: {
    opacity: 1,
    transform: [{ translateX: 0 }],
  },
  faceColapsadaOculta: {
    opacity: 0,
    transform: [{ translateX: -8 }],
  },
  faceExpandidaOculta: {
    opacity: 0,
    transform: [{ translateX: 16 }],
  },
  sidebarCollapsedStrip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: SIDEBAR_FECHADA_W,
    alignItems: 'center',
    paddingTop: 14,
    gap: 16,
    backgroundColor: '#FAF7EE',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  sidebarCollapsedStripHover: {
    backgroundColor: '#F3EBD8',
  },
  stripArrowBox: {
    width: 34,
    height: 34,
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripArrowBoxHover: {
    transform: [{ translateX: -2 }],
  },
  stripVerticalLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 1.4,
  },
  sidebarExpandedContainer: {
    flex: 1,
    width: SIDEBAR_ABERTA_W,
    minHeight: 0,
    backgroundColor: '#FAF7EE',
  },
  sidebarExpandedTopBar: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    backgroundColor: theme.colors.warning,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  sidebarCollapseBtn: {
    width: 34,
    height: 34,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  sidebarExpandedTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  sidebarScroll: {
    flex: 1,
    minHeight: 0,
  },
  sidebarHandlePressed: {
    opacity: 0.85,
  },
  handleCountBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  handleCountBadgeTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  sidebarMobile: {
    width: '100%',
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    backgroundColor: '#FAF7EE',
  },
  skeletonStack: {
    gap: 24,
  },
  shelvesStack: {
    gap: 34,
  },
  filteredWrap: {
    gap: 22,
  },
  filteredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(31,31,31,0.14)',
  },
  filteredTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  filteredSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  resultadoGrupo: {
    gap: 12,
  },
  grupoLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#4B5563',
    letterSpacing: 0.7,
  },
  gridCaixas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  gridLivros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  emptyBox: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: '#4B5563',
    textAlign: 'center',
  },
  paginacaoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 10,
  },
  paginacaoTxt: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
});
