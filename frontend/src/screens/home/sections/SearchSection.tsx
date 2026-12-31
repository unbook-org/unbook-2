import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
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
import { CartoonButton } from '../../../components/CartoonButton';
import { GraphPaperBackground } from '../../../components/GraphPaperBackground';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import {
  SEMESTRE_BUSCA_ATUAL,
  getCategoryColors,
  rotuloAbaBusca,
  type FiltrosBuscaAvancados,
  type SearchTab,
} from '../../../constants/filtrosBusca';
import { curva } from '../../../constants/motion';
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
  mesclarResultadosInteligentes,
  type ItemBuscaMesclado,
} from '../../busca/componentes';

export { getCategoryColors, type SearchTab };

const ATRASO_AUTOCOMPLETE_MS = 250;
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

const TITULOS_PESQUISA: { antes: string; destaque: string; depois: string }[] = [
  { antes: 'Qual informação você ', destaque: 'gostaria de encontrar', depois: ' hoje?' },
  { antes: 'Qual matéria vai ', destaque: 'salvar seu semestre', depois: ' na UnB?' },
  { antes: 'Descubra a turma e o docente ', destaque: 'ideais para você', depois: '' },
  { antes: 'Pesquise turmas, ementas e ', destaque: 'avaliações reais', depois: ' da UnB' },
  { antes: 'O que você quer ', destaque: 'explorar no catálogo', depois: ' hoje?' },
];

interface SearchSectionProps {
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onSelectTurma?: (turma: AutocompleteTurmaItem) => void;
  onSelectProfessor?: (identifier: string, origemNome?: string) => void;
  onSubmitBuscaGeral?: (filtros: FiltrosBuscaAvancados) => void;
  onNavigateGuiaPesquisa?: () => void;
}

function CategoryCardItem({
  card,
  ativo,
  isCompact,
  isMobile,
  reducedMotion,
  onPress,
}: {
  card: CategoriaCardDef;
  ativo: boolean;
  isCompact: boolean;
  isMobile: boolean;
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

  if (isMobile) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: ativo }}
        accessibilityLabel={`Pesquisar em ${card.titulo}`}
        style={({ pressed }) => [
          styles.catCard,
          styles.catCardMobile,
          ativo && { backgroundColor: card.bgAtivo, borderColor: card.cor },
          pressed && styles.catCardPress,
        ]}
      >
        <View style={styles.catCardMobileTopRow}>
          <View style={[styles.catCardIconBox, { backgroundColor: card.cor }]}>
            {renderIcone()}
          </View>
          {ativo ? (
            <View style={[styles.catAtivoBadge, { backgroundColor: card.cor }]}>
              <Text style={styles.catAtivoBadgeText}>ATIVO</Text>
            </View>
          ) : (
            <ChevronRight size={16} color="#6B7280" strokeWidth={2.6} />
          )}
        </View>
        <Text style={styles.catCardTitleMobile} numberOfLines={1}>
          {card.titulo}
        </Text>
      </Pressable>
    );
  }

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
  onNavigateGuiaPesquisa,
}: SearchSectionProps) {
  const [tituloSorteado] = useState(
    () => TITULOS_PESQUISA[Math.floor(Math.random() * TITULOS_PESQUISA.length)],
  );
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const { usuario } = useAuth();
  const isMobile = width < 640;
  const isCompactCards = width < 768;
  const sectionMinHeight = isMobile
    ? Math.max(Math.round(height * 0.72), 540)
    : Math.max(Math.round(height * 0.84), 680);

  const inputRef = useRef<TextInput>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) {
        clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const focarInputPesquisa = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const el = document.getElementById('search-input-card');
      if (el) {
        el.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'center',
        });
      }
    }
    inputRef.current?.focus();
    if (focusTimerRef.current) {
      clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
  };

  const [termo, setTermo] = useState('');
  const [departamentoId, setDepartamentoId] = useState<string | null>(null);
  const [nivelEnsino, setNivelEnsino] = useState<string | null>(null);
  const [cargaHoraria, setCargaHoraria] = useState<string | null>(null);
  const [cursoManual, setCursoManual] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SearchTab>('todos');
  const [showFilterTray, setShowFilterTray] = useState(false);
  const [filterTrayAnim] = useState(() => new Animated.Value(0));
  const [renderFilterTray, setRenderFilterTray] = useState(false);
  const [cardsHiddenByFilter, setCardsHiddenByFilter] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [navigatedWithArrows, setNavigatedWithArrows] = useState(false);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(lerHistoricoRecente);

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
  const itensTodosMesclados: ItemBuscaMesclado[] = dadosTodos
    ? mesclarResultadosInteligentes({
        termo: termoLimpo,
        intencao: intencaoTodos,
        disciplinas: dadosTodos.disciplinas ?? [],
        turmas: dadosTodos.turmas ?? [],
        docentes: dadosTodos.docentes ?? [],
        maxItems: 6,
      })
    : [];
  const itensDisciplinas = dadosDisciplinas?.items.slice(0, MAX_RESULTADOS_VISIVEIS) ?? [];
  const itensTurmas = dadosTurmas?.items.slice(0, MAX_RESULTADOS_VISIVEIS) ?? [];
  const itensDocentes = dadosDocentes?.items.slice(0, MAX_RESULTADOS_VISIVEIS) ?? [];

  type ItemNavegavel = ItemBuscaMesclado;

  const itensNavegaveis: ItemNavegavel[] =
    activeTab === 'todos'
      ? itensTodosMesclados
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

  const definirFiltrosAbertos = (abrir: boolean) => {
    setShowFilterTray(abrir);
    filterTrayAnim.stopAnimation();
    if (abrir) {
      setRenderFilterTray(true);
      Animated.timing(filterTrayAnim, {
        toValue: 1,
        duration: reducedMotion ? 0 : 220,
        easing: curva.saida,
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished) {
          setCardsHiddenByFilter(true);
        }
      });
    } else {
      setCardsHiddenByFilter(false);
      Animated.timing(filterTrayAnim, {
        toValue: 0,
        duration: reducedMotion ? 0 : 200,
        easing: curva.padrao,
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished) {
          setRenderFilterTray(false);
        }
      });
    }
  };

  const escHandlerRef = useRef<() => void>(() => {});
  useEffect(() => {
    escHandlerRef.current = () => {
      if (
        termo.length > 0 ||
        temFiltroBackend ||
        cursoSelecionado.trim().length > 0 ||
        showFilterTray ||
        activeTab !== 'todos'
      ) {
        setTermo('');
        setDepartamentoId(null);
        setNivelEnsino(null);
        setCargaHoraria(null);
        setCursoManual('');
        setActiveTab('todos');
        definirFiltrosAbertos(false);
        setSelectedIndex(0);
        setNavigatedWithArrows(false);
        inputRef.current?.blur();
      }
    };
  });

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
        return;
      }
      if (e.key === 'Escape') {
        escHandlerRef.current();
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
    focarInputPesquisa();
  };

  const handleRecentSearch = (termoPesquisa: string, tab: SearchTab = 'todos') => {
    setActiveTab(tab);
    setTermo(termoPesquisa);
    setSelectedIndex(0);
    setNavigatedWithArrows(false);
    focarInputPesquisa();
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
      if (e.key === 'Escape') {
        e.preventDefault();
        escHandlerRef.current();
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
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem('unbook_pending_section', 'guia-pesquisa');
      } catch {
        // Ignora erro de storage
      }
      if (onNavigateGuiaPesquisa) {
        onNavigateGuiaPesquisa();
      } else {
        window.history.pushState({}, '', '/como-funciona');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
      window.dispatchEvent(new CustomEvent('unbook:scrolltosection', { detail: 'guia-pesquisa' }));
      return;
    }
    onNavigateGuiaPesquisa?.();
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
        <ScrollRevealView delayMs={0} offsetY={12}>
          <View style={styles.topBadgeWrapper}>
            <View style={styles.topBadge}>
              <Text style={styles.topBadgeText}>BUSCAR</Text>
            </View>
          </View>
        </ScrollRevealView>

        <ScrollRevealView delayMs={70} offsetY={18}>
          <Text style={[styles.mainTitle, isMobile && styles.mainTitleMobile]}>
            {tituloSorteado.antes}
            <Text style={styles.mainTitleGreen}>{tituloSorteado.destaque}</Text>
            {tituloSorteado.depois}
          </Text>
        </ScrollRevealView>

        <ScrollRevealView delayMs={130} offsetY={14}>
          <Text style={[styles.mainSubtitle, isMobile && styles.mainSubtitleMobile]}>
            Descubra disciplinas, turmas, professores e monte sua grade da UnB
          </Text>
        </ScrollRevealView>

        {/* CAIXA DE PESQUISA NEO-BRUTALISTA */}
        <ScrollRevealView
          delayMs={180}
          offsetY={16}
          style={[
            styles.searchRevealWrap,
            showFilterTray && styles.searchRevealWrapOpen,
          ]}
        >
        <View
          nativeID="search-input-card"
          // @ts-ignore - ID para ancoragem suave ao selecionar categoria
          id="search-input-card"
          style={[
            styles.searchBoxCard,
            isMobile && styles.searchBoxCardMobile,
            showFilterTray && styles.searchBoxCardOpen,
          ]}
        >
          <View style={[styles.inputArea, isMobile && styles.inputAreaMobile]}>
            <View style={styles.searchIconWrapper}>
              <Search size={19} color={theme.colors.dark} strokeWidth={2.5} />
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
                style={[styles.textInput, isMobile && styles.textInputMobile]}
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

          {/* BARRA INFERIOR: SEMESTRE + ESCOPO | FILTROS + PESQUISAR */}
          <View
            style={[
              styles.metaStrip,
              {
                backgroundColor: activeTab === 'todos' ? '#F4F7FF' : categoryColors.bg,
              },
              isMobile && styles.metaStripMobile,
            ]}
          >
            <View style={styles.toolbarLeftMeta}>
              <View style={styles.metaSemestreInline}>
                <Calendar size={12} color={theme.colors.secondary} strokeWidth={2.4} />
                <Text style={styles.metaSemestreText}>
                  {`Semestre ${SEMESTRE_BUSCA_ATUAL}`}
                </Text>
              </View>

              <Text style={styles.metaDot}>·</Text>

              {activeTab === 'todos' ? (
                <Text style={styles.metaScopeText}>Todos</Text>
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
                    {rotuloAbaBusca(activeTab)}
                  </Text>
                  <X size={10} color="#FFFFFF" strokeWidth={2.8} />
                </Pressable>
              )}

              {filtrosAtivosCount > 0 ? (
                <Pressable
                  onPress={limparTodosFiltros}
                  accessibilityRole="button"
                  style={styles.metaClearBtn}
                >
                  <Text style={styles.metaClearText}>
                    {`Limpar filtros (${filtrosAtivosCount})`}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View
              style={[
                styles.inlineActions,
                isMobile && styles.inlineActionsMobile,
              ]}
            >
              <CartoonButton
                variant={showFilterTray ? 'dark' : 'white'}
                appearance={showFilterTray ? 'solid' : 'outline'}
                size={isMobile ? 'sm' : 'xs'}
                height={isMobile ? 40 : undefined}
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
                onPress={() => definirFiltrosAbertos(!showFilterTray)}
                style={isMobile ? styles.actionBtnFlex : undefined}
              >
                Filtros
              </CartoonButton>

              <CartoonButton
                variant="primary"
                size={isMobile ? 'sm' : 'xs'}
                height={isMobile ? 40 : undefined}
                uppercase={false}
                leftIcon={<Search size={12} color={theme.colors.white} strokeWidth={2.5} />}
                onPress={submeterBuscaGeral}
                style={isMobile ? styles.actionBtnFlex : undefined}
              >
                Pesquisar
              </CartoonButton>
            </View>
          </View>

          {/* BANDEJA DE FILTROS */}
          {renderFilterTray ? (
            <Animated.View
              style={[
                styles.contextToolTray,
                isMobile && styles.contextToolTrayMobile,
                {
                  backgroundColor: categoryColors.bg,
                  opacity: filterTrayAnim,
                  transform: [
                    {
                      translateY: filterTrayAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [reducedMotion ? 0 : -12, 0],
                      }),
                    },
                  ],
                },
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
            </Animated.View>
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
                          {itensTodosMesclados.length === 0
                            ? 'Nenhum resultado rápido encontrado.'
                            : `${dadosTodos.total_disciplinas ?? 0} disc. • ${dadosTodos.total_turmas ?? 0} turmas • ${dadosTodos.total_docentes ?? 0} doc.`}
                        </Text>
                        {carregandoTodos ? (
                          <ActivityIndicator color="#009A5E" size="small" />
                        ) : null}
                      </View>
                      {Platform.OS === 'web' && !isMobile && itensAtivosCount > 0 ? (
                        <Text style={styles.kbdNavHint}>↑↓ navegar • Tab completar • Esc cancelar • ↵ busca geral</Text>
                      ) : null}
                    </View>

                    {itensTodosMesclados.length === 0 ? (
                      <View style={styles.emptyStateBox}>
                        <Text style={styles.emptyStateTitle}>Nenhum resultado encontrado</Text>
                        <Text style={styles.emptyStateDesc}>
                          Tente buscar por outro código, sigla (ex.: C1, APC) ou ajuste os filtros.
                        </Text>
                      </View>
                    ) : (
                      <View>
                        {itensTodosMesclados.map((entry, idx) => {
                          const isLast = idx === itensTodosMesclados.length - 1;
                          const isSelected = navigatedWithArrows && idx === indiceSeguro;
                          if (entry.kind === 'materia') {
                            const materia = entry.item;
                            return (
                              <ItemMateriaCard
                                key={`todos-mat-${materia.codigo_materia}-${materia.nivel_de_ensino ?? idx}`}
                                materia={materia}
                                showTypeBadge
                                isLast={isLast}
                                isSelected={isSelected}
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
                            );
                          }
                          if (entry.kind === 'turma') {
                            const turma = entry.item;
                            return (
                              <ItemTurmaCard
                                key={`todos-turma-${turma.id}`}
                                turma={turma}
                                showTypeBadge
                                isLast={isLast}
                                isSelected={isSelected}
                                onPress={() => abrirTurmaItem(turma)}
                              />
                            );
                          }
                          const professor = entry.item;
                          return (
                            <ItemProfessorCard
                              key={`todos-prof-${professor.id}`}
                              professor={professor}
                              showTypeBadge
                              isLast={isLast}
                              isSelected={isSelected}
                              onPress={() => {
                                salvarBuscaRecente(
                                  formatarNomeProfessor(professor.nome_completo),
                                  termoLimpo || professor.nome_completo,
                                  'todos',
                                );
                                onSelectProfessor?.(professor.slug || professor.id, 'pesquisa');
                              }}
                            />
                          );
                        })}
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
        </ScrollRevealView>

        {/* PESQUISAS RECENTES + 4 CARDS DE CATEGORIA (REFERÊNCIA) */}
        {!emBusca ? (
          <>
            <ScrollRevealView delayMs={220} offsetY={12} style={styles.recentRevealWrap}>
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
            </ScrollRevealView>

            {!cardsHiddenByFilter ? (
              <Animated.View
                pointerEvents={showFilterTray ? 'none' : 'auto'}
                style={[
                  styles.catGridAnimatedWrap,
                  {
                    opacity: filterTrayAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0],
                    }),
                    transform: [
                      {
                        translateY: filterTrayAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, reducedMotion ? 0 : 14],
                        }),
                      },
                      {
                        scale: filterTrayAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, reducedMotion ? 1 : 0.97],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={[styles.catGrid, isCompactCards && styles.catGridCompact]}>
                  {CATEGORIA_CARDS.map((card, idx) => (
                    <ScrollRevealView
                      key={card.tab}
                      delayMs={240 + idx * 75}
                      offsetY={20}
                      style={[
                        styles.catCardReveal,
                        isCompactCards && styles.catCardRevealCompact,
                      ]}
                    >
                      <CategoryCardItem
                        card={card}
                        ativo={activeTab === card.tab}
                        isCompact={isCompactCards}
                        isMobile={isMobile}
                        reducedMotion={reducedMotion}
                        onPress={() => selecionarCardCategoria(card.tab)}
                      />
                    </ScrollRevealView>
                  ))}
                </View>
              </Animated.View>
            ) : null}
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
    maxWidth: 1120,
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
    maxWidth: 480,
    ...(Platform.OS === 'web' ? ({ textWrap: 'balance' } as object) : {}),
  },
  mainTitleMobile: {
    fontSize: 25,
    lineHeight: 31,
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
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 22,
  },
  searchBoxCard: {
    width: '100%',
    maxWidth: 920,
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
  searchBoxCardOpen: {
    overflow: 'visible',
    zIndex: 30,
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
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    gap: 10,
  },
  inputAreaMobile: {
    paddingHorizontal: 12,
    paddingVertical: 12,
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
    minWidth: 0,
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
  textInputMobile: {
    fontSize: 16,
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
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 10,
    flexWrap: 'wrap',
  },
  metaStripMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  toolbarLeftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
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
  metaDot: {
    fontSize: 12,
    fontWeight: '900',
    color: '#9CA3AF',
  },
  metaScopeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4B5563',
  },
  escopoAtivoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  escopoAtivoText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.white,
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
  contextToolTray: {
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.dark,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'visible',
    zIndex: 25,
  },
  contextToolTrayMobile: {
    padding: 12,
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
  catGridAnimatedWrap: {
    width: '100%',
    alignItems: 'center',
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
    maxWidth: 920,
    marginBottom: 22,
    flexWrap: 'wrap',
    gap: 10,
  },
  recentSearchesRowMobile: {
    justifyContent: 'flex-start',
    marginBottom: 18,
  },
  recentSearchesLabel: {
    fontSize: 12,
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
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  catGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 1080,
    gap: 14,
    marginBottom: 26,
  },
  catGridCompact: {
    flexWrap: 'wrap',
    gap: 12,
  },
  searchRevealWrap: {
    width: '100%',
    alignItems: 'center',
  },
  searchRevealWrapOpen: {
    zIndex: 30,
  },
  recentRevealWrap: {
    width: '100%',
    alignItems: 'center',
  },
  catCardReveal: {
    flex: 1,
    minWidth: 170,
  },
  catCardRevealCompact: {
    width: '48%',
    flexBasis: '48%',
    minWidth: 136,
    flexGrow: 0,
  },
  catCard: {
    width: '100%',
    height: '100%',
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
    minHeight: 138,
    paddingHorizontal: 13,
    paddingVertical: 13,
  },
  catCardMobile: {
    minHeight: 82,
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: 'center',
    gap: 8,
  },
  catCardMobileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  catCardTitleMobile: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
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
    fontSize: 12,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  captureInfoLink: {
    textDecorationLine: 'underline',
    color: '#4B5563',
    fontWeight: '900',
  },
});
