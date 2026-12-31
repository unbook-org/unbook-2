import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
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
  GraduationCap,
  Layers,
  Mail,
  Search,
  SlidersHorizontal,
  Users,
  X,
  Zap,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { Footer } from '../../components/Footer';
import { GraphPaperBackground } from '../../components/GraphPaperBackground';
import { Navbar } from '../../components/Navbar';
import { SkeletonBlock } from '../../components/SkeletonLoader';
import {
  SEMESTRE_BUSCA_ATUAL,
  getCategoryColors,
  rotuloNivelFiltro,
  type FiltrosBuscaAvancados,
  type SearchTab,
} from '../../constants/filtrosBusca';
import { curva } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import {
  buscarGeral,
  listarDepartamentos,
  type AutocompleteTurmaItem,
} from '../../services/api';
import {
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
  obterIniciaisDocente,
} from '../../utils/formatadorTexto';
import { estiloNivelEnsino, nivelDaApi, type NivelEnsino } from '../../utils/nivelEnsino';
import {
  ItemMateriaCard,
  ItemProfessorCard,
  ItemTurmaCard,
  PainelFiltrosBusca,
  mesclarResultadosInteligentes,
} from './componentes';

export interface BuscaScreenProps {
  filtrosIniciais: FiltrosBuscaAvancados;
  onAtualizarUrl?: (filtros: FiltrosBuscaAvancados) => void;
  onVoltarHome: () => void;
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onSelectTurma: (turma: AutocompleteTurmaItem) => void;
  onSelectProfessor: (identifier: string, origemNome?: string) => void;
  onNavigateGrade?: () => void;
  onNavigateComoFunciona?: () => void;
  onNavigateComoAjudar?: () => void;
  onNavigateLogin?: () => void;
  onNavigateCadastro?: () => void;
}

const ABAS_RESULTADO: { tab: SearchTab; label: string }[] = [
  { tab: 'todos', label: 'Todos' },
  { tab: 'disciplinas', label: 'Disciplinas' },
  { tab: 'turmas', label: 'Turmas' },
  { tab: 'docentes', label: 'Docentes' },
];

export function BuscaScreen({
  filtrosIniciais,
  onAtualizarUrl,
  onVoltarHome,
  onSelectMateria,
  onSelectTurma,
  onSelectProfessor,
  onNavigateGrade,
  onNavigateComoFunciona,
  onNavigateComoAjudar,
  onNavigateLogin,
  onNavigateCadastro,
}: BuscaScreenProps) {
  const { width } = useWindowDimensions();
  const { usuario } = useAuth();
  const reducedMotion = useReducedMotion();
  const isMobile = width < 640;
  const isDesktop = width >= 960;

  const [inputTermo, setInputTermo] = useState(filtrosIniciais.termo);
  const [termoBuscado, setTermoBuscado] = useState(filtrosIniciais.termo);
  const [activeTab, setActiveTab] = useState<SearchTab>(filtrosIniciais.tab || 'todos');
  const [departamentoId, setDepartamentoId] = useState<string | null>(
    filtrosIniciais.departamentoId,
  );
  const [nivelEnsino, setNivelEnsino] = useState<string | null>(filtrosIniciais.nivel);
  const [cargaHoraria, setCargaHoraria] = useState<string | null>(filtrosIniciais.cargaHoraria);
  const [cursoSelecionado, setCursoSelecionado] = useState(
    filtrosIniciais.cursoNome || usuario?.curso_nome || '',
  );
  const [pagina, setPagina] = useState(1);
  const [showFilterTray, setShowFilterTray] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [profImgError, setProfImgError] = useState(false);
  const [entradaAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (reducedMotion) {
      entradaAnim.setValue(1);
      return;
    }
    entradaAnim.setValue(0);
    Animated.timing(entradaAnim, {
      toValue: 1,
      duration: 240,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [entradaAnim, reducedMotion]);

  // Mantém URL sincronizada quando filtros ou termo mudam
  useEffect(() => {
    onAtualizarUrl?.({
      termo: termoBuscado,
      tab: activeTab,
      departamentoId,
      nivel: nivelEnsino,
      cargaHoraria,
      cursoNome: cursoSelecionado,
    });
  }, [
    termoBuscado,
    activeTab,
    departamentoId,
    nivelEnsino,
    cargaHoraria,
    cursoSelecionado,
    onAtualizarUrl,
  ]);

  const departamentos = useConsulta((sinal) => listarDepartamentos(sinal), []);
  const resultado = useConsulta(
    (sinal) =>
      buscarGeral(
        {
          termo: termoBuscado,
          tipo: activeTab,
          departamentoId,
          nivel: nivelEnsino,
          cargaHoraria,
          page: pagina,
          pageSize: 12,
        },
        sinal,
      ),
    [termoBuscado, activeTab, departamentoId, nivelEnsino, cargaHoraria, pagina, retryKey],
  );

  const dados = resultado.dados;
  const resumo = dados?.resumo;
  const categoryColors = getCategoryColors(activeTab);

  const filtrosAtivosCount =
    (departamentoId !== null ? 1 : 0) +
    (nivelEnsino !== null ? 1 : 0) +
    (cargaHoraria !== null ? 1 : 0) +
    (cursoSelecionado.trim().length > 0 ? 1 : 0);

  const deptoSelecionado = departamentos.dados?.find((d) => d.id === departamentoId);

  const executarBusca = () => {
    setTermoBuscado(inputTermo.trim());
    setPagina(1);
  };

  const limparFiltros = () => {
    setDepartamentoId(null);
    setNivelEnsino(null);
    setCargaHoraria(null);
    setCursoSelecionado('');
    setPagina(1);
  };

  const trocarAba = (novaAba: SearchTab) => {
    setActiveTab(novaAba);
    setPagina(1);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const mudarPagina = (novaPagina: number) => {
    setPagina(novaPagina);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const contagemPorAba = (tab: SearchTab): number | null => {
    if (!resumo) return null;
    if (tab === 'todos') return resumo.total_geral;
    if (tab === 'disciplinas') return resumo.total_disciplinas;
    if (tab === 'turmas') return resumo.total_turmas;
    if (tab === 'docentes') return resumo.total_docentes;
    return null;
  };

  const renderDestaqueSidebar = () => {
    const intencao = dados?.intencao ?? resumo?.intencao ?? 'geral';
    const destaqueProf = resumo?.destaque_professor;
    const destaque = resumo?.destaque_materia;
    const nivelVisual = destaque
      ? estiloNivelEnsino(destaque.nivel_de_ensino, destaque.nome)
      : null;

    return (
      <View style={styles.sidebarCard}>
        <View style={styles.sidebarTopRow}>
          <View style={styles.sidebarBadge}>
            <Text style={styles.sidebarBadgeText}>RESUMO DO TERMO</Text>
          </View>
          <View style={styles.sidebarSemestre}>
            <Calendar size={11} color={theme.colors.secondary} strokeWidth={2.5} />
            <Text style={styles.sidebarSemestreText}>{SEMESTRE_BUSCA_ATUAL}</Text>
          </View>
        </View>

        {/* Contagens gerais */}
        <View style={styles.statsGrid}>
          <Pressable
            onPress={() => trocarAba('disciplinas')}
            style={[styles.statBox, styles.statBoxGreen]}
          >
            <BookOpen size={14} color="#065F46" strokeWidth={2.3} />
            <Text style={styles.statValue}>
              {resultado.carregando && !resumo ? '—' : (resumo?.total_disciplinas ?? 0)}
            </Text>
            <Text style={styles.statLabel}>Disciplinas</Text>
          </Pressable>

          <Pressable
            onPress={() => trocarAba('turmas')}
            style={[styles.statBox, styles.statBoxPurple]}
          >
            <Layers size={14} color="#5B21B6" strokeWidth={2.3} />
            <Text style={styles.statValue}>
              {resultado.carregando && !resumo ? '—' : (resumo?.total_turmas ?? 0)}
            </Text>
            <Text style={styles.statLabel}>Turmas</Text>
          </Pressable>

          <Pressable
            onPress={() => trocarAba('docentes')}
            style={[styles.statBox, styles.statBoxBlue]}
          >
            <Users size={14} color="#1E40AF" strokeWidth={2.3} />
            <Text style={styles.statValue}>
              {resultado.carregando && !resumo ? '—' : (resumo?.total_docentes ?? 0)}
            </Text>
            <Text style={styles.statLabel}>Docentes</Text>
          </Pressable>
        </View>

        {/* Destaque principal (Docente quando intenção for docente, senão Matéria) */}
        {intencao === 'docente' && destaqueProf ? (
          <View style={styles.destaqueBox}>
            <View style={styles.destaqueHeader}>
              <View style={styles.destaqueProfBadge}>
                <Text style={styles.destaqueCodeText}>DOCENTE</Text>
              </View>
              <Text style={styles.destaqueTag}>DESTAQUE</Text>
            </View>
            <View style={styles.destaqueProfRow}>
              <View style={styles.destaqueProfAvatar}>
                {destaqueProf.url_foto && !profImgError ? (
                  <Image
                    source={{ uri: destaqueProf.url_foto }}
                    style={styles.destaqueProfAvatarImg}
                    resizeMode="cover"
                    onError={() => setProfImgError(true)}
                  />
                ) : (
                  <Text style={styles.destaqueProfInitials}>
                    {obterIniciaisDocente(destaqueProf.nome_completo)}
                  </Text>
                )}
              </View>
              <View style={styles.destaqueProfInfo}>
                <Text style={styles.destaqueNome}>
                  {formatarNomeProfessor(destaqueProf.nome_completo)}
                </Text>
                {destaqueProf.departamento ? (
                  <Text style={styles.destaqueDepto}>
                    {`${formatarNomeDepartamentoLimpo(destaqueProf.departamento.nome)} (${destaqueProf.departamento.codigo})`}
                  </Text>
                ) : null}
              </View>
            </View>
            <View style={styles.destaquePills}>
              {destaqueProf.total_turmas > 0 ? (
                <View style={styles.infoPill}>
                  <Text style={styles.infoPillText}>
                    {`${destaqueProf.total_turmas} ${destaqueProf.total_turmas === 1 ? 'turma' : 'turmas'}`}
                  </Text>
                </View>
              ) : null}
              {destaqueProf.titulo_academico ? (
                <View style={styles.infoPill}>
                  <Text style={styles.infoPillText}>{destaqueProf.titulo_academico}</Text>
                </View>
              ) : null}
            </View>
            {destaqueProf.email_institucional ? (
              <View style={styles.destaqueEmailRow}>
                <Mail size={12} color="#6B7280" strokeWidth={2.2} />
                <Text style={styles.destaqueDepto} numberOfLines={1}>
                  {destaqueProf.email_institucional}
                </Text>
              </View>
            ) : null}
            <CartoonButton
              variant="primary"
              size="sm"
              fullWidth
              uppercase={false}
              showSlideArrow
              onPress={() =>
                onSelectProfessor(destaqueProf.slug || destaqueProf.id, 'busca')
              }
            >
              Abrir perfil do docente
            </CartoonButton>
          </View>
        ) : destaque && nivelVisual ? (
          <View style={styles.destaqueBox}>
            <View style={styles.destaqueHeader}>
              <View style={[styles.destaqueCode, { backgroundColor: nivelVisual.corSolida }]}>
                <Text style={styles.destaqueCodeText}>{destaque.codigo_materia}</Text>
              </View>
              <Text style={styles.destaqueTag}>DESTAQUE</Text>
            </View>
            <Text style={styles.destaqueNome}>
              {formatarNomeProfessor(destaque.nome)}
            </Text>
            {destaque.departamento ? (
              <Text style={styles.destaqueDepto}>
                {`${formatarNomeDepartamentoLimpo(destaque.departamento.nome)} (${destaque.departamento.codigo})`}
              </Text>
            ) : null}
            <View style={styles.destaquePills}>
              <View
                style={[
                  styles.infoPill,
                  { backgroundColor: nivelVisual.bg, borderColor: nivelVisual.borda },
                ]}
              >
                <Text style={[styles.infoPillText, { color: nivelVisual.corTexto }]}>
                  {nivelVisual.rotulo}
                </Text>
              </View>
              {typeof destaque.creditos === 'number' && destaque.creditos > 0 ? (
                <View style={styles.infoPill}>
                  <Text style={styles.infoPillText}>{`${destaque.creditos} créditos`}</Text>
                </View>
              ) : null}
              {typeof destaque.carga_horaria === 'number' && destaque.carga_horaria > 0 ? (
                <View style={styles.infoPill}>
                  <Text style={styles.infoPillText}>{`${destaque.carga_horaria}h`}</Text>
                </View>
              ) : null}
            </View>
            {destaque.ementa ? (
              <Text style={styles.destaqueEmenta} numberOfLines={4}>
                {destaque.ementa}
              </Text>
            ) : null}
            <CartoonButton
              variant="secondary"
              size="sm"
              fullWidth
              uppercase={false}
              showSlideArrow
              onPress={() =>
                onSelectMateria(
                  destaque.codigo_materia,
                  nivelDaApi(destaque.nivel_de_ensino) ?? undefined,
                )
              }
            >
              Abrir página da matéria
            </CartoonButton>
          </View>
        ) : null}

        {/* Departamentos relacionados */}
        {resumo && resumo.departamentos_relacionados.length > 0 ? (
          <View style={styles.sidebarSection}>
            <Text style={styles.sidebarSectionTitle}>DEPARTAMENTOS RELACIONADOS</Text>
            <View style={styles.sidebarChipsWrap}>
              {resumo.departamentos_relacionados.map((dep) => {
                const ativo = departamentoId === dep.id;
                return (
                  <Pressable
                    key={dep.id}
                    onPress={() => {
                      setDepartamentoId(ativo ? null : dep.id);
                      setPagina(1);
                    }}
                    style={[styles.sideChip, ativo && styles.sideChipAtivo]}
                  >
                    <Text style={[styles.sideChipText, ativo && styles.sideChipTextAtivo]}>
                      {`${dep.codigo} (${dep.quantidade})`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Cargas horárias encontradas */}
        {resumo && resumo.cargas_horarias.length > 0 ? (
          <View style={styles.sidebarSection}>
            <Text style={styles.sidebarSectionTitle}>CARGAS HORÁRIAS</Text>
            <View style={styles.sidebarChipsWrap}>
              {resumo.cargas_horarias.map((ch) => {
                const chave = ch >= 120 ? '120+' : String(ch);
                const ativo = cargaHoraria === chave;
                return (
                  <Pressable
                    key={ch}
                    onPress={() => {
                      setCargaHoraria(ativo ? null : chave);
                      setPagina(1);
                    }}
                    style={[styles.sideChip, ativo && styles.sideChipPurpleAtivo]}
                  >
                    <Text style={[styles.sideChipText, ativo && styles.sideChipTextAtivo]}>
                      {`${ch}h`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Card do curso do usuário */}
        {cursoSelecionado.trim().length > 0 ? (
          <View style={styles.cursoBox}>
            <View style={styles.cursoHeader}>
              <GraduationCap size={14} color="#065F46" strokeWidth={2.4} />
              <Text style={styles.cursoTitle}>{cursoSelecionado}</Text>
            </View>
            <Text style={styles.cursoSub}>
              Em breve vamos destacar matérias obrigatórias e optativas da sua matriz aqui.
            </Text>
          </View>
        ) : null}
      </View>
    );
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
          onPressExplore={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
          onPressSchedule={onNavigateGrade}
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={onNavigateComoAjudar}
          onPressLogin={onNavigateLogin}
          onPressRegister={onNavigateCadastro}
          onPressLogo={onVoltarHome}
        />

        <View style={[styles.mainBgWrap, isMobile && styles.mainBgWrapMobile]}>
          <GraphPaperBackground patternId="busca-geral-grid" />

          <Animated.View
            style={[
              styles.container,
              {
                opacity: entradaAnim,
                transform: [
                  {
                    translateY: entradaAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [reducedMotion ? 0 : 10, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {/* Barra superior: voltar + badges de panorama */}
            <View style={styles.topMetaBar}>
              <Pressable
                onPress={onVoltarHome}
                accessibilityRole="button"
                style={({ pressed }) => [styles.voltarBtn, pressed && styles.btnPressed]}
              >
                <ArrowLeft size={14} color={theme.colors.dark} strokeWidth={2.5} />
                <Text style={styles.voltarText}>Voltar para o início</Text>
              </Pressable>

              <View style={styles.topBadgesRight}>
                <View style={styles.panoramaPill}>
                  <Text style={styles.panoramaPillText}>PANORAMA DA PESQUISA</Text>
                </View>
                <View style={styles.sidebarSemestre}>
                  <Calendar size={11} color={theme.colors.secondary} strokeWidth={2.5} />
                  <Text style={styles.sidebarSemestreText}>{SEMESTRE_BUSCA_ATUAL}</Text>
                </View>
              </View>
            </View>

            {/* Termo pesquisado em destaque acima do input */}
            <View style={styles.heroTermWrap}>
              <Text style={[styles.heroTermTitle, isMobile && styles.heroTermTitleMobile]}>
                {termoBuscado ? (
                  <>
                    {'Resultados para '}
                    <Text style={styles.heroTermHighlight}>{`"${termoBuscado}"`}</Text>
                  </>
                ) : (
                  <>
                    {'Explore o '}
                    <Text style={styles.heroTermHighlight}>Catálogo da UnB</Text>
                  </>
                )}
              </Text>
              <Text style={styles.heroTermSub}>
                {resultado.carregando && !resumo
                  ? 'Buscando disciplinas, turmas e docentes relacionados...'
                  : resumo
                    ? `${resumo.total_geral} resultados • ${resumo.total_disciplinas} ${
                        resumo.total_disciplinas === 1 ? 'disciplina' : 'disciplinas'
                      }, ${resumo.total_turmas} ${
                        resumo.total_turmas === 1 ? 'turma' : 'turmas'
                      } e ${resumo.total_docentes} ${
                        resumo.total_docentes === 1 ? 'docente' : 'docentes'
                      }`
                    : 'Pesquise por código, nome da matéria, horário ou professor.'}
              </Text>
            </View>

            {/* Barra de busca abaixo do termo */}
            <View style={[styles.searchCard, showFilterTray && styles.searchCardOpen]}>
              <View style={styles.inputRow}>
                <Search size={19} color={theme.colors.dark} strokeWidth={2.5} />
                <TextInput
                  value={inputTermo}
                  onChangeText={setInputTermo}
                  onSubmitEditing={executarBusca}
                  placeholder="Busque disciplinas, turmas, códigos ou docentes..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.textInput}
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
                    style={styles.clearBtn}
                  >
                    <X size={16} color="#6B7280" strokeWidth={2.5} />
                  </Pressable>
                ) : null}
              </View>

              <View
                style={[
                  styles.metaStrip,
                  { backgroundColor: categoryColors.bg },
                  isMobile && styles.metaStripMobile,
                ]}
              >
                <View style={styles.metaLeftRow}>
                  <View style={styles.metaSemestreInline}>
                    <Calendar size={12} color={theme.colors.secondary} strokeWidth={2.4} />
                    <Text style={styles.metaSemestreText}>
                      {`Semestre ${SEMESTRE_BUSCA_ATUAL}`}
                    </Text>
                  </View>
                  {filtrosAtivosCount > 0 ? (
                    <Pressable
                      onPress={limparFiltros}
                      accessibilityRole="button"
                      style={styles.metaClearBtn}
                    >
                      <Text style={styles.metaClearText}>
                        {`Limpar filtros (${filtrosAtivosCount})`}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={[styles.inlineActions, isMobile && styles.inlineActionsMobile]}>
                  <CartoonButton
                    variant={showFilterTray ? 'dark' : 'white'}
                    appearance={showFilterTray ? 'solid' : 'outline'}
                    size="xs"
                    uppercase={false}
                    leftIcon={
                      <SlidersHorizontal
                        size={12}
                        color={showFilterTray ? theme.colors.white : theme.colors.dark}
                        strokeWidth={2.4}
                      />
                    }
                    rightIcon={
                      filtrosAtivosCount > 0 ? (
                        <View
                          style={[
                            styles.filtrosCountBadge,
                            { backgroundColor: categoryColors.main },
                          ]}
                        >
                          <Text style={styles.filtrosCountText}>{filtrosAtivosCount}</Text>
                        </View>
                      ) : undefined
                    }
                    accessibilityLabel={showFilterTray ? 'Recolher filtros' : 'Expandir filtros'}
                    onPress={() => setShowFilterTray((prev) => !prev)}
                    style={isMobile ? styles.actionBtnFlex : undefined}
                  >
                    Filtros
                  </CartoonButton>

                  <CartoonButton
                    variant="primary"
                    size="xs"
                    uppercase={false}
                    leftIcon={<Search size={12} color={theme.colors.white} strokeWidth={2.5} />}
                    onPress={executarBusca}
                    style={isMobile ? styles.actionBtnFlex : undefined}
                  >
                    Pesquisar
                  </CartoonButton>
                </View>
              </View>

              {showFilterTray ? (
                <View style={[styles.filterTray, { backgroundColor: categoryColors.bg }]}>
                  <PainelFiltrosBusca
                    activeTab={activeTab}
                    isMobile={isMobile}
                    departamentos={departamentos.dados}
                    departamentosCarregando={departamentos.carregando}
                    departamentosErro={departamentos.erro}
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
                    onChangeCargaHoraria={(valor) => {
                      setCargaHoraria(valor);
                      setPagina(1);
                    }}
                    cursoSelecionado={cursoSelecionado}
                    onChangeCurso={setCursoSelecionado}
                    onLimparTodos={limparFiltros}
                    filtrosAtivosCount={filtrosAtivosCount}
                    onSelectPromptIa={(prompt) => {
                      setInputTermo(prompt);
                      setTermoBuscado(prompt);
                    }}
                    termoAtual={inputTermo}
                  />
                </View>
              ) : null}
            </View>

            {/* Abas de resultado */}
            <View style={styles.tabsBar}>
              {ABAS_RESULTADO.map((aba) => {
                const ativa = activeTab === aba.tab;
                const cor = getCategoryColors(aba.tab).main;
                const count = contagemPorAba(aba.tab);
                return (
                  <Pressable
                    key={aba.tab}
                    onPress={() => trocarAba(aba.tab)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: ativa }}
                    style={({ pressed }) => [
                      styles.abaBtn,
                      ativa && { backgroundColor: cor, borderColor: theme.colors.dark },
                      pressed && styles.btnPressed,
                    ]}
                  >
                    <Text style={[styles.abaText, ativa && styles.abaTextAtiva]}>
                      {count !== null ? `${aba.label} (${count})` : aba.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Chips de filtros ativos */}
            {filtrosAtivosCount > 0 ? (
              <View style={styles.activeFiltersRow}>
                {deptoSelecionado ? (
                  <Pressable
                    onPress={() => {
                      setDepartamentoId(null);
                      setPagina(1);
                    }}
                    style={styles.activeFilterChip}
                  >
                    <Text style={styles.activeFilterChipText}>
                      {`Depto: ${deptoSelecionado.codigo}`}
                    </Text>
                    <X size={11} color={theme.colors.dark} strokeWidth={2.5} />
                  </Pressable>
                ) : null}
                {nivelEnsino ? (
                  <Pressable
                    onPress={() => {
                      setNivelEnsino(null);
                      setPagina(1);
                    }}
                    style={styles.activeFilterChip}
                  >
                    <Text style={styles.activeFilterChipText}>
                      {`Nível: ${rotuloNivelFiltro(nivelEnsino)}`}
                    </Text>
                    <X size={11} color={theme.colors.dark} strokeWidth={2.5} />
                  </Pressable>
                ) : null}
                {cargaHoraria ? (
                  <Pressable
                    onPress={() => {
                      setCargaHoraria(null);
                      setPagina(1);
                    }}
                    style={styles.activeFilterChip}
                  >
                    <Text style={styles.activeFilterChipText}>
                      {`Horas: ${cargaHoraria.endsWith('+') ? cargaHoraria : `${cargaHoraria}h`}`}
                    </Text>
                    <X size={11} color={theme.colors.dark} strokeWidth={2.5} />
                  </Pressable>
                ) : null}
                {cursoSelecionado.trim().length > 0 ? (
                  <Pressable
                    onPress={() => setCursoSelecionado('')}
                    style={styles.activeFilterChip}
                  >
                    <Text style={styles.activeFilterChipText}>
                      {`Curso: ${cursoSelecionado}`}
                    </Text>
                    <X size={11} color={theme.colors.dark} strokeWidth={2.5} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Layout principal: Resultados + Sidebar Panorama */}
            <View style={[styles.contentGrid, !isDesktop && styles.contentGridStacked]}>
              <View style={styles.resultsCol}>
                {activeTab === 'ia' ? (
                  <View style={styles.iaResultCard}>
                    <View style={styles.iaResultHeader}>
                      <View style={styles.iaIconSquare}>
                        <Zap size={18} color="#FFFFFF" strokeWidth={2.4} />
                      </View>
                      <Text style={styles.iaResultTitle}>Pesquisa Inteligente UnBook IA</Text>
                    </View>
                    <Text style={styles.iaResultDesc}>
                      {termoBuscado
                        ? `Estamos preparando a recomendação assistida por IA para "${termoBuscado}". Enquanto isso, você pode explorar as disciplinas, turmas e docentes reais do catálogo.`
                        : 'Digite uma dúvida sobre grade, matérias ou pré-requisitos para usar a pesquisa inteligente.'}
                    </Text>
                    <Pressable
                      onPress={() => trocarAba('todos')}
                      style={({ pressed }) => [styles.iaActionBtn, pressed && styles.btnPressed]}
                    >
                      <Text style={styles.iaActionBtnText}>Ver resultados do catálogo</Text>
                      <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.5} />
                    </Pressable>
                  </View>
                ) : resultado.carregando && !dados ? (
                  <View style={styles.loadingCard}>
                    {[0, 1, 2, 3].map((i) => (
                      <View key={i} style={styles.skeletonRow}>
                        <SkeletonBlock width={82} height={36} borderRadius={2} />
                        <View style={styles.skeletonLines}>
                          <SkeletonBlock width="70%" height={16} borderRadius={2} />
                          <SkeletonBlock width="45%" height={12} borderRadius={2} />
                        </View>
                      </View>
                    ))}
                  </View>
                ) : resultado.erro && !dados ? (
                  <View style={styles.errorCard}>
                    <Text style={styles.errorTitle}>Não foi possível carregar os resultados</Text>
                    <Text style={styles.errorDesc}>{resultado.erro}</Text>
                    <Pressable
                      onPress={() => setRetryKey((k) => k + 1)}
                      style={({ pressed }) => [styles.retryBtn, pressed && styles.btnPressed]}
                    >
                      <Text style={styles.retryBtnText}>Tentar novamente</Text>
                    </Pressable>
                  </View>
                ) : dados &&
                  dados.disciplinas.length === 0 &&
                  dados.turmas.length === 0 &&
                  dados.docentes.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>Nenhum resultado encontrado</Text>
                    <Text style={styles.emptyDesc}>
                      {termoBuscado
                        ? `Não encontramos disciplinas, turmas ou docentes para "${termoBuscado}" com os filtros atuais.`
                        : 'Ajuste os filtros ou digite um termo para pesquisar no catálogo da UnB.'}
                    </Text>
                    {filtrosAtivosCount > 0 ? (
                      <Pressable
                        onPress={limparFiltros}
                        style={({ pressed }) => [styles.retryBtn, pressed && styles.btnPressed]}
                      >
                        <Text style={styles.retryBtnText}>Limpar filtros</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : dados ? (
                  <View style={styles.sectionsStack}>
                    {(() => {
                      if (activeTab === 'todos') {
                        const itensMesclados = mesclarResultadosInteligentes({
                          termo: termoBuscado,
                          intencao: dados.intencao ?? 'geral',
                          disciplinas: dados.disciplinas,
                          turmas: dados.turmas,
                          docentes: dados.docentes,
                          maxItems: 12,
                        });
                        const temMaisAlgum =
                          dados.resumo.total_disciplinas +
                            dados.resumo.total_turmas +
                            dados.resumo.total_docentes >
                          itensMesclados.length;

                        return (
                          <View style={styles.groupCard}>
                            {itensMesclados.map((entry, idx) => {
                              const isLast = idx === itensMesclados.length - 1;
                              if (entry.kind === 'materia') {
                                const mat = entry.item;
                                return (
                                  <ItemMateriaCard
                                    key={`m-mat-${mat.codigo_materia}-${mat.nivel_de_ensino ?? idx}`}
                                    materia={mat}
                                    showEmenta
                                    showTypeBadge
                                    isLast={isLast}
                                    onPress={() =>
                                      onSelectMateria(
                                        mat.codigo_materia,
                                        nivelDaApi(mat.nivel_de_ensino) ?? undefined,
                                      )
                                    }
                                  />
                                );
                              }
                              if (entry.kind === 'turma') {
                                const turma = entry.item;
                                return (
                                  <ItemTurmaCard
                                    key={`m-turma-${turma.id}`}
                                    turma={turma}
                                    showTypeBadge
                                    isLast={isLast}
                                    onPress={() => onSelectTurma(turma)}
                                  />
                                );
                              }
                              const prof = entry.item;
                              return (
                                <ItemProfessorCard
                                  key={`m-prof-${prof.id}`}
                                  professor={prof}
                                  showTypeBadge
                                  isLast={isLast}
                                  onPress={() => onSelectProfessor(prof.slug || prof.id, 'busca')}
                                />
                              );
                            })}

                            {temMaisAlgum ? (
                              <View style={styles.mergedFooterLinks}>
                                {dados.resumo.total_disciplinas > 0 ? (
                                  <Pressable onPress={() => trocarAba('disciplinas')}>
                                    <Text style={[styles.verMaisLink, { color: '#065F46' }]}>
                                      {`Disciplinas (${dados.resumo.total_disciplinas}) →`}
                                    </Text>
                                  </Pressable>
                                ) : null}
                                {dados.resumo.total_turmas > 0 ? (
                                  <Pressable onPress={() => trocarAba('turmas')}>
                                    <Text style={[styles.verMaisLink, { color: '#5B21B6' }]}>
                                      {`Turmas (${dados.resumo.total_turmas}) →`}
                                    </Text>
                                  </Pressable>
                                ) : null}
                                {dados.resumo.total_docentes > 0 ? (
                                  <Pressable onPress={() => trocarAba('docentes')}>
                                    <Text style={[styles.verMaisLink, { color: '#1E40AF' }]}>
                                      {`Docentes (${dados.resumo.total_docentes}) →`}
                                    </Text>
                                  </Pressable>
                                ) : null}
                              </View>
                            ) : null}
                          </View>
                        );
                      }

                      const ordem: ('disciplinas' | 'turmas' | 'docentes')[] = [
                        'disciplinas',
                        'turmas',
                        'docentes',
                      ];

                      return ordem.map((sec) => {
                        if (sec === 'disciplinas' && dados.disciplinas.length > 0) {
                          return (
                            <View key="grp-disc" style={styles.groupCard}>
                              <View style={[styles.groupHeader, styles.groupHeaderGreen]}>
                                <Text style={[styles.groupHeaderTitle, { color: '#065F46' }]}>
                                  {`DISCIPLINAS (${dados.resumo.total_disciplinas})`}
                                </Text>
                              </View>
                              {dados.disciplinas.map((mat, idx, arr) => (
                                <ItemMateriaCard
                                  key={`g-mat-${mat.codigo_materia}-${mat.nivel_de_ensino ?? idx}`}
                                  materia={mat}
                                  showEmenta
                                  isLast={idx === arr.length - 1}
                                  onPress={() =>
                                    onSelectMateria(
                                      mat.codigo_materia,
                                      nivelDaApi(mat.nivel_de_ensino) ?? undefined,
                                    )
                                  }
                                />
                              ))}
                            </View>
                          );
                        }
                        if (sec === 'turmas' && dados.turmas.length > 0) {
                          return (
                            <View key="grp-turmas" style={styles.groupCard}>
                              <View style={[styles.groupHeader, styles.groupHeaderPurple]}>
                                <Text style={[styles.groupHeaderTitle, { color: '#5B21B6' }]}>
                                  {`TURMAS (${dados.resumo.total_turmas})`}
                                </Text>
                              </View>
                              {dados.turmas.map((turma, idx, arr) => (
                                <ItemTurmaCard
                                  key={`g-turma-${turma.id}`}
                                  turma={turma}
                                  isLast={idx === arr.length - 1}
                                  onPress={() => onSelectTurma(turma)}
                                />
                              ))}
                            </View>
                          );
                        }
                        if (sec === 'docentes' && dados.docentes.length > 0) {
                          return (
                            <View key="grp-doc" style={styles.groupCard}>
                              <View style={[styles.groupHeader, styles.groupHeaderBlue]}>
                                <Text style={[styles.groupHeaderTitle, { color: '#1E40AF' }]}>
                                  {`DOCENTES (${dados.resumo.total_docentes})`}
                                </Text>
                              </View>
                              {dados.docentes.map((prof, idx, arr) => (
                                <ItemProfessorCard
                                  key={`g-prof-${prof.id}`}
                                  professor={prof}
                                  isLast={idx === arr.length - 1}
                                  onPress={() => onSelectProfessor(prof.slug || prof.id, 'busca')}
                                />
                              ))}
                            </View>
                          );
                        }
                        return null;
                      });
                    })()}

                    {/* Paginação nas abas específicas */}
                    {activeTab !== 'todos' && dados.meta.total_pages > 1 ? (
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
                  </View>
                ) : null}
              </View>

              {/* Sidebar de panorama */}
              <View style={[styles.sidebarCol, !isDesktop && styles.sidebarColStacked]}>
                {renderDestaqueSidebar()}
              </View>
            </View>
          </Animated.View>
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
  mainBgWrap: {
    position: 'relative',
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 64,
    overflow: 'hidden',
    backgroundColor: '#FAF9F5',
    ...(Platform.OS === 'web' ? ({ minHeight: '78vh' } as object) : {}),
  },
  mainBgWrapMobile: {
    paddingHorizontal: 14,
    paddingTop: 20,
    paddingBottom: 48,
  },
  container: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    zIndex: 2,
    gap: 16,
  },
  topMetaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  topBadgesRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  panoramaPill: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  panoramaPillText: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.8,
  },
  heroTermWrap: {
    gap: 4,
    paddingTop: 2,
  },
  heroTermTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.5,
  },
  heroTermTitleMobile: {
    fontSize: 24,
    lineHeight: 30,
  },
  heroTermHighlight: {
    color: theme.colors.secondary,
  },
  heroTermSub: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#4B5563',
  },
  voltarBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 11,
    paddingVertical: 6,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F', cursor: 'pointer' } as object)
      : {}),
  },
  voltarText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  searchCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  searchCardOpen: {
    overflow: 'visible',
    zIndex: 30,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
    backgroundColor: theme.colors.white,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  inlineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  inlineActionsMobile: {
    width: '100%',
    justifyContent: 'space-between',
  },
  actionBtnFlex: {
    flex: 1,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.dark,
    padding: 0,
    margin: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  clearBtn: {
    padding: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexWrap: 'wrap',
  },
  metaStripMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  metaLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  metaSemestreInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaSemestreText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  metaClearBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  metaClearText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#DC2626',
  },
  filtrosCountBadge: {
    minWidth: 17,
    height: 17,
    borderRadius: 3,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtrosCountText: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
  },
  filterTray: {
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.dark,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  tabsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  abaBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 13,
    paddingVertical: 7,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F', cursor: 'pointer' } as object)
      : {}),
  },
  abaText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  abaTextAtiva: {
    color: theme.colors.white,
  },
  activeFiltersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 9,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  activeFilterChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  contentGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  contentGridStacked: {
    flexDirection: 'column-reverse',
  },
  resultsCol: {
    flex: 1,
    minWidth: 0,
    width: '100%',
  },
  sidebarCol: {
    width: 340,
    flexShrink: 0,
  },
  sidebarColStacked: {
    width: '100%',
  },
  sectionsStack: {
    gap: 16,
  },
  groupCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ boxShadow: '3.5px 3.5px 0px #1F1F1F' } as object) : {}),
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
  },
  groupHeaderGreen: {
    backgroundColor: '#EAF7F0',
  },
  groupHeaderPurple: {
    backgroundColor: '#F5F0FF',
  },
  groupHeaderBlue: {
    backgroundColor: '#EEF4FF',
  },
  groupHeaderTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  verMaisLink: {
    fontSize: 11.5,
    fontWeight: '900',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  mergedFooterLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#FAF9F5',
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.dark,
  },
  loadingCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    padding: 16,
    gap: 16,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonLines: {
    flex: 1,
    gap: 8,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#DC2626',
    borderRadius: 2,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#991B1B',
  },
  errorDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#B91C1C',
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    padding: 32,
    alignItems: 'center',
    gap: 10,
    ...(Platform.OS === 'web' ? ({ boxShadow: '3.5px 3.5px 0px #1F1F1F' } as object) : {}),
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  emptyDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F', cursor: 'pointer' } as object)
      : {}),
  },
  retryBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  iaResultCard: {
    backgroundColor: '#FFF4EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    padding: 24,
    gap: 12,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  iaResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iaIconSquare: {
    width: 36,
    height: 36,
    backgroundColor: '#EA580C',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iaResultTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  iaResultDesc: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#374151',
    lineHeight: 21,
  },
  iaActionBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EA580C',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F', cursor: 'pointer' } as object)
      : {}),
  },
  iaActionBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
  },
  paginacaoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingTop: 6,
  },
  paginacaoBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 13,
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
  // Sidebar Panorama
  sidebarCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    padding: 16,
    gap: 14,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  sidebarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  sidebarBadge: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  sidebarBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  sidebarSemestre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EAF7F0',
    borderWidth: 1,
    borderColor: theme.colors.secondary,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  sidebarSemestreText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#065F46',
  },
  destaqueProfBadge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
  },
  destaqueProfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  destaqueProfAvatar: {
    width: 48,
    height: 48,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  destaqueProfAvatarImg: {
    width: '100%',
    height: '100%',
  },
  destaqueProfInitials: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
  destaqueProfInfo: {
    flex: 1,
    gap: 2,
  },
  destaqueEmailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  destaqueCtaBlue: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingVertical: 9,
    paddingHorizontal: 12,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F', cursor: 'pointer' } as object)
      : {}),
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  statBoxGreen: {
    backgroundColor: '#EAF7F0',
  },
  statBoxPurple: {
    backgroundColor: '#F5F0FF',
  },
  statBoxBlue: {
    backgroundColor: '#EEF4FF',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  statLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#4B5563',
  },
  destaqueBox: {
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    gap: 7,
  },
  destaqueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  destaqueCode: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
  },
  destaqueCodeText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
  },
  destaqueTag: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.7,
  },
  destaqueNome: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 20,
  },
  destaqueDepto: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  destaquePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  infoPill: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  infoPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#374151',
  },
  destaqueEmenta: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    lineHeight: 17.5,
  },
  destaqueCta: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingVertical: 9,
    paddingHorizontal: 12,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '2px 2px 0px #1F1F1F', cursor: 'pointer' } as object)
      : {}),
  },
  destaqueCtaText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
  },
  sidebarSection: {
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    gap: 8,
  },
  sidebarSectionTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#374151',
    letterSpacing: 0.7,
  },
  sidebarChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sideChip: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  sideChipAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  sideChipPurpleAtivo: {
    backgroundColor: '#7C3AED',
  },
  sideChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  sideChipTextAtivo: {
    color: theme.colors.white,
  },
  cursoBox: {
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    gap: 5,
  },
  cursoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cursoTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#065F46',
    flex: 1,
  },
  cursoSub: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 16,
  },
});
