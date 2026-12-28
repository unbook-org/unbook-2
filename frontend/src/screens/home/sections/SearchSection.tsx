import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronRight,
  Layers,
  Search,
  SlidersHorizontal,
  User,
  X,
  Zap,
} from 'lucide-react-native';
import { GraphPaperBackground } from '../../../components/GraphPaperBackground';
import {
  SEMESTRE_BUSCA_ATUAL,
  getCategoryColors,
  rotuloAbaBusca,
  type FiltrosBuscaAvancados,
  type SearchTab,
} from '../../../constants/filtrosBusca';
import { theme } from '../../../constants/theme';
import { useAuth } from '../../../contexts/AuthContext';
import { useConsulta } from '../../../hooks/useConsulta';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
  buscarAutocomplete,
  listarDepartamentos,
  type AutocompleteMateriaItem,
  type AutocompleteProfessorItem,
  type AutocompleteTurmaItem,
} from '../../../services/api';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { nivelDaApi, type NivelEnsino } from '../../../utils/nivelEnsino';
import {
  ItemMateriaCard,
  ItemProfessorCard,
  ItemTurmaCard,
  PainelFiltrosBusca,
} from '../../busca/componentes';

export { getCategoryColors, type SearchTab };

const ATRASO_AUTOCOMPLETE_MS = 120;
const MIN_CARACTERES_AUTOCOMPLETE = 2;
const MAX_RESULTADOS_VISIVEIS = 5;
const RECENT_SEARCHES_KEY = 'unbook_recent_searches_v1';

interface RecentSearchItem {
  label: string;
  query: string;
  tab: SearchTab;
}

const DEFAULT_RECENT_SEARCHES: RecentSearchItem[] = [
  { label: 'Cálculo I', query: 'Cálculo 1', tab: 'disciplinas' },
  { label: 'Prof. Silva', query: 'Silva', tab: 'docentes' },
  { label: 'APC', query: 'APC', tab: 'disciplinas' },
  { label: 'Física 1', query: 'Física 1', tab: 'turmas' },
  { label: 'Estruturas', query: 'Estruturas de Dados', tab: 'disciplinas' },
];

interface CategoriaCardDef {
  tab: Exclude<SearchTab, 'todos'>;
  titulo: string;
  descricao: string;
  cor: string;
  bgAtivo: string;
}

const CATEGORIA_CARDS: CategoriaCardDef[] = [
  {
    tab: 'disciplinas',
    titulo: 'Disciplinas',
    descricao: 'Encontre ementas, créditos e horários',
    cor: '#009A5E',
    bgAtivo: '#EAF7F0',
  },
  {
    tab: 'turmas',
    titulo: 'Turmas',
    descricao: 'Horários, salas, vagas e professores',
    cor: '#7C3AED',
    bgAtivo: '#F5F0FF',
  },
  {
    tab: 'docentes',
    titulo: 'Docentes',
    descricao: 'Perfis, didática e avaliações',
    cor: '#1349EB',
    bgAtivo: '#EEF4FF',
  },
  {
    tab: 'ia',
    titulo: 'Pesquisa Inteligente',
    descricao: 'Pesquise com nosso modelo de IA',
    cor: '#EA580C',
    bgAtivo: '#FFF4EB',
  },
];

function normalizarPrefixo(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function lerHistoricoRecente(): RecentSearchItem[] {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return DEFAULT_RECENT_SEARCHES;
  }
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return DEFAULT_RECENT_SEARCHES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 5);
    }
  } catch {
    // Ignora erro de acesso ao localStorage
  }
  return DEFAULT_RECENT_SEARCHES;
}

interface SearchSectionProps {
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onSelectTurma?: (turma: AutocompleteTurmaItem) => void;
  onSelectProfessor?: (identifier: string, origemNome?: string) => void;
  onSubmitBuscaGeral?: (filtros: FiltrosBuscaAvancados) => void;
}

function CategoryCardItem({
  card,
  ativo,
  isCompact,
  reducedMotion,
  onPress,
}: {
  card: CategoriaCardDef;
  ativo: boolean;
  isCompact: boolean;
  reducedMotion: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const renderIcone = () => {
    if (card.tab === 'disciplinas') {
      return <BookOpen size={17} color="#FFFFFF" strokeWidth={2.4} />;
    }
    if (card.tab === 'turmas') {
      return <Layers size={17} color="#FFFFFF" strokeWidth={2.4} />;
    }
    if (card.tab === 'docentes') {
      return <User size={17} color="#FFFFFF" strokeWidth={2.4} />;
    }
    return <Zap size={17} color="#FFFFFF" strokeWidth={2.4} />;
  };

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      accessibilityLabel={`Pesquisar em ${card.titulo}`}
      style={({ pressed }) => [
        styles.catCard,
        isCompact && styles.catCardCompact,
        ativo && { backgroundColor: card.bgAtivo, borderColor: card.cor },
        hovered && !reducedMotion && styles.catCardHover,
        pressed && styles.catCardPress,
      ]}
    >
      <View style={styles.catCardTopRow}>
        <View style={[styles.catCardIconBox, { backgroundColor: card.cor }]}>
          {renderIcone()}
        </View>
        {ativo ? (
          <View style={[styles.catAtivoBadge, { backgroundColor: card.cor }]}>
            <Text style={styles.catAtivoBadgeText}>ATIVO</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.catCardBody}>
        <Text style={styles.catCardTitle}>{card.titulo}</Text>
        <Text style={styles.catCardDesc} numberOfLines={2}>
          {card.descricao}
        </Text>
      </View>

      <View style={styles.catCardFooter}>
        <ChevronRight
          size={15}
          color={ativo ? card.cor : '#9CA3AF'}
          strokeWidth={2.6}
        />
      </View>
    </Pressable>
  );
}

export function SearchSection({
  onSelectMateria,
  onSelectTurma,
  onSelectProfessor,
  onSubmitBuscaGeral,
}: SearchSectionProps) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const { usuario } = useAuth();
  const isMobile = width < 640;
  const isCompactCards = width < 768;
  const sectionMinHeight = isMobile
    ? Math.max(Math.round(height * 0.72), 540)
    : Math.max(Math.round(height * 0.84), 680);

  const inputRef = useRef<TextInput>(null);

  const [termo, setTermo] = useState('');
  const [departamentoId, setDepartamentoId] = useState<string | null>(null);
  const [nivelEnsino, setNivelEnsino] = useState<string | null>(null);
  const [cargaHoraria, setCargaHoraria] = useState<string | null>(null);
  const [cursoManual, setCursoManual] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SearchTab>('todos');
  const [showFilterTray, setShowFilterTray] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [navigatedWithArrows, setNavigatedWithArrows] = useState(false);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(lerHistoricoRecente);
  const [pesquisarHovered, setPesquisarHovered] = useState(false);

  const cursoSelecionado = cursoManual !== null ? cursoManual : (usuario?.curso_nome ?? '');
  const termoLimpo = termo.trim();
  const temFiltroBackend =
    departamentoId !== null || nivelEnsino !== null || cargaHoraria !== null;
  const filtrosAtivosCount =
    (departamentoId !== null ? 1 : 0) +
    (nivelEnsino !== null ? 1 : 0) +
    (cargaHoraria !== null ? 1 : 0) +
    (cursoSelecionado.trim().length > 0 ? 1 : 0);

  const termoCurto =
    termoLimpo.length > 0 && termoLimpo.length < MIN_CARACTERES_AUTOCOMPLETE;
  const emBusca = termoLimpo.length > 0 || temFiltroBackend;

  const podeConsultar = !termoCurto && (termoLimpo.length > 0 || temFiltroBackend);
  const buscaTodosAtiva = activeTab === 'todos' && podeConsultar;
  const buscaDisciplinasAtiva = activeTab === 'disciplinas' && podeConsultar;
  const buscaTurmasAtiva = activeTab === 'turmas' && podeConsultar;
  const buscaDocentesAtiva = activeTab === 'docentes' && podeConsultar;

  const departamentos = useConsulta((sinal) => listarDepartamentos(sinal), []);

  const {
    dados: dadosTodos,
    carregando: carregandoTodos,
    erro: erroTodos,
  } = useConsulta(
    buscaTodosAtiva
      ? (sinal) =>
          buscarAutocomplete(
            {
              termo: termoLimpo,
              tipo: 'todos',
              departamentoId,
              nivel: nivelEnsino,
              cargaHoraria,
              limit: MAX_RESULTADOS_VISIVEIS,
            },
            sinal,
          )
      : null,
    [buscaTodosAtiva, termoLimpo, departamentoId, nivelEnsino, cargaHoraria],
    ATRASO_AUTOCOMPLETE_MS,
    true,
  );

  const {
    dados: dadosDisciplinas,
    carregando: carregandoDisciplinas,
    erro: erroDisciplinas,
  } = useConsulta(
    buscaDisciplinasAtiva
      ? (sinal) =>
          buscarAutocomplete<AutocompleteMateriaItem>(
            {
              termo: termoLimpo,
              tipo: 'disciplinas',
              departamentoId,
              nivel: nivelEnsino,
              cargaHoraria,
              limit: MAX_RESULTADOS_VISIVEIS,
            },
            sinal,
          )
      : null,
    [buscaDisciplinasAtiva, termoLimpo, departamentoId, nivelEnsino, cargaHoraria],
    ATRASO_AUTOCOMPLETE_MS,
    true,
  );

  const {
    dados: dadosTurmas,
    carregando: carregandoTurmas,
    erro: erroTurmas,
  } = useConsulta(
    buscaTurmasAtiva
      ? (sinal) =>
          buscarAutocomplete<AutocompleteTurmaItem>(
            {
              termo: termoLimpo,
              tipo: 'turmas',
              departamentoId,
              nivel: nivelEnsino,
              cargaHoraria,
              limit: MAX_RESULTADOS_VISIVEIS,
            },
            sinal,
          )
      : null,
    [buscaTurmasAtiva, termoLimpo, departamentoId, nivelEnsino, cargaHoraria],
    ATRASO_AUTOCOMPLETE_MS,
    true,
  );

  const {
    dados: dadosDocentes,
    carregando: carregandoDocentes,
    erro: erroDocentes,
  } = useConsulta(
    buscaDocentesAtiva
      ? (sinal) =>
          buscarAutocomplete<AutocompleteProfessorItem>(
            {
              termo: termoLimpo,
              tipo: 'docentes',
              departamentoId,
              limit: MAX_RESULTADOS_VISIVEIS,
            },
            sinal,
          )
      : null,
    [buscaDocentesAtiva, termoLimpo, departamentoId],
    ATRASO_AUTOCOMPLETE_MS,
    true,
  );

  const categoryColors = getCategoryColors(activeTab);

  const intencaoTodos = dadosTodos?.intencao ?? 'geral';
  const todosDisciplinas = dadosTodos?.disciplinas?.slice(0, 3) ?? [];
  const todosTurmas = dadosTodos?.turmas?.slice(0, intencaoTodos === 'docente' ? 4 : 3) ?? [];
  const todosDocentes = dadosTodos?.docentes?.slice(0, 2) ?? [];
  const itensDisciplinas = dadosDisciplinas?.items.slice(0, MAX_RESULTADOS_VISIVEIS) ?? [];
  const itensTurmas = dadosTurmas?.items.slice(0, MAX_RESULTADOS_VISIVEIS) ?? [];
  const itensDocentes = dadosDocentes?.items.slice(0, MAX_RESULTADOS_VISIVEIS) ?? [];

  type SecaoTodosKey = 'disciplinas' | 'turmas' | 'docentes';
  const ordemSecoesTodos: SecaoTodosKey[] =
    intencaoTodos === 'docente'
      ? ['docentes', 'turmas', 'disciplinas']
      : intencaoTodos === 'turma'
        ? ['turmas', 'disciplinas', 'docentes']
        : ['disciplinas', 'turmas', 'docentes'];

  type ItemNavegavel =
    | { kind: 'materia'; item: AutocompleteMateriaItem }
    | { kind: 'turma'; item: AutocompleteTurmaItem }
    | { kind: 'professor'; item: AutocompleteProfessorItem };

  const itensNavegaveis: ItemNavegavel[] =
    activeTab === 'todos'
      ? ordemSecoesTodos.flatMap<ItemNavegavel>((sec) => {
          if (sec === 'disciplinas') {
            return todosDisciplinas.map((item) => ({ kind: 'materia' as const, item }));
          }
          if (sec === 'turmas') {
            return todosTurmas.map((item) => ({ kind: 'turma' as const, item }));
          }
          return todosDocentes.map((item) => ({ kind: 'professor' as const, item }));
        })
      : activeTab === 'disciplinas'
        ? itensDisciplinas.map((item) => ({ kind: 'materia' as const, item }))
        : activeTab === 'turmas'
          ? itensTurmas.map((item) => ({ kind: 'turma' as const, item }))
          : activeTab === 'docentes'
            ? itensDocentes.map((item) => ({ kind: 'professor' as const, item }))
            : [];

  const itensAtivosCount = itensNavegaveis.length;
  const indiceSeguro =
    itensAtivosCount > 0 ? Math.min(selectedIndex, itensAtivosCount - 1) : 0;

  const textoAlvoTab: string | null = (() => {
    if (!termoLimpo || itensAtivosCount === 0) return null;
    const selecionado = itensNavegaveis[indiceSeguro];
    if (!selecionado) return null;
    if (selecionado.kind === 'materia') {
      const mat = selecionado.item;
      if (normalizarPrefixo(mat.codigo_materia).startsWith(normalizarPrefixo(termoLimpo))) {
        return mat.codigo_materia;
      }
      return formatarNomeProfessor(mat.nome);
    }
    if (selecionado.kind === 'turma') {
      const mat = selecionado.item.materia;
      if (normalizarPrefixo(mat.codigo_materia).startsWith(normalizarPrefixo(termoLimpo))) {
        return mat.codigo_materia;
      }
      return formatarNomeProfessor(mat.nome);
    }
    return formatarNomeProfessor(selecionado.item.nome_completo);
  })();

  const ghostSuffix: string | null = (() => {
    if (!textoAlvoTab || !termo) return null;
    const alvoNorm = normalizarPrefixo(textoAlvoTab);
    const termoNorm = normalizarPrefixo(termo);
    if (alvoNorm === termoNorm) return null;
    if (alvoNorm.startsWith(termoNorm)) {
      return textoAlvoTab.slice(termo.length);
    }
    return `  —  ${textoAlvoTab}`;
  })();

  const salvarBuscaRecente = (label: string, query: string, tab: SearchTab) => {
    const limpo = query.trim();
    if (!limpo) return;
    setRecentSearches((prev) => {
      const filtrados = prev.filter((item) => item.query.toLowerCase() !== limpo.toLowerCase());
      const proximo = [{ label: label.slice(0, 26), query: limpo, tab }, ...filtrados].slice(0, 5);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(proximo));
        } catch {
          // Ignora falha de quota/privacidade
        }
      }
      return proximo;
    });
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (e.key === '/' && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const alterarTermo = (novoTermo: string) => {
    setTermo(novoTermo);
    setSelectedIndex(0);
    setNavigatedWithArrows(false);
  };

  const limparTodosFiltros = () => {
    setDepartamentoId(null);
    setNivelEnsino(null);
    setCargaHoraria(null);
    setCursoManual('');
    setSelectedIndex(0);
    setNavigatedWithArrows(false);
  };

  const selecionarCardCategoria = (tab: Exclude<SearchTab, 'todos'>) => {
    setActiveTab((prev) => (prev === tab ? 'todos' : tab));
    setSelectedIndex(0);
    setNavigatedWithArrows(false);
    inputRef.current?.focus();
  };

  const handleRecentSearch = (termoPesquisa: string, tab: SearchTab = 'todos') => {
    setActiveTab(tab);
    setTermo(termoPesquisa);
    setSelectedIndex(0);
    setNavigatedWithArrows(false);
    inputRef.current?.focus();
  };

  const aceitarSugestaoTab = () => {
    if (!textoAlvoTab) return;
    setTermo(textoAlvoTab);
    setSelectedIndex(0);
    setNavigatedWithArrows(false);
    inputRef.current?.focus();
  };

  const abrirTurmaItem = (turma: AutocompleteTurmaItem) => {
    salvarBuscaRecente(
      `${turma.materia.codigo_materia} (${turma.codigo_turma})`,
      termoLimpo || turma.materia.nome,
      'turmas',
    );
    if (onSelectTurma) {
      onSelectTurma(turma);
    } else {
      onSelectMateria(
        turma.materia.codigo_materia,
        nivelDaApi(turma.materia.nivel_de_ensino) ?? undefined,
      );
    }
  };

  const abrirItemSelecionado = (idx: number) => {
    const selecionado = itensNavegaveis[idx];
    if (!selecionado) return;
    if (selecionado.kind === 'materia') {
      const mat = selecionado.item;
      salvarBuscaRecente(mat.codigo_materia, termoLimpo || mat.nome, activeTab);
      onSelectMateria(mat.codigo_materia, nivelDaApi(mat.nivel_de_ensino) ?? undefined);
    } else if (selecionado.kind === 'turma') {
      abrirTurmaItem(selecionado.item);
    } else {
      const prof = selecionado.item;
      salvarBuscaRecente(
        formatarNomeProfessor(prof.nome_completo),
        termoLimpo || prof.nome_completo,
        activeTab,
      );
      onSelectProfessor?.(prof.slug || prof.id, 'pesquisa');
    }
  };

  const submeterBuscaGeral = () => {
    if (!termoLimpo && !temFiltroBackend && activeTab === 'todos') {
      inputRef.current?.focus();
      return;
    }
    if (termoLimpo) {
      salvarBuscaRecente(termoLimpo, termoLimpo, activeTab);
    }
    if (onSubmitBuscaGeral) {
      onSubmitBuscaGeral({
        termo: termoLimpo,
        tab: activeTab,
        departamentoId,
        nivel: nivelEnsino,
        cargaHoraria,
        cursoNome: cursoSelecionado.trim(),
      });
    } else if (itensAtivosCount > 0) {
      abrirItemSelecionado(indiceSeguro);
    }
  };

  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyHandlerRef.current = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && textoAlvoTab) {
        e.preventDefault();
        aceitarSugestaoTab();
        return;
      }
      if (e.key === 'ArrowDown' && itensAtivosCount > 0) {
        e.preventDefault();
        setNavigatedWithArrows(true);
        setSelectedIndex((prev) => (prev + 1) % itensAtivosCount);
        return;
      }
      if (e.key === 'ArrowUp' && itensAtivosCount > 0) {
        e.preventDefault();
        setNavigatedWithArrows(true);
        setSelectedIndex((prev) => (prev - 1 + itensAtivosCount) % itensAtivosCount);
        return;
      }
      if (e.key === 'Enter') {
        if (navigatedWithArrows && itensAtivosCount > 0) {
          e.preventDefault();
          abrirItemSelecionado(indiceSeguro);
          return;
        }
        if (termoLimpo.length > 0 || temFiltroBackend) {
          e.preventDefault();
          submeterBuscaGeral();
          return;
        }
      }
      if (e.key === 'Escape' && emBusca) {
        e.preventDefault();
        setTermo('');
        limparTodosFiltros();
      }
    };
  });

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = inputRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') return;
    const listener = (e: KeyboardEvent) => keyHandlerRef.current(e);
    node.addEventListener('keydown', listener);
    return () => node.removeEventListener('keydown', listener);
  }, []);

  const handleOpenCaptureDocs = () => {
    const url = 'https://github.com/unbook-org/unbook-2/blob/main/docs/catalogo.md';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(url).catch(() => {});
    }
  };

  const getPlaceholderText = () => {
    switch (activeTab) {
      case 'disciplinas':
        return 'Ex.: Física 1, Cálculo, CIC0004, Estruturas...';
      case 'turmas':
        return 'Ex.: MAT0025, Turma A, 24M12, professor ou sala...';
      case 'docentes':
        return 'Ex.: Prof. Alberto, Carla, Silva...';
      case 'ia':
        return 'Ex.: Quais matérias puxar no 3º semestre de Software?';
      default:
        return 'Busque disciplinas, turmas, códigos ou docentes (ex.: Física 1, C1)...';
    }
  };

  return (
    <View
      nativeID="search-section"
      // @ts-ignore - ID para ancoragem suave na web
      id="search-section"
      style={[
        styles.sectionWrapper,
        isMobile && styles.sectionWrapperMobile,
        { minHeight: sectionMinHeight },
      ]}
    >
      <GraphPaperBackground patternId="search-graph-grid" />

      <View style={styles.centerContainer}>
        <View style={styles.topBadgeWrapper}>
          <View style={styles.topBadge}>
            <Text style={styles.topBadgeText}>BUSCAR</Text>
          </View>
        </View>

        <Text style={[styles.mainTitle, isMobile && styles.mainTitleMobile]}>
          Qual informação você{' '}
          <Text style={styles.mainTitleGreen}>gostaria de encontrar</Text> hoje?
        </Text>

        <Text style={[styles.mainSubtitle, isMobile && styles.mainSubtitleMobile]}>
          Descubra disciplinas, turmas, professores e monte sua grade da UnB
        </Text>

        {/* CAIXA DE PESQUISA NEO-BRUTALISTA */}
        <View style={[styles.searchBoxCard, isMobile && styles.searchBoxCardMobile]}>
          <View style={styles.inputArea}>
            <View style={styles.searchIconWrapper}>
              <Search size={20} color={theme.colors.dark} strokeWidth={2.5} />
            </View>

            <View style={styles.inputFieldWrapper}>
              {Platform.OS === 'web' && ghostSuffix && termo.length > 0 ? (
                <Text style={styles.ghostTextOverlay} numberOfLines={1} pointerEvents="none">
                  <Text style={styles.ghostTextHiddenPrefix}>{termo}</Text>
                  {ghostSuffix}
                </Text>
              ) : null}

              <TextInput
                ref={inputRef}
                value={termo}
                onChangeText={alterarTermo}
                onSubmitEditing={() => {
                  if (navigatedWithArrows && itensAtivosCount > 0) {
                    abrirItemSelecionado(indiceSeguro);
                  } else {
                    submeterBuscaGeral();
                  }
                }}
                placeholder={getPlaceholderText()}
                placeholderTextColor="#9CA3AF"
                style={styles.textInput}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                accessibilityLabel="Campo de pesquisa"
              />
            </View>

            {!emBusca && Platform.OS === 'web' && !isMobile ? (
              <View style={styles.slashHintPill} pointerEvents="none">
                <Text style={styles.slashHintText}>/</Text>
              </View>
            ) : null}

            {termo.length > 0 ? (
              <Pressable
                onPress={() => alterarTermo('')}
                style={styles.clearInputBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpar texto digitado"
              >
                <X size={16} color="#6B7280" strokeWidth={2.6} />
              </Pressable>
            ) : null}
          </View>

          {/* TOOLBAR INFERIOR: SEMESTRE + ESCOPO ATIVO + FILTROS + PESQUISAR */}
          <View
            style={[
              styles.toolbarRow,
              { backgroundColor: categoryColors.bg },
              isMobile && styles.toolbarRowMobile,
            ]}
          >
            <View style={styles.toolbarLeftMeta}>
              <View style={styles.semestreBadge}>
                <Calendar size={13} color={theme.colors.secondary} strokeWidth={2.5} />
                <Text style={styles.semestreBadgeText}>
                  {`SEMESTRE ${SEMESTRE_BUSCA_ATUAL}`}
                </Text>
              </View>

              {activeTab === 'todos' ? (
                <View style={styles.escopoNeutroPill}>
                  <Text style={styles.escopoNeutroText}>Escopo: Todos</Text>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    setActiveTab('todos');
                    setSelectedIndex(0);
                    setNavigatedWithArrows(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Voltar escopo para Todos"
                  style={[
                    styles.escopoAtivoPill,
                    { backgroundColor: categoryColors.main },
                  ]}
                >
                  <Text style={styles.escopoAtivoText}>
                    {rotuloAbaBusca(activeTab).toUpperCase()}
                  </Text>
                  <X size={11} color="#FFFFFF" strokeWidth={2.8} />
                </Pressable>
              )}
            </View>

            <View
              style={[
                styles.toolbarRightActions,
                isMobile && styles.toolbarRightActionsMobile,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showFilterTray ? 'Recolher filtros' : 'Expandir filtros'}
                onPress={() => setShowFilterTray((prev) => !prev)}
                style={({ pressed }) => [
                  styles.filtrosButton,
                  showFilterTray && styles.filtrosButtonActive,
                  pressed && styles.filtrosButtonPressed,
                ]}
              >
                <SlidersHorizontal
                  size={13}
                  color={showFilterTray ? categoryColors.main : theme.colors.dark}
                  strokeWidth={2.4}
                />
                <Text
                  style={[
                    styles.filtrosButtonText,
                    showFilterTray && { color: categoryColors.main },
                  ]}
                >
                  FILTROS
                </Text>
                {filtrosAtivosCount > 0 ? (
                  <View
                    style={[
                      styles.filtrosCountBadge,
                      { backgroundColor: categoryColors.main },
                    ]}
                  >
                    <Text style={styles.filtrosCountText}>{filtrosAtivosCount}</Text>
                  </View>
                ) : null}
                <Text
                  style={[
                    styles.filtrosArrow,
                    showFilterTray && { color: categoryColors.main },
                  ]}
                >
                  {showFilterTray ? '▲' : '▼'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={submeterBuscaGeral}
                onHoverIn={() => setPesquisarHovered(true)}
                onHoverOut={() => setPesquisarHovered(false)}
                style={({ pressed }) => [
                  styles.pesquisarButton,
                  pesquisarHovered && !reducedMotion && styles.pesquisarButtonHovered,
                  pressed && styles.pesquisarButtonPressed,
                ]}
              >
                <Text style={styles.pesquisarButtonText}>PESQUISAR</Text>
              </Pressable>
            </View>
          </View>

          {/* BANDEJA DE FILTROS */}
          {showFilterTray ? (
            <View
              style={[
                styles.contextToolTray,
                { backgroundColor: categoryColors.bg },
              ]}
            >
              <PainelFiltrosBusca
                activeTab={activeTab}
                isMobile={isMobile}
                departamentos={departamentos.dados}
                departamentosCarregando={departamentos.carregando}
                departamentosErro={departamentos.erro}
                departamentoId={departamentoId}
                onChangeDepartamento={(id) => {
                  setDepartamentoId(id);
                  setSelectedIndex(0);
                  setNavigatedWithArrows(false);
                }}
                nivelEnsino={nivelEnsino}
                onChangeNivel={(slug) => {
                  setNivelEnsino(slug);
                  setSelectedIndex(0);
                  setNavigatedWithArrows(false);
                }}
                cargaHoraria={cargaHoraria}
                onChangeCargaHoraria={(valor) => {
                  setCargaHoraria(valor);
                  setSelectedIndex(0);
                  setNavigatedWithArrows(false);
                }}
                cursoSelecionado={cursoSelecionado}
                onChangeCurso={setCursoManual}
                onLimparTodos={limparTodosFiltros}
                filtrosAtivosCount={filtrosAtivosCount}
                onSelectPromptIa={(prompt) => alterarTermo(prompt)}
                termoAtual={termo}
              />
            </View>
          ) : null}

          {/* RESULTADOS RÁPIDOS (AUTOCOMPLETE) */}
          {emBusca ? (
            <View
              style={[styles.resultsArea, { backgroundColor: categoryColors.bg }]}
            >
              <View style={styles.resultsInnerBox}>
                {termoCurto && !temFiltroBackend ? (
                  <View style={styles.noticeBox}>
                    <Text style={styles.noticeText}>
                      {`Digite pelo menos ${MIN_CARACTERES_AUTOCOMPLETE} caracteres ou pressione Enter para abrir a busca geral.`}
                    </Text>
                  </View>
                ) : null}

                {/* TODOS */}
                {buscaTodosAtiva && carregandoTodos && !dadosTodos ? (
                  <View style={styles.loadingBox}>
                    <ActivityIndicator color="#009A5E" size="small" />
                    <Text style={styles.loadingText}>
                      Buscando disciplinas, turmas e docentes da UnB...
                    </Text>
                  </View>
                ) : null}

                {buscaTodosAtiva && !carregandoTodos && erroTodos && !dadosTodos ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{erroTodos}</Text>
                  </View>
                ) : null}

                {buscaTodosAtiva && dadosTodos ? (
                  <View>
                    <View style={styles.resultsHeaderRow}>
                      <View style={styles.resultsCountRow}>
                        <Text style={styles.resultsTotalCount}>
                          {todosDisciplinas.length === 0 &&
                          todosTurmas.length === 0 &&
                          todosDocentes.length === 0
                            ? 'Nenhum resultado rápido encontrado.'
                            : `${dadosTodos.total_disciplinas ?? todosDisciplinas.length} disc. • ${dadosTodos.total_turmas ?? todosTurmas.length} turmas • ${dadosTodos.total_docentes ?? todosDocentes.length} doc.`}
                        </Text>
                        {carregandoTodos ? (
                          <ActivityIndicator color="#009A5E" size="small" />
                        ) : null}
                      </View>
                      {Platform.OS === 'web' && !isMobile && itensAtivosCount > 0 ? (
                        <Text style={styles.kbdNavHint}>↑↓ navegar • Tab completar • ↵ busca geral</Text>
                      ) : null}
                    </View>

                    {todosDisciplinas.length === 0 &&
                    todosTurmas.length === 0 &&
                    todosDocentes.length === 0 ? (
                      <View style={styles.emptyStateBox}>
                        <Text style={styles.emptyStateTitle}>Nenhum resultado encontrado</Text>
                        <Text style={styles.emptyStateDesc}>
                          Tente buscar por outro código, sigla (ex.: C1, APC) ou ajuste os filtros.
                        </Text>
                      </View>
                    ) : (
                      <View>
                        {(() => {
                          const secoesVisiveis = ordemSecoesTodos.filter((sec) => {
                            if (sec === 'disciplinas') return todosDisciplinas.length > 0;
                            if (sec === 'turmas') return todosTurmas.length > 0;
                            return todosDocentes.length > 0;
                          });
                          let offset = 0;
                          return secoesVisiveis.map((sec, secIdx) => {
                            const ehUltimaSecao = secIdx === secoesVisiveis.length - 1;
                            if (sec === 'disciplinas') {
                              const start = offset;
                              offset += todosDisciplinas.length;
                              return (
                                <View key="sec-disc">
                                  <View style={styles.groupSubheader}>
                                    <Text style={styles.groupSubheaderText}>
                                      {intencaoTodos === 'docente'
                                        ? 'DISCIPLINAS LECIONADAS'
                                        : 'DISCIPLINAS'}
                                    </Text>
                                  </View>
                                  {todosDisciplinas.map((materia, idx) => (
                                    <ItemMateriaCard
                                      key={`todos-mat-${materia.codigo_materia}-${materia.nivel_de_ensino ?? idx}`}
                                      materia={materia}
                                      isLast={ehUltimaSecao && idx === todosDisciplinas.length - 1}
                                      isSelected={navigatedWithArrows && start + idx === indiceSeguro}
                                      onPress={() => {
                                        salvarBuscaRecente(
                                          materia.codigo_materia,
                                          termoLimpo || materia.nome,
                                          'todos',
                                        );
                                        onSelectMateria(
                                          materia.codigo_materia,
                                          nivelDaApi(materia.nivel_de_ensino) ?? undefined,
                                        );
                                      }}
                                    />
                                  ))}
                                </View>
                              );
                            }
                            if (sec === 'turmas') {
                              const start = offset;
                              offset += todosTurmas.length;
                              return (
                                <View key="sec-turmas">
                                  <View style={[styles.groupSubheader, styles.groupSubheaderPurple]}>
                                    <Text style={[styles.groupSubheaderText, { color: '#5B21B6' }]}>
                                      {intencaoTodos === 'docente'
                                        ? 'TURMAS OFERECIDAS'
                                        : 'TURMAS'}
                                    </Text>
                                  </View>
                                  {todosTurmas.map((turma, idx) => (
                                    <ItemTurmaCard
                                      key={`todos-turma-${turma.id}`}
                                      turma={turma}
                                      isLast={ehUltimaSecao && idx === todosTurmas.length - 1}
                                      isSelected={navigatedWithArrows && start + idx === indiceSeguro}
                                      onPress={() => abrirTurmaItem(turma)}
                                    />
                                  ))}
                                </View>
                              );
                            }
                            const start = offset;
                            offset += todosDocentes.length;
                            return (
                              <View key="sec-doc">
                                <View style={[styles.groupSubheader, styles.groupSubheaderBlue]}>
                                  <Text style={[styles.groupSubheaderText, { color: '#1349EB' }]}>
                                    DOCENTES
                                  </Text>
                                </View>
                                {todosDocentes.map((professor, idx) => (
                                  <ItemProfessorCard
                                    key={`todos-prof-${professor.id}`}
                                    professor={professor}
                                    isLast={ehUltimaSecao && idx === todosDocentes.length - 1}
                                    isSelected={navigatedWithArrows && start + idx === indiceSeguro}
                                    onPress={() => {
                                      salvarBuscaRecente(
                                        formatarNomeProfessor(professor.nome_completo),
                                        termoLimpo || professor.nome_completo,
                                        'todos',
                                      );
                                      onSelectProfessor?.(professor.slug || professor.id, 'pesquisa');
                                    }}
                                  />
                                ))}
                              </View>
                            );
                          });
                        })()}
                      </View>
                    )}
                  </View>
                ) : null}

                {/* DISCIPLINAS */}
                {buscaDisciplinasAtiva && carregandoDisciplinas && !dadosDisciplinas ? (
                  <View style={styles.loadingBox}>
                    <ActivityIndicator color="#009A5E" size="small" />
                    <Text style={styles.loadingText}>Buscando disciplinas da UnB...</Text>
                  </View>
                ) : null}

                {buscaDisciplinasAtiva && !carregandoDisciplinas && erroDisciplinas && !dadosDisciplinas ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{erroDisciplinas}</Text>
                  </View>
                ) : null}

                {buscaDisciplinasAtiva && dadosDisciplinas ? (
                  <View>
                    <View style={styles.resultsHeaderRow}>
                      <Text style={styles.resultsTotalCount}>
                        {dadosDisciplinas.total_estimado === 0
                          ? 'Nenhuma disciplina encontrada.'
                          : `${dadosDisciplinas.total_estimado} ${
                              dadosDisciplinas.total_estimado === 1
                                ? 'disciplina encontrada'
                                : 'disciplinas encontradas'
                            }`}
                      </Text>
                      {carregandoDisciplinas ? (
                        <ActivityIndicator color="#009A5E" size="small" />
                      ) : null}
                    </View>
                    {itensDisciplinas.length === 0 ? (
                      <View style={styles.emptyStateBox}>
                        <Text style={styles.emptyStateTitle}>Nenhuma disciplina encontrada</Text>
                        <Text style={styles.emptyStateDesc}>
                          Tente buscar por código, sigla ou relaxar os filtros de nível/horas.
                        </Text>
                      </View>
                    ) : (
                      itensDisciplinas.map((materia, idx, arr) => (
                        <ItemMateriaCard
                          key={`${materia.codigo_materia}-${materia.nivel_de_ensino ?? idx}`}
                          materia={materia}
                          isLast={idx === arr.length - 1}
                          isSelected={navigatedWithArrows && idx === indiceSeguro}
                          onPress={() => {
                            salvarBuscaRecente(
                              materia.codigo_materia,
                              termoLimpo || materia.nome,
                              'disciplinas',
                            );
                            onSelectMateria(
                              materia.codigo_materia,
                              nivelDaApi(materia.nivel_de_ensino) ?? undefined,
                            );
                          }}
                        />
                      ))
                    )}
                  </View>
                ) : null}

                {/* TURMAS */}
                {buscaTurmasAtiva && carregandoTurmas && !dadosTurmas ? (
                  <View style={styles.loadingBox}>
                    <ActivityIndicator color="#7C3AED" size="small" />
                    <Text style={styles.loadingText}>Buscando turmas ofertadas...</Text>
                  </View>
                ) : null}

                {buscaTurmasAtiva && !carregandoTurmas && erroTurmas && !dadosTurmas ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{erroTurmas}</Text>
                  </View>
                ) : null}

                {buscaTurmasAtiva && dadosTurmas ? (
                  <View>
                    <View style={styles.resultsHeaderRow}>
                      <Text style={styles.resultsTotalCount}>
                        {dadosTurmas.total_estimado === 0
                          ? 'Nenhuma turma encontrada.'
                          : `${dadosTurmas.total_estimado} ${
                              dadosTurmas.total_estimado === 1
                                ? 'turma encontrada'
                                : 'turmas encontradas'
                            }`}
                      </Text>
                      {carregandoTurmas ? (
                        <ActivityIndicator color="#7C3AED" size="small" />
                      ) : null}
                    </View>
                    {itensTurmas.length === 0 ? (
                      <View style={styles.emptyStateBox}>
                        <Text style={styles.emptyStateTitle}>Nenhuma turma encontrada</Text>
                        <Text style={styles.emptyStateDesc}>
                          Tente buscar por código da matéria, horário (ex.: 24M12) ou professor.
                        </Text>
                      </View>
                    ) : (
                      itensTurmas.map((turma, idx, arr) => (
                        <ItemTurmaCard
                          key={turma.id}
                          turma={turma}
                          isLast={idx === arr.length - 1}
                          isSelected={navigatedWithArrows && idx === indiceSeguro}
                          onPress={() => abrirTurmaItem(turma)}
                        />
                      ))
                    )}
                  </View>
                ) : null}

                {/* DOCENTES */}
                {buscaDocentesAtiva && carregandoDocentes && !dadosDocentes ? (
                  <View style={styles.loadingBox}>
                    <ActivityIndicator color="#1349EB" size="small" />
                    <Text style={styles.loadingText}>Buscando no corpo docente da UnB...</Text>
                  </View>
                ) : null}

                {buscaDocentesAtiva && !carregandoDocentes && erroDocentes && !dadosDocentes ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{erroDocentes}</Text>
                  </View>
                ) : null}

                {buscaDocentesAtiva && dadosDocentes ? (
                  <View>
                    <View style={styles.resultsHeaderRow}>
                      <Text style={styles.resultsTotalCount}>
                        {dadosDocentes.total_estimado === 0
                          ? 'Nenhum docente encontrado.'
                          : `${dadosDocentes.total_estimado} ${
                              dadosDocentes.total_estimado === 1
                                ? 'docente encontrado'
                                : 'docentes encontrados'
                            }`}
                      </Text>
                      {carregandoDocentes ? (
                        <ActivityIndicator color="#1349EB" size="small" />
                      ) : null}
                    </View>
                    {itensDocentes.length === 0 ? (
                      <View style={styles.emptyStateBox}>
                        <Text style={styles.emptyStateTitle}>Nenhum docente encontrado</Text>
                        <Text style={styles.emptyStateDesc}>
                          Tente buscar por parte do nome ou sem acentos.
                        </Text>
                      </View>
                    ) : (
                      itensDocentes.map((professor, idx, arr) => (
                        <ItemProfessorCard
                          key={professor.id}
                          professor={professor}
                          isLast={idx === arr.length - 1}
                          isSelected={navigatedWithArrows && idx === indiceSeguro}
                          onPress={() => {
                            salvarBuscaRecente(
                              formatarNomeProfessor(professor.nome_completo),
                              termoLimpo || professor.nome_completo,
                              'docentes',
                            );
                            onSelectProfessor?.(professor.slug || professor.id, 'pesquisa');
                          }}
                        />
                      ))
                    )}
                  </View>
                ) : null}

                {/* IA */}
                {activeTab === 'ia' && termoLimpo.length > 0 ? (
                  <View style={styles.iaBox}>
                    <View style={styles.iaIconCircle}>
                      <Zap size={18} color="#FFFFFF" strokeWidth={2.4} />
                    </View>
                    <View style={styles.iaTexts}>
                      <Text style={styles.iaTitle}>Pesquisa Inteligente UnBook IA</Text>
                      <Text style={styles.iaDesc}>
                        {`Pronto para analisar "${termoLimpo}" com foco em grade semestral sem choque de horários.`}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* RODAPÉ PARA ABRIR A ABA GERAL (/busca) */}
                {activeTab !== 'ia' && (termoLimpo.length > 0 || temFiltroBackend) ? (
                  <Pressable
                    onPress={submeterBuscaGeral}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.verTodosFooter,
                      pressed && styles.verTodosFooterPressed,
                    ]}
                  >
                    <Text style={styles.verTodosFooterText}>
                      {`Ver panorama completo e todos os resultados${
                        termoLimpo ? ` para "${termoLimpo}"` : ''
                      }`}
                    </Text>
                    <ArrowRight size={15} color={categoryColors.main} strokeWidth={2.6} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>

        {/* PESQUISAS RECENTES + 4 CARDS DE CATEGORIA (REFERÊNCIA) */}
        {!emBusca ? (
          <>
            <View style={[styles.recentSearchesRow, isMobile && styles.recentSearchesRowMobile]}>
              <Text style={styles.recentSearchesLabel}>PESQUISAS RECENTES:</Text>
              <View style={styles.recentPillsWrapper}>
                {recentSearches.map((item, idx) => (
                  <Pressable
                    key={`${item.label}-${idx}`}
                    accessibilityRole="button"
                    onPress={() => handleRecentSearch(item.query, item.tab)}
                    style={({ pressed }) => [
                      styles.recentPill,
                      pressed && styles.recentPillPressed,
                    ]}
                  >
                    <Text style={styles.recentPillText}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={[styles.catGrid, isCompactCards && styles.catGridCompact]}>
              {CATEGORIA_CARDS.map((card) => (
                <CategoryCardItem
                  key={card.tab}
                  card={card}
                  ativo={activeTab === card.tab}
                  isCompact={isCompactCards}
                  reducedMotion={reducedMotion}
                  onPress={() => selecionarCardCategoria(card.tab)}
                />
              ))}
            </View>
          </>
        ) : null}

        {/* LINK RODAPÉ */}
        <Pressable
          accessibilityRole="link"
          onPress={handleOpenCaptureDocs}
          style={styles.captureInfoRow}
        >
          <Text style={styles.captureInfoText}>
            FERRAMENTA DE CAPTURA UNBOOK,{' '}
            <Text style={styles.captureInfoLink}>COMO FUNCIONA?</Text>
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    paddingVertical: 88,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F5',
    ...(Platform.OS === 'web' ? ({ scrollMarginTop: '30px' } as object) : {}),
  },
  sectionWrapperMobile: {
    paddingVertical: 56,
    paddingHorizontal: 16,
  },
  centerContainer: {
    width: '100%',
    maxWidth: 960,
    alignItems: 'center',
    position: 'relative',
    zIndex: 2,
  },
  topBadgeWrapper: {
    marginBottom: 16,
  },
  topBadge: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 16,
    paddingVertical: 4.5,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web' ? ({ boxShadow: '2px 2px 0px #1F1F1F' } as object) : {}),
  },
  topBadgeText: {
    color: theme.colors.white,
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 1.2,
  },
  mainTitle: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 10,
    maxWidth: 680,
  },
  mainTitleMobile: {
    fontSize: 24,
    lineHeight: 32,
  },
  mainTitleGreen: {
    color: theme.colors.secondary,
  },
  mainSubtitle: {
    fontSize: 14.5,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 30,
    maxWidth: 540,
    lineHeight: 22,
    fontWeight: '500',
  },
  mainSubtitleMobile: {
    fontSize: 13,
    marginBottom: 22,
  },
  searchBoxCard: {
    width: '100%',
    maxWidth: 820,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4.5, height: 4.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginBottom: 18,
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ boxShadow: '4.5px 4.5px 0px #1F1F1F' } as object) : {}),
  },
  searchBoxCardMobile: {
    shadowOffset: { width: 3, height: 3 },
    ...(Platform.OS === 'web' ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as object) : {}),
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: theme.colors.white,
    gap: 12,
  },
  searchIconWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputFieldWrapper: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
  },
  ghostTextOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    fontSize: 16,
    fontWeight: '700',
    color: '#B5B8BF',
  },
  ghostTextHiddenPrefix: {
    color: 'transparent',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.dark,
    padding: 0,
    margin: 0,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  slashHintPill: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slashHintText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9CA3AF',
  },
  clearInputBtn: {
    padding: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.dark,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 10,
    flexWrap: 'wrap',
  },
  toolbarRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
  },
  toolbarLeftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  semestreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
  },
  semestreBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  escopoNeutroPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(31,31,31,0.22)',
  },
  escopoNeutroText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  escopoAtivoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5.5,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  escopoAtivoText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  toolbarRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'flex-end',
  },
  toolbarRightActionsMobile: {
    justifyContent: 'space-between',
    width: '100%',
  },
  filtrosButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 7,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
          cursor: 'pointer',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '150ms',
        } as object)
      : {}),
  },
  filtrosButtonActive: {
    transform: [{ translateY: 1 }],
  },
  filtrosButtonPressed: {
    opacity: 0.85,
  },
  filtrosButtonText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  filtrosCountBadge: {
    minWidth: 17,
    height: 17,
    borderRadius: 2,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtrosCountText: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
  },
  filtrosArrow: {
    fontSize: 8.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  pesquisarButton: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 18,
    paddingVertical: 7,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 2.5, height: 2.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2.5px 2.5px 0px #1F1F1F',
          cursor: 'pointer',
          transitionProperty: 'transform, box-shadow, background-color',
          transitionDuration: '150ms',
        } as object)
      : {}),
  },
  pesquisarButtonHovered: {
    backgroundColor: '#F6CD35',
    transform: [{ translateY: -1.5 }],
  },
  pesquisarButtonPressed: {
    transform: [{ translateY: 1 }],
  },
  pesquisarButtonText: {
    color: theme.colors.dark,
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  contextToolTray: {
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  resultsArea: {
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.dark,
    padding: 12,
  },
  resultsInnerBox: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    overflow: 'hidden',
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 8,
  },
  resultsCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultsTotalCount: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#374151',
  },
  kbdNavHint: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6B7280',
  },
  groupSubheader: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    backgroundColor: '#EAF7F0',
    borderBottomWidth: 1,
    borderBottomColor: '#D1FAE5',
  },
  groupSubheaderPurple: {
    backgroundColor: '#F5F0FF',
    borderBottomColor: '#DDD6FE',
  },
  groupSubheaderBlue: {
    backgroundColor: '#EEF4FF',
    borderBottomColor: '#BFDBFE',
  },
  groupSubheaderText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.7,
  },
  noticeBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FEFCE8',
    borderBottomWidth: 1,
    borderBottomColor: '#FEF08A',
  },
  noticeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#854D0E',
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 20,
  },
  loadingText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4B5563',
  },
  errorBox: {
    padding: 16,
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  emptyStateBox: {
    padding: 22,
    alignItems: 'center',
    gap: 4,
  },
  emptyStateTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  emptyStateDesc: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  iaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFF4EB',
  },
  iaIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iaTexts: {
    flex: 1,
    gap: 2,
  },
  iaTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  iaDesc: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
  },
  verTodosFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#FAF9F5',
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  verTodosFooterPressed: {
    backgroundColor: '#F3EBE4',
  },
  verTodosFooterText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  recentSearchesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 820,
    marginBottom: 22,
    flexWrap: 'wrap',
    gap: 10,
  },
  recentSearchesRowMobile: {
    justifyContent: 'flex-start',
    marginBottom: 18,
  },
  recentSearchesLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.8,
  },
  recentPillsWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  recentPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, background-color',
          transitionDuration: '140ms',
        } as object)
      : {}),
  },
  recentPillPressed: {
    backgroundColor: '#FAF9F5',
    transform: [{ scale: 0.97 }],
  },
  recentPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  catGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 820,
    gap: 14,
    marginBottom: 26,
  },
  catGridCompact: {
    flexWrap: 'wrap',
    gap: 12,
  },
  catCard: {
    flex: 1,
    minWidth: 170,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'space-between',
    minHeight: 152,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '4px 4px 0px #1F1F1F',
          cursor: 'pointer',
          transitionProperty: 'transform, box-shadow, background-color, border-color',
          transitionDuration: '160ms',
        } as object)
      : {}),
  },
  catCardCompact: {
    flexBasis: '47%',
    minWidth: 145,
    minHeight: 138,
    paddingHorizontal: 13,
    paddingVertical: 13,
  },
  catCardHover: {
    transform: [{ translateY: -2 }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '5.5px 5.5px 0px #1F1F1F' } as object) : {}),
  },
  catCardPress: {
    transform: [{ translateY: 1 }, { scale: 0.98 }],
    ...(Platform.OS === 'web' ? ({ boxShadow: '1.5px 1.5px 0px #1F1F1F' } as object) : {}),
  },
  catCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  catCardIconBox: {
    width: 34,
    height: 34,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catAtivoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: theme.colors.dark,
    borderRadius: 2,
  },
  catAtivoBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.5,
  },
  catCardBody: {
    gap: 5,
    flex: 1,
  },
  catCardTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  catCardDesc: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 17.5,
  },
  catCardFooter: {
    alignItems: 'flex-end',
    marginTop: 10,
  },
  captureInfoRow: {
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  captureInfoText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 1,
    textAlign: 'center',
  },
  captureInfoLink: {
    textDecorationLine: 'underline',
    color: '#4B5563',
    fontWeight: '900',
  },
});
