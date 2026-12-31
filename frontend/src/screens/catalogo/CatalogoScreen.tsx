import React, { useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { Footer } from '../../components/Footer';
import { GraphPaperBackground } from '../../components/GraphPaperBackground';
import { Navbar } from '../../components/Navbar';
import { ScrollRevealView } from '../../components/ScrollRevealView';
import { SeletorDepartamento } from '../../components/SeletorDepartamento';
import { SkeletonBlock } from '../../components/SkeletonLoader';
import {
  OPCOES_CARGA_HORARIA,
  OPCOES_NIVEL_ENSINO,
  SEMESTRE_BUSCA_ATUAL,
} from '../../constants/filtrosBusca';
import { theme } from '../../constants/theme';
import { useScrollToPendingSection } from '../../hooks/useScrollToPendingSection';
import { useConsulta } from '../../hooks/useConsulta';
import { buscarGeral, listarDepartamentos } from '../../services/api';
import {
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
} from '../../utils/formatadorTexto';
import { estiloNivelEnsino, nivelDaApi, type NivelEnsino } from '../../utils/nivelEnsino';

export interface CatalogoScreenProps {
  onVoltarHome: () => void;
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onNavigateGrade?: () => void;
  onNavigateComoFunciona?: () => void;
  onNavigateComoAjudar?: () => void;
  onNavigateLogin?: () => void;
  onNavigateCadastro?: () => void;
}

type CampusFiltro = 'TODOS' | 'DARCY' | 'FGA' | 'FCE' | 'FUP';

const OPCOES_CAMPUS: { id: CampusFiltro; label: string; tokens: string[] }[] = [
  { id: 'TODOS', label: 'Todos os Campi', tokens: [] },
  { id: 'DARCY', label: 'Darcy Ribeiro', tokens: ['DARCY', 'CIC', 'MAT', 'IF', 'IQ', 'FT', 'EST', 'ECON', 'ADM', 'DIR'] },
  { id: 'FGA', label: 'Gama (FGA)', tokens: ['FGA', 'GAMA'] },
  { id: 'FCE', label: 'Ceilândia (FCE)', tokens: ['FCE', 'CEILANDIA', 'CEILÂNDIA'] },
  { id: 'FUP', label: 'Planaltina (FUP)', tokens: ['FUP', 'FAL', 'PLANALTINA'] },
];

export function CatalogoScreen({
  onVoltarHome,
  onSelectMateria,
  onNavigateGrade,
  onNavigateComoFunciona,
  onNavigateComoAjudar,
  onNavigateLogin,
  onNavigateCadastro,
}: CatalogoScreenProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const isDesktop = width >= 900;

  const [inputTermo, setInputTermo] = useState('');
  const [termoBuscado, setTermoBuscado] = useState('');
  const [campusFiltro, setCampusFiltro] = useState<CampusFiltro>('TODOS');
  const [departamentoId, setDepartamentoId] = useState<string | null>(null);
  const [nivelEnsino, setNivelEnsino] = useState<string | null>(null);
  const [cargaHoraria, setCargaHoraria] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [mostrarFiltrosExtras, setMostrarFiltrosExtras] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  useScrollToPendingSection();

  const departamentos = useConsulta((sinal) => listarDepartamentos(sinal), []);

  const departamentosFiltrados = useMemo(() => {
    const lista = departamentos.dados ?? [];
    if (campusFiltro === 'TODOS') return lista;
    const config = OPCOES_CAMPUS.find((c) => c.id === campusFiltro);
    if (!config) return lista;
    if (campusFiltro === 'DARCY') {
      const outrosTokens = ['FGA', 'GAMA', 'FCE', 'CEILANDIA', 'CEILÂNDIA', 'FUP', 'FAL', 'PLANALTINA'];
      return lista.filter((d) => {
        const alvo = `${d.codigo} ${d.nome}`.toUpperCase();
        return !outrosTokens.some((tok) => alvo.includes(tok));
      });
    }
    return lista.filter((d) => {
      const alvo = `${d.codigo} ${d.nome}`.toUpperCase();
      return config.tokens.some((tok) => alvo.includes(tok));
    });
  }, [departamentos.dados, campusFiltro]);

  const resultado = useConsulta(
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

  const dados = resultado.dados;
  const disciplinas = dados?.disciplinas ?? [];
  const totalDisciplinas = dados?.resumo.total_disciplinas ?? 0;

  const filtrosAtivosCount =
    (campusFiltro !== 'TODOS' ? 1 : 0) +
    (departamentoId !== null ? 1 : 0) +
    (nivelEnsino !== null ? 1 : 0) +
    (cargaHoraria !== null ? 1 : 0);

  const executarBusca = () => {
    setTermoBuscado(inputTermo.trim());
    setPagina(1);
  };

  const limparFiltros = () => {
    setInputTermo('');
    setTermoBuscado('');
    setCampusFiltro('TODOS');
    setDepartamentoId(null);
    setNivelEnsino(null);
    setCargaHoraria(null);
    setPagina(1);
  };

  const mudarPagina = (novaPagina: number) => {
    setPagina(novaPagina);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const selecionarCampus = (campus: CampusFiltro) => {
    setCampusFiltro(campus);
    setDepartamentoId(null);
    setPagina(1);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <CartoonAnimationStyles />
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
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

        <View style={[styles.bgWrap, isMobile && styles.bgWrapMobile]}>
          <GraphPaperBackground patternId="catalogo-grid" animate={false} />

          <View style={styles.container}>
            {/* Cabeçalho */}
            <ScrollRevealView style={styles.headerBlock}>
              <View style={styles.topBadges}>
                <View style={styles.catBadge}>
                  <BookOpen size={12} color={theme.colors.white} strokeWidth={2.5} />
                  <Text style={styles.catBadgeText}>CATÁLOGO GERAL</Text>
                </View>
                <View style={styles.semestrePill}>
                  <Calendar size={12} color={theme.colors.secondary} strokeWidth={2.5} />
                  <Text style={styles.semestrePillText}>{SEMESTRE_BUSCA_ATUAL}</Text>
                </View>
              </View>

              <Text style={[styles.title, isMobile && styles.titleMobile]}>
                Explore todas as <Text style={styles.titleAccent}>disciplinas</Text> da UnB
              </Text>
              <Text style={styles.subtitle}>
                {resultado.carregando && !dados
                  ? 'Carregando disciplinas oficiais...'
                  : `${totalDisciplinas} disciplinas catalogadas com ementa, créditos, carga horária e turmas.`}
              </Text>
            </ScrollRevealView>

            {/* Barra de busca + filtros */}
            <View nativeID="catalogo-busca" style={styles.searchPanel}>
              <View style={styles.searchInputRow}>
                <Search size={18} color={theme.colors.dark} strokeWidth={2.4} />
                <TextInput
                  value={inputTermo}
                  onChangeText={setInputTermo}
                  onSubmitEditing={executarBusca}
                  placeholder="Filtrar por código (ex.: CIC0004) ou nome da disciplina..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.searchInput}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                />
                {inputTermo.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      setInputTermo('');
                      setTermoBuscado('');
                      setPagina(1);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Limpar busca"
                    style={styles.clearIconBtn}
                  >
                    <X size={16} color="#6B7280" strokeWidth={2.5} />
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={executarBusca}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.searchBtn, pressed && styles.btnPress]}
                >
                  <Text style={styles.searchBtnText}>Buscar</Text>
                </Pressable>
              </View>

              {/* Linha de Campus + toggle de filtros extras */}
              <View style={styles.filterBarRow}>
                <View style={styles.chipsWrap}>
                  {OPCOES_CAMPUS.map((campus) => {
                    const ativo = campusFiltro === campus.id;
                    return (
                      <Pressable
                        key={campus.id}
                        onPress={() => selecionarCampus(campus.id)}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.chip,
                          ativo && styles.chipAtivo,
                          pressed && styles.btnPress,
                        ]}
                      >
                        <Text style={[styles.chipText, ativo && styles.chipTextAtivo]}>
                          {campus.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Pressable
                  onPress={() => setMostrarFiltrosExtras((v) => !v)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.filtrosToggle, pressed && styles.btnPress]}
                >
                  <SlidersHorizontal size={13} color={theme.colors.dark} strokeWidth={2.3} />
                  <Text style={styles.filtrosToggleText}>
                    {mostrarFiltrosExtras ? 'Ocultar filtros' : 'Mais filtros'}
                  </Text>
                  {filtrosAtivosCount > 0 ? (
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>{filtrosAtivosCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>

              {mostrarFiltrosExtras ? (
                <View style={styles.extrasPanel}>
                  <View style={styles.extraBlock}>
                    <Text style={styles.extraLabel}>DEPARTAMENTO</Text>
                    <SeletorDepartamento
                      departamentos={departamentosFiltrados}
                      selecionadoId={departamentoId}
                      onSelecionar={(id) => {
                        setDepartamentoId(id);
                        setPagina(1);
                      }}
                      carregando={departamentos.carregando}
                      erro={departamentos.erro}
                    />
                  </View>

                  <View style={styles.extraBlock}>
                    <Text style={styles.extraLabel}>NÍVEL DE ENSINO</Text>
                    <View style={styles.chipsWrap}>
                      {OPCOES_NIVEL_ENSINO.map((opcao) => {
                        const ativo = nivelEnsino === opcao.slug;
                        return (
                          <Pressable
                            key={opcao.slug ?? 'todos'}
                            onPress={() => {
                              setNivelEnsino(ativo && opcao.slug !== null ? null : opcao.slug);
                              setPagina(1);
                            }}
                            style={[styles.chip, ativo && styles.chipAtivo]}
                          >
                            <Text style={[styles.chipText, ativo && styles.chipTextAtivo]}>
                              {opcao.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.extraBlock}>
                    <Text style={styles.extraLabel}>CARGA HORÁRIA</Text>
                    <View style={styles.chipsWrap}>
                      {OPCOES_CARGA_HORARIA.map((opcao) => {
                        const ativo = cargaHoraria === opcao.valor;
                        return (
                          <Pressable
                            key={opcao.valor ?? 'todas'}
                            onPress={() => {
                              setCargaHoraria(ativo && opcao.valor !== null ? null : opcao.valor);
                              setPagina(1);
                            }}
                            style={[styles.chip, ativo && styles.chipPurpleAtivo]}
                          >
                            <Text style={[styles.chipText, ativo && styles.chipTextAtivo]}>
                              {opcao.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  {filtrosAtivosCount > 0 ? (
                    <View style={styles.limparBtnWrap}>
                      <CartoonButton
                        variant="danger"
                        appearance="soft"
                        size="sm"
                        uppercase={false}
                        leftIcon={<X size={13} color="#991B1B" strokeWidth={2.5} />}
                        onPress={limparFiltros}
                      >
                        Limpar todos os filtros
                      </CartoonButton>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* Listagem de disciplinas */}
            <View nativeID="catalogo-lista">
            {resultado.carregando && !dados ? (
              <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <View
                    key={idx}
                    style={[styles.cardSkeleton, isDesktop && styles.cardColDesktop]}
                  >
                    <SkeletonBlock width={90} height={24} borderRadius={2} />
                    <SkeletonBlock width="85%" height={18} borderRadius={2} />
                    <SkeletonBlock width="60%" height={13} borderRadius={2} />
                    <SkeletonBlock width="100%" height={34} borderRadius={2} />
                  </View>
                ))}
              </View>
            ) : resultado.erro && !dados ? (
              <View style={styles.feedbackCard}>
                <Text style={styles.feedbackTitle}>Erro ao carregar o catálogo</Text>
                <Text style={styles.feedbackDesc}>{resultado.erro}</Text>
                <CartoonButton
                  variant="primary"
                  size="md"
                  onPress={() => setRetryKey((k) => k + 1)}
                >
                  Tentar novamente
                </CartoonButton>
              </View>
            ) : disciplinas.length === 0 ? (
              <View style={styles.feedbackCard}>
                <Text style={styles.feedbackTitle}>Nenhuma disciplina encontrada</Text>
                <Text style={styles.feedbackDesc}>
                  Tente ajustar o texto da busca ou remover alguns filtros ativos.
                </Text>
                <CartoonButton
                  variant="primary"
                  size="md"
                  onPress={limparFiltros}
                >
                  Limpar filtros
                </CartoonButton>
              </View>
            ) : (
              <>
                <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
                  {disciplinas.map((mat, idx) => {
                    const nivelVisual = estiloNivelEnsino(mat.nivel_de_ensino, mat.nome);
                    return (
                      <ScrollRevealView
                        key={`${mat.codigo_materia}-${mat.nivel_de_ensino ?? idx}`}
                        index={idx % 6}
                        style={isDesktop ? styles.cardColDesktop : styles.cardColFull}
                      >
                        <Pressable
                          onPress={() =>
                            onSelectMateria(
                              mat.codigo_materia,
                              nivelDaApi(mat.nivel_de_ensino) ?? undefined,
                            )
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Abrir disciplina ${mat.codigo_materia}`}
                          style={({ pressed }) => [
                            styles.materiaCard,
                            pressed && styles.btnPress,
                          ]}
                        >
                          <View style={styles.cardTopRow}>
                            <View
                              style={[
                                styles.codePill,
                                { backgroundColor: nivelVisual.corSolida },
                              ]}
                            >
                              <Text style={styles.codePillText}>{mat.codigo_materia}</Text>
                            </View>
                            <View
                              style={[
                                styles.levelPill,
                                {
                                  backgroundColor: nivelVisual.bg,
                                  borderColor: nivelVisual.borda,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.levelPillText,
                                  { color: nivelVisual.corTexto },
                                ]}
                              >
                                {nivelVisual.rotulo}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.cardTitle} numberOfLines={2}>
                            {formatarNomeProfessor(mat.nome)}
                          </Text>

                          {mat.departamento ? (
                            <Text style={styles.cardDept} numberOfLines={1}>
                              {`${formatarNomeDepartamentoLimpo(mat.departamento.nome)} (${mat.departamento.codigo})`}
                            </Text>
                          ) : null}

                          {mat.ementa ? (
                            <Text style={styles.cardEmenta} numberOfLines={2}>
                              {mat.ementa}
                            </Text>
                          ) : null}

                          <View style={styles.cardFooter}>
                            <View style={styles.metaPillsRow}>
                              {typeof mat.creditos === 'number' && mat.creditos > 0 ? (
                                <View style={styles.metaPill}>
                                  <Text style={styles.metaPillText}>{`${mat.creditos} cr`}</Text>
                                </View>
                              ) : null}
                              {typeof mat.carga_horaria === 'number' && mat.carga_horaria > 0 ? (
                                <View style={styles.metaPill}>
                                  <Text style={styles.metaPillText}>{`${mat.carga_horaria}h`}</Text>
                                </View>
                              ) : null}
                              {typeof mat.total_turmas === 'number' && mat.total_turmas > 0 ? (
                                <View style={[styles.metaPill, styles.metaPillTurmas]}>
                                  <Text style={[styles.metaPillText, { color: '#5B21B6' }]}>
                                    {`${mat.total_turmas} ${mat.total_turmas === 1 ? 'turma' : 'turmas'}`}
                                  </Text>
                                </View>
                              ) : null}
                            </View>

                            <View style={styles.verLink}>
                              <Text style={styles.verLinkText}>Abrir</Text>
                              <ArrowRight size={13} color={theme.colors.secondary} strokeWidth={2.6} />
                            </View>
                          </View>
                        </Pressable>
                      </ScrollRevealView>
                    );
                  })}
                </View>

                {dados && dados.meta.total_pages > 1 ? (
                  <View style={styles.paginacaoRow}>
                    <CartoonButton
                      variant="white"
                      appearance="outline"
                      size="sm"
                      uppercase={false}
                      disabled={dados.meta.page <= 1}
                      leftIcon={<ArrowLeft size={14} color={theme.colors.dark} strokeWidth={2.4} />}
                      onPress={() => mudarPagina(dados.meta.page - 1)}
                    >
                      Anterior
                    </CartoonButton>
                    <Text style={styles.paginacaoInfo}>
                      {`Página ${dados.meta.page} de ${dados.meta.total_pages}`}
                    </Text>
                    <CartoonButton
                      variant="white"
                      appearance="outline"
                      size="sm"
                      uppercase={false}
                      disabled={dados.meta.page >= dados.meta.total_pages}
                      rightIcon={<ArrowRight size={14} color={theme.colors.dark} strokeWidth={2.4} />}
                      onPress={() => mudarPagina(dados.meta.page + 1)}
                    >
                      Próxima
                    </CartoonButton>
                  </View>
                ) : null}
              </>
            )}
            </View>
          </View>
        </View>

        <Footer
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={onNavigateComoAjudar}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  bgWrap: {
    position: 'relative',
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingTop: 36,
    paddingBottom: 68,
    overflow: 'hidden',
    backgroundColor: '#FAF9F5',
    ...(Platform.OS === 'web' ? ({ minHeight: '78vh' } as object) : {}),
  },
  bgWrapMobile: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 48,
  },
  container: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    zIndex: 2,
    gap: 20,
  },
  headerBlock: {
    gap: 10,
  },
  topBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  catBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.8,
  },
  semestrePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  semestrePillText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.6,
  },
  titleMobile: {
    fontSize: 25,
    lineHeight: 32,
  },
  titleAccent: {
    color: theme.colors.secondary,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
    lineHeight: 20,
  },
  searchPanel: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    padding: 14,
    gap: 12,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
    color: theme.colors.dark,
    padding: 0,
    margin: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  clearIconBtn: {
    padding: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  searchBtn: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  searchBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  btnPress: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  filterBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  chipAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  chipPurpleAtivo: {
    backgroundColor: '#7C3AED',
  },
  chipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  chipTextAtivo: {
    color: theme.colors.white,
  },
  filtrosToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  filtrosToggleText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  countBadge: {
    minWidth: 17,
    height: 17,
    borderRadius: 2,
    backgroundColor: theme.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
  },
  extrasPanel: {
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    gap: 12,
  },
  extraBlock: {
    gap: 6,
  },
  extraLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#4B5563',
    letterSpacing: 0.7,
  },
  limparBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  limparBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#DC2626',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  gridDesktop: {
    justifyContent: 'space-between',
  },
  cardColDesktop: {
    width: '49%',
  },
  cardColFull: {
    width: '100%',
  },
  cardSkeleton: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 16,
    gap: 10,
  },
  materiaCard: {
    flex: 1,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    padding: 16,
    gap: 8,
    minHeight: 168,
    justifyContent: 'space-between',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          boxShadow: '3px 3px 0px #1F1F1F',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '160ms',
        } as object)
      : {}),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  codePill: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
  },
  codePillText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.5,
  },
  levelPill: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  levelPillText: {
    fontSize: 9.5,
    fontWeight: '900',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 21,
  },
  cardDept: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  cardEmenta: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    lineHeight: 17,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 10,
    marginTop: 4,
  },
  metaPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  metaPill: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  metaPillTurmas: {
    backgroundColor: '#F5F0FF',
    borderColor: '#C4B5FD',
  },
  metaPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#374151',
  },
  verLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verLinkText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  feedbackCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  feedbackTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  feedbackDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  actionBtn: {
    marginTop: 6,
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  paginacaoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingTop: 8,
  },
  paginacaoBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 7,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F', cursor: 'pointer' } as object)
      : {}),
  },
  paginacaoBtnDisabled: {
    opacity: 0.45,
  },
  paginacaoBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  paginacaoInfo: {
    fontSize: 12,
    fontWeight: '800',
    color: '#374151',
  },
  limparBtnWrap: {
    alignSelf: 'flex-start',
  },
});
