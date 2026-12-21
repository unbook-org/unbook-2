import React, { useState, useRef, useEffect } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  Linking,
} from 'react-native';
import Svg, { Path, Circle, Line, Defs, Pattern, Rect } from 'react-native-svg';
import { SeletorDepartamento } from '../../../components/SeletorDepartamento';
import { useConsulta } from '../../../hooks/useConsulta';
import {
  buscarAutocomplete,
  listarDepartamentos,
  type AutocompleteMateriaItem,
  type AutocompleteProfessorItem,
} from '../../../services/api';
import {
  formatarDepartamentoCurto,
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
  obterIniciaisDocente,
} from '../../../utils/formatadorTexto';
import { estiloNivelEnsino, nivelDaApi, type NivelEnsino } from '../../../utils/nivelEnsino';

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
  { label: 'Física 1', query: 'Física 1', tab: 'disciplinas' },
  { label: 'Estruturas', query: 'Estruturas de Dados', tab: 'disciplinas' },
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

export type SearchTab = 'todos' | 'disciplinas' | 'docentes' | 'ia';

export function getCategoryColors(tab: SearchTab) {
  switch (tab) {
    case 'todos':
    case 'disciplinas':
      return {
        main: '#009A5E',
        bg: '#EAF7F0',
        badgeBg: '#009A5E',
        badgeText: '#FFFFFF',
      };
    case 'docentes':
      return {
        main: '#1349EB',
        bg: '#EEF4FF',
        badgeBg: '#1349EB',
        badgeText: '#FFFFFF',
      };
    case 'ia':
      return {
        main: '#EA580C',
        bg: '#FFF4EB',
        badgeBg: '#EA580C',
        badgeText: '#FFFFFF',
      };
  }
}

interface SearchSectionProps {
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onSelectProfessor?: (identifier: string, origemNome?: string) => void;
}

// =========================================================================
// ÍCONES VETORIAIS NEO-BRUTALISTAS
// =========================================================================

function SearchIcon({ size = 20, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth="2.5" />
      <Line
        x1="16.5"
        y1="16.5"
        x2="21"
        y2="21"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function BookIcon({ size = 15, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function UserIcon({ size = 15, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth="2.4" />
    </Svg>
  );
}

function SparklesIcon({ size = 15, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M19 15l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5z"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function LightningIcon({ size = 15, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ChevronLeftIcon({ size = 15, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 18l-6-6 6-6"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ChevronRightIcon({ size = 15, color = '#9CA3AF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 18l6-6-6-6"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SlidersIcon({ size = 13, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="4" y1="21" x2="4" y2="14" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Line x1="4" y1="10" x2="4" y2="3" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Line x1="12" y1="21" x2="12" y2="12" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Line x1="12" y1="8" x2="12" y2="3" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Line x1="20" y1="21" x2="20" y2="16" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Line x1="20" y1="12" x2="20" y2="3" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Circle cx="4" cy="12" r="2" stroke={color} strokeWidth="2.4" fill="none" />
      <Circle cx="12" cy="10" r="2" stroke={color} strokeWidth="2.4" fill="none" />
      <Circle cx="20" cy="14" r="2" stroke={color} strokeWidth="2.4" fill="none" />
    </Svg>
  );
}

function MailIcon({ size = 13, color = '#4B5563' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="2" y="4" width="20" height="16" rx="2" stroke={color} strokeWidth="2.2" />
      <Path d="M22 6L12 13 2 6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function TipBulbIcon({ size = 15, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 18h6m-4 3h2M12 2a7 7 0 0 0-7 7c0 2.5 1.3 4.6 3.2 5.8.5.3.8.9.8 1.5v.7h6v-.7c0-.6.3-1.2.8-1.5C17.7 13.6 19 11.5 19 9a7 7 0 0 0-7-7z"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// =========================================================================
// FUNDO PAPEL QUADRICULADO (CADERNO MILLIMÉTRICO / GRAPH PAPER)
// =========================================================================

const GRID_TILE_SIZE = 36;

function GraphPaperBackground() {
  const [driftX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(driftX, {
        toValue: -GRID_TILE_SIZE,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    loop.start();
    return () => loop.stop();
  }, [driftX]);

  return (
    <View style={styles.graphPaperClip} pointerEvents="none">
      <Animated.View
        style={[
          styles.graphPaperTrack,
          { transform: [{ translateX: driftX }] },
        ]}
      >
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <Pattern
              id="search-graph-grid"
              width={GRID_TILE_SIZE}
              height={GRID_TILE_SIZE}
              patternUnits="userSpaceOnUse"
            >
              <Path
                d={`M ${GRID_TILE_SIZE} 0 L 0 0 0 ${GRID_TILE_SIZE}`}
                fill="none"
                stroke="rgba(0, 0, 0, 0.065)"
                strokeWidth="1"
              />
            </Pattern>
          </Defs>
          {/* Papel base branco suave */}
          <Rect width="100%" height="100%" fill="#FAF9F5" />
          {/* Grade milimétrica em movimento contínuo */}
          <Rect width="100%" height="100%" fill="url(#search-graph-grid)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

// =========================================================================
// COMPONENTE PRINCIPAL SEARCH SECTION
// =========================================================================

export function SearchSection({ onSelectMateria, onSelectProfessor }: SearchSectionProps) {
  const { width, height } = useWindowDimensions();
  const isMobile = width < 640;
  const sectionMinHeight = isMobile
    ? Math.max(Math.round(height * 0.72), 540)
    : Math.max(Math.round(height * 0.84), 680);

  const inputRef = useRef<TextInput>(null);

  const [termo, setTermo] = useState('');
  const [departamentoId, setDepartamentoId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SearchTab>('todos');
  const [showDeptSelector, setShowDeptSelector] = useState(false);
  const [showFilterTray, setShowFilterTray] = useState(false);
  const [exibirDicas, setExibirDicas] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(lerHistoricoRecente);

  const [pesquisarHovered, setPesquisarHovered] = useState(false);

  const termoLimpo = termo.trim();
  const termoCurto = termoLimpo.length > 0 && termoLimpo.length < MIN_CARACTERES_AUTOCOMPLETE;
  const emBusca = termoLimpo.length > 0 || departamentoId !== null;
  const buscaTodosAtiva =
    activeTab === 'todos' && !termoCurto && (termoLimpo.length > 0 || departamentoId !== null);
  const buscaAtiva =
    activeTab === 'disciplinas' && !termoCurto && (termoLimpo.length > 0 || departamentoId !== null);
  const buscaDocentesAtiva =
    activeTab === 'docentes' && !termoCurto && (termoLimpo.length > 0 || departamentoId !== null);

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
              limit: MAX_RESULTADOS_VISIVEIS,
            },
            sinal,
          )
      : null,
    [buscaTodosAtiva, termoLimpo, departamentoId],
    ATRASO_AUTOCOMPLETE_MS,
    true,
  );
  const { dados, carregando, erro } = useConsulta(
    buscaAtiva
      ? (sinal) =>
          buscarAutocomplete<AutocompleteMateriaItem>(
            {
              termo: termoLimpo,
              tipo: 'disciplinas',
              departamentoId,
              limit: MAX_RESULTADOS_VISIVEIS,
            },
            sinal,
          )
      : null,
    [buscaAtiva, termoLimpo, departamentoId],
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
  const deptoSelecionado = departamentos.dados?.find((d) => d.id === departamentoId);

  const todosDisciplinas = dadosTodos?.disciplinas?.slice(0, 3) ?? [];
  const todosDocentes = dadosTodos?.docentes?.slice(0, 2) ?? [];
  const itensVisiveisDisciplinas = dados ? dados.items.slice(0, MAX_RESULTADOS_VISIVEIS) : [];
  const itensVisiveisDocentes = dadosDocentes
    ? dadosDocentes.items.slice(0, MAX_RESULTADOS_VISIVEIS)
    : [];

  type ItemNavegavel =
    | { kind: 'materia'; item: AutocompleteMateriaItem }
    | { kind: 'professor'; item: AutocompleteProfessorItem };

  const itensNavegaveis: ItemNavegavel[] =
    activeTab === 'todos'
      ? [
          ...todosDisciplinas.map((item) => ({ kind: 'materia' as const, item })),
          ...todosDocentes.map((item) => ({ kind: 'professor' as const, item })),
        ]
      : activeTab === 'disciplinas'
      ? itensVisiveisDisciplinas.map((item) => ({ kind: 'materia' as const, item }))
      : activeTab === 'docentes'
      ? itensVisiveisDocentes.map((item) => ({ kind: 'professor' as const, item }))
      : [];

  const itensAtivosCount = itensNavegaveis.length;
  const indiceSeguro = itensAtivosCount > 0 ? Math.min(selectedIndex, itensAtivosCount - 1) : 0;

  // Calcula o texto alvo para autocompletar com Tab a partir do item selecionado na lista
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

  // Atalho global '/' na Web para focar rapidamente no input de busca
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
  };

  const alterarDepartamento = (novoDepartamentoId: string | null) => {
    setDepartamentoId(novoDepartamentoId);
    setSelectedIndex(0);
  };

  const handleRecentSearch = (termoPesquisa: string, tab: SearchTab = 'disciplinas') => {
    setActiveTab(tab);
    setTermo(termoPesquisa);
    setSelectedIndex(0);
    inputRef.current?.focus();
  };

  const trocarAba = (tab: SearchTab) => {
    setActiveTab(tab);
    setSelectedIndex(0);
  };

  const aceitarSugestaoTab = () => {
    if (!textoAlvoTab) return;
    setTermo(textoAlvoTab);
    setSelectedIndex(0);
    inputRef.current?.focus();
  };

  const abrirItemSelecionado = (idx: number) => {
    const selecionado = itensNavegaveis[idx];
    if (!selecionado) return;
    if (selecionado.kind === 'materia') {
      const mat = selecionado.item;
      salvarBuscaRecente(mat.codigo_materia, termoLimpo || mat.nome, 'todos');
      onSelectMateria(mat.codigo_materia, nivelDaApi(mat.nivel_de_ensino) ?? undefined);
    } else {
      const prof = selecionado.item;
      salvarBuscaRecente(formatarNomeProfessor(prof.nome_completo), termoLimpo || prof.nome_completo, 'todos');
      onSelectProfessor?.(prof.slug || prof.id, 'pesquisa');
    }
  };

  // Ref sempre atualizada com o handler de teclado para listener nativo no <input> na Web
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
        setSelectedIndex((prev) => (prev + 1) % itensAtivosCount);
        return;
      }
      if (e.key === 'ArrowUp' && itensAtivosCount > 0) {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + itensAtivosCount) % itensAtivosCount);
        return;
      }
      if (e.key === 'Enter' && itensAtivosCount > 0) {
        e.preventDefault();
        abrirItemSelecionado(indiceSeguro);
        return;
      }
      if (e.key === 'Escape' && emBusca) {
        e.preventDefault();
        setTermo('');
        setDepartamentoId(null);
        setSelectedIndex(0);
      }
    };
  });

  // Listener nativo de keydown no DOM do TextInput na Web (RN Web não repassa onKeyDown confiavelmente)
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
      case 'todos':
        return 'Busque disciplinas, códigos ou professores (ex.: Física 1, C1, MAT0025)...';
      case 'disciplinas':
        return 'Ex.: FÍSICA 1, Cálculo, CIC0004, Estruturas...';
      case 'docentes':
        return 'Ex.: Prof. Alberto, Carla, Departamento...';
      case 'ia':
        return 'Ex.: Quais matérias puxar no 3º semestre de CC?';
      default:
        return 'Digite sua busca...';
    }
  };

  const RECENT_SEARCHES = recentSearches;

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
      {/* Fundo quadriculado milimétrico (estilo caderno de exatas) */}
      <GraphPaperBackground />

      <View style={styles.centerContainer}>
        {/* ========================================================================= */}
        {/* BADGE SUPERIOR 'BUSCAR' */}
        {/* ========================================================================= */}
        <View style={styles.topBadgeWrapper}>
          <View style={styles.topBadge}>
            <Text style={styles.topBadgeText}>BUSCAR</Text>
          </View>
        </View>

        {/* ========================================================================= */}
        {/* TÍTULO PRINCIPAL E SUBTÍTULO */}
        {/* ========================================================================= */}
        <Text style={[styles.mainTitle, isMobile && styles.mainTitleMobile]}>
          Qual informação você{' '}
          <Text style={styles.mainTitleGreen}>gostaria de encontrar</Text> hoje?
        </Text>

        <Text style={[styles.mainSubtitle, isMobile && styles.mainSubtitleMobile]}>
          Descubra informações sobre disciplinas, professores e muito mais
        </Text>

        {/* ========================================================================= */}
        {/* CAIXA DE PESQUISA NEO-BRUTALISTA */}
        {/* ========================================================================= */}
        <View style={[styles.searchBoxCard, isMobile && styles.searchBoxCardMobile]}>
          {/* Linha Superior: Campo de Input de Texto */}
          <View style={styles.inputArea}>
            <View style={styles.searchIconWrapper}>
              <SearchIcon size={20} color="#1F1F1F" />
            </View>

            <View style={styles.inputFieldWrapper}>
              {/* Texto fantasma inline do item selecionado (pressione Tab para completar) */}
              {Platform.OS === 'web' && ghostSuffix && termo.length > 0 && (
                <Text style={styles.ghostTextOverlay} numberOfLines={1} pointerEvents="none">
                  <Text style={styles.ghostTextHiddenPrefix}>{termo}</Text>
                  {ghostSuffix}
                </Text>
              )}

              <TextInput
                ref={inputRef}
                value={termo}
                onChangeText={alterarTermo}
                onSubmitEditing={() => {
                  if (itensAtivosCount > 0) {
                    abrirItemSelecionado(indiceSeguro);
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

            {!emBusca && Platform.OS === 'web' && !isMobile && (
              <View style={styles.slashHintPill} pointerEvents="none">
                <Text style={styles.slashHintText}>/</Text>
              </View>
            )}

            {termo.length > 0 && (
              <Pressable
                onPress={() => alterarTermo('')}
                style={styles.clearInputBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpar texto digitado"
              >
                <Text style={styles.clearInputText}>✕</Text>
              </Pressable>
            )}
          </View>

          {/* Barra Inferior: Abas de Filtros + Botões Limpar e Pesquisar */}
          <View
            style={[
              styles.toolbarRow,
              { backgroundColor: categoryColors.bg },
              isMobile && styles.toolbarRowMobile,
            ]}
          >
            {/* Abas de Categorias */}
            <View style={[styles.filterTabsRow, isMobile && styles.filterTabsRowMobile]}>
              <Pressable
                accessibilityRole="tab"
                onPress={() => trocarAba('todos')}
                style={({ pressed }) => [
                  styles.filterTab,
                  activeTab === 'todos'
                    ? styles.filterTabDisciplinasActive
                    : styles.filterTabInactive,
                  pressed && styles.filterTabPressed,
                ]}
              >
                <SearchIcon
                  size={13}
                  color={activeTab === 'todos' ? '#FFFFFF' : '#1F1F1F'}
                />
                <Text
                  style={[
                    styles.filterTabText,
                    activeTab === 'todos'
                      ? styles.filterTabTextActive
                      : styles.filterTabTextInactive,
                  ]}
                >
                  TODOS
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="tab"
                onPress={() => trocarAba('disciplinas')}
                style={({ pressed }) => [
                  styles.filterTab,
                  activeTab === 'disciplinas'
                    ? styles.filterTabDisciplinasActive
                    : styles.filterTabInactive,
                  pressed && styles.filterTabPressed,
                ]}
              >
                <BookIcon
                  size={14}
                  color={activeTab === 'disciplinas' ? '#FFFFFF' : '#1F1F1F'}
                />
                <Text
                  style={[
                    styles.filterTabText,
                    activeTab === 'disciplinas'
                      ? styles.filterTabTextActive
                      : styles.filterTabTextInactive,
                  ]}
                >
                  DISCIPLINAS
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="tab"
                onPress={() => trocarAba('docentes')}
                style={({ pressed }) => [
                  styles.filterTab,
                  activeTab === 'docentes'
                    ? styles.filterTabDocentesActive
                    : styles.filterTabInactive,
                  pressed && styles.filterTabPressed,
                ]}
              >
                <UserIcon
                  size={14}
                  color={activeTab === 'docentes' ? '#FFFFFF' : '#1F1F1F'}
                />
                <Text
                  style={[
                    styles.filterTabText,
                    activeTab === 'docentes'
                      ? styles.filterTabTextActive
                      : styles.filterTabTextInactive,
                  ]}
                >
                  DOCENTES
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="tab"
                onPress={() => trocarAba('ia')}
                style={({ pressed }) => [
                  styles.filterTab,
                  activeTab === 'ia'
                    ? styles.filterTabIaActive
                    : styles.filterTabInactive,
                  pressed && styles.filterTabPressed,
                ]}
              >
                <LightningIcon
                  size={14}
                  color={activeTab === 'ia' ? '#FFFFFF' : '#1F1F1F'}
                />
                <Text
                  style={[
                    styles.filterTabText,
                    activeTab === 'ia'
                      ? styles.filterTabTextActive
                      : styles.filterTabTextInactive,
                  ]}
                >
                  PESQUISA INTELIGENTE
                </Text>
              </Pressable>
            </View>

            {/* Ações da Direita: FILTROS e PESQUISAR */}
            <View style={[styles.toolbarRightActions, isMobile && styles.toolbarRightActionsMobile]}>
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
                <SlidersIcon
                  size={13}
                  color={showFilterTray ? categoryColors.main : '#1F1F1F'}
                />
                <Text
                  style={[
                    styles.filtrosButtonText,
                    showFilterTray && { color: categoryColors.main },
                  ]}
                >
                  FILTROS
                </Text>
                {departamentoId !== null && <View style={styles.filtrosActiveDot} />}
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
                onPress={() => {
                  if (itensAtivosCount > 0) {
                    abrirItemSelecionado(Math.min(selectedIndex, itensAtivosCount - 1));
                  } else if (inputRef.current) {
                    inputRef.current.focus();
                  }
                }}
                onHoverIn={() => setPesquisarHovered(true)}
                onHoverOut={() => setPesquisarHovered(false)}
                style={({ pressed }) => [
                  styles.pesquisarButton,
                  pesquisarHovered && styles.pesquisarButtonHovered,
                  pressed && styles.pesquisarButtonPressed,
                ]}
              >
                <Text style={styles.pesquisarButtonText}>PESQUISAR</Text>
              </Pressable>
            </View>
          </View>

          {/* ========================================================================= */}
          {/* BANDEJA DINÂMICA DE FERRAMENTAS (EXPANDIDA VIA BOTÃO FILTROS OU CARDS) */}
          {/* ========================================================================= */}
          {showFilterTray && (
            <View
              style={[
                styles.contextToolTray,
                { backgroundColor: categoryColors.bg },
              ]}
            >
              {/* FERRAMENTA 1: TODOS / DISCIPLINAS -> FILTRO POR DEPARTAMENTO */}
              {(activeTab === 'todos' || activeTab === 'disciplinas') && (
                <View style={styles.toolTrayContent}>
                  <View style={styles.toolTrayHeader}>
                    <View style={[styles.toolTagBadge, { backgroundColor: '#009A5E' }]}>
                      <Text style={styles.toolTagBadgeText}>FILTRO DE DEPARTAMENTO</Text>
                    </View>
                  <Text style={styles.toolTraySubtitle}>
                    Filtre o catálogo por departamento da UnB ou use os atalhos:
                  </Text>
                </View>

                <View style={[styles.toolControlsRow, isMobile && styles.toolControlsRowMobile]}>
                  {/* Dropdown / Botão Seletor de Departamento */}
                  <Pressable
                    onPress={() => setShowDeptSelector((prev) => !prev)}
                    style={({ pressed }) => [
                      styles.deptSelectorBtn,
                      departamentoId !== null && styles.deptSelectorBtnActive,
                      pressed && styles.deptSelectorBtnPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Escolher departamento da UnB"
                  >
                    <Text
                      style={[
                        styles.deptSelectorBtnText,
                        departamentoId !== null && styles.deptSelectorBtnTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {departamentos.carregando
                        ? 'Carregando departamentos...'
                        : deptoSelecionado
                        ? `${deptoSelecionado.codigo} — ${formatarNomeDepartamentoLimpo(deptoSelecionado.nome)}`
                        : 'Filtrar por Departamento UnB ▾'}
                    </Text>
                    <Text style={styles.deptSelectorBtnArrow}>
                      {showDeptSelector ? '▲' : '▼'}
                    </Text>
                  </Pressable>

                  {/* Botão Limpar Departamento */}
                  {departamentoId !== null && (
                    <Pressable
                      onPress={() => alterarDepartamento(null)}
                      style={styles.deptClearActionBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Limpar filtro de departamento"
                    >
                      <Text style={styles.deptClearActionText}>✕ Limpar Depto</Text>
                    </Pressable>
                  )}

                  {/* Atalhos Rápidos dos Departamentos mais buscados */}
                  <View style={styles.quickDeptsGroup}>
                    {['Todos', 'CIC', 'MAT', 'FGA', 'IF', 'IQ', 'FT'].map((sigla) => {
                      const isTodos = sigla === 'Todos';
                      const dptoEncontrado = departamentos.dados?.find(
                        (d) =>
                          d.codigo.toUpperCase() === sigla ||
                          d.nome.toUpperCase().includes(sigla)
                      );
                      const isAtivo = isTodos
                        ? departamentoId === null
                        : dptoEncontrado && dptoEncontrado.id === departamentoId;

                      return (
                        <Pressable
                          key={sigla}
                          onPress={() => {
                            if (isTodos) {
                              alterarDepartamento(null);
                            } else if (dptoEncontrado) {
                              alterarDepartamento(
                                isAtivo ? null : dptoEncontrado.id
                              );
                            }
                          }}
                          style={({ pressed }) => [
                            styles.quickDeptChip,
                            isAtivo && styles.quickDeptChipGreenActive,
                            pressed && styles.quickDeptChipPressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Filtrar por ${sigla}`}
                        >
                          <Text
                            style={[
                              styles.quickDeptChipText,
                              isAtivo && styles.quickDeptChipTextActive,
                            ]}
                          >
                            {sigla}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Dropdown com a lista completa se expandido */}
                {showDeptSelector && (
                  <View style={styles.deptFullDropdownWrapper}>
                    <SeletorDepartamento
                      departamentos={departamentos.dados}
                      selecionadoId={departamentoId}
                      onSelecionar={(id) => {
                        alterarDepartamento(id);
                        setShowDeptSelector(false);
                      }}
                      carregando={departamentos.carregando}
                      erro={departamentos.erro}
                    />
                  </View>
                )}
              </View>
            )}

            {/* FERRAMENTA 2: DOCENTES -> FILTRO DE PROFESSORES */}
            {activeTab === 'docentes' && (
              <View style={styles.toolTrayContent}>
                <View style={styles.toolTrayHeader}>
                  <View style={[styles.toolTagBadge, { backgroundColor: '#1349EB' }]}>
                    <Text style={styles.toolTagBadgeText}>CORPO DOCENTE UnB</Text>
                  </View>
                  <Text style={styles.toolTraySubtitle}>
                    Filtros rápidos de titulação e departamentos de professores:
                  </Text>
                </View>

                <View style={styles.quickDeptsGroup}>
                  {[
                    { label: 'Todos', query: '' },
                    { label: 'Prof. Adjunto', query: 'Adjunto' },
                    { label: 'Prof. Titular', query: 'Titular' },
                    { label: 'Doutorado', query: 'Doutor' },
                    { label: 'Com Avaliações', query: 'Avaliações' },
                    { label: 'Ciência da Computação', query: 'Computação' },
                    { label: 'Matemática', query: 'Matemática' },
                  ].map((item, idx) => {
                    const isAtivo =
                      item.query === '' ? termo === '' : termo === item.query;
                    return (
                      <Pressable
                        key={idx}
                        onPress={() => alterarTermo(item.query)}
                        style={({ pressed }) => [
                          styles.quickDeptChip,
                          isAtivo && styles.quickDeptChipBlueActive,
                          pressed && styles.quickDeptChipPressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.quickDeptChipText,
                            isAtivo && styles.quickDeptChipTextActive,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* FERRAMENTA 4: PESQUISA INTELIGENTE -> MODELO IA */}
            {activeTab === 'ia' && (
              <View style={styles.toolTrayContent}>
                <View style={styles.toolTrayHeader}>
                  <View style={[styles.toolTagBadge, { backgroundColor: '#EA580C' }]}>
                    <Text style={styles.toolTagBadgeText}>PROMPTS UNBOOK IA</Text>
                  </View>
                  <Text style={styles.toolTraySubtitle}>
                    Clique em um atalho para preencher a pergunta para a IA:
                  </Text>
                </View>

                <View style={styles.quickDeptsGroup}>
                  {[
                    {
                      label: 'Montar Grade Sem Conflitos',
                      prompt:
                        'Montar grade semestral recomendada sem choque de horários',
                    },
                    {
                      label: 'Turmas com Menção Alta',
                      prompt:
                        'Quais turmas têm melhor média de notas e aprovação?',
                    },
                    {
                      label: 'Melhores Eletivas de Exatas',
                      prompt:
                        'Quais as melhores matérias optativas de exatas na UnB?',
                    },
                    {
                      label: 'Verificar Pré-requisitos',
                      prompt:
                        'Verificar cadeia de pré-requisitos para formatura',
                    },
                  ].map((item, idx) => {
                    const isAtivo = termo === item.prompt;
                    return (
                      <Pressable
                        key={idx}
                        onPress={() => alterarTermo(item.prompt)}
                        style={({ pressed }) => [
                          styles.quickDeptChip,
                          isAtivo && styles.quickDeptChipOrangeActive,
                          pressed && styles.quickDeptChipPressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.quickDeptChipText,
                            isAtivo && styles.quickDeptChipTextActive,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        )}
        {/* ========================================================================= */}
        {/* RESULTADOS COLADOS DINAMICAMENTE DENTRO DO CARD DE BUSCA (ATÉ 5 ITENS) */}
        {/* ========================================================================= */}
        {emBusca && (
          <View
            style={[
              styles.resultsArea,
              { backgroundColor: categoryColors.bg },
            ]}
          >
            <View style={styles.resultsInnerBox}>
            {termoCurto && departamentoId === null && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>
                  Digite pelo menos {MIN_CARACTERES_AUTOCOMPLETE} caracteres para ver os resultados.
                </Text>
              </View>
            )}

            {/* RESULTADOS DA ABA TODOS (UNIFICADA: DISCIPLINAS + DOCENTES RELACIONADOS) */}
            {buscaTodosAtiva && carregandoTodos && !dadosTodos && (
              <View style={styles.loadingBox}>
                <ActivityIndicator color="#009A5E" size="small" />
                <Text style={styles.loadingText}>Buscando disciplinas e docentes da UnB...</Text>
              </View>
            )}

            {buscaTodosAtiva && !carregandoTodos && erroTodos && !dadosTodos && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{erroTodos}</Text>
              </View>
            )}

            {buscaTodosAtiva && dadosTodos && (
              <View style={styles.resultsContainer}>
                <View style={styles.resultsHeaderRow}>
                  <View style={styles.resultsCountRow}>
                    <Text style={styles.resultsTotalCount}>
                      {todosDisciplinas.length === 0 && todosDocentes.length === 0
                        ? 'Nenhum resultado encontrado.'
                        : `${todosDisciplinas.length} ${
                            todosDisciplinas.length === 1 ? 'disciplina' : 'disciplinas'
                          } • ${todosDocentes.length} ${
                            todosDocentes.length === 1 ? 'docente' : 'docentes'
                          }`}
                    </Text>
                    {carregandoTodos && <ActivityIndicator color="#009A5E" size="small" />}
                  </View>
                  <View style={styles.resultsMetaRight}>
                    {Platform.OS === 'web' && !isMobile && itensAtivosCount > 0 && (
                      <Text style={styles.kbdNavHint}>↑↓ navegar • Tab completar • ↵ abrir</Text>
                    )}
                  </View>
                </View>

                {todosDisciplinas.length === 0 && todosDocentes.length === 0 ? (
                  <View style={styles.emptyStateBox}>
                    <Text style={styles.emptyStateTitle}>Nenhum resultado encontrado</Text>
                    <Text style={styles.emptyStateDesc}>
                      {`Não encontramos disciplinas nem docentes para "${termoLimpo}". Tente buscar por código (ex: MAT0025), sigla (ex: C1, APC) ou nome.`}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.itemsList}>
                    {todosDisciplinas.length > 0 && (
                      <View style={styles.groupSubheader}>
                        <Text style={styles.groupSubheaderText}>DISCIPLINAS</Text>
                      </View>
                    )}
                    {todosDisciplinas.map((materia, idx) => (
                      <ItemMateriaCard
                        key={`todos-mat-${materia.codigo_materia}-${materia.nivel_de_ensino ?? idx}`}
                        materia={materia}
                        isLast={idx === todosDisciplinas.length - 1 && todosDocentes.length === 0}
                        isSelected={idx === indiceSeguro}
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

                    {todosDocentes.length > 0 && (
                      <View style={[styles.groupSubheader, styles.groupSubheaderBlue]}>
                        <Text style={[styles.groupSubheaderText, { color: '#1349EB' }]}>
                          DOCENTES
                        </Text>
                      </View>
                    )}
                    {todosDocentes.map((professor, idx) => {
                      const globalIdx = todosDisciplinas.length + idx;
                      return (
                        <ItemProfessorCard
                          key={`todos-prof-${professor.id}`}
                          professor={professor}
                          isLast={idx === todosDocentes.length - 1}
                          isSelected={globalIdx === indiceSeguro}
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
            )}

            {buscaAtiva && carregando && !dados && (
              <View style={styles.loadingBox}>
                <ActivityIndicator color="#009A5E" size="small" />
                <Text style={styles.loadingText}>Buscando no catálogo oficial da UnB...</Text>
              </View>
            )}

            {buscaAtiva && !carregando && erro && !dados && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{erro}</Text>
              </View>
            )}

            {buscaAtiva && dados && (
              <View style={styles.resultsContainer}>
                <View style={styles.resultsHeaderRow}>
                  <View style={styles.resultsCountRow}>
                    <Text style={styles.resultsTotalCount}>
                      {dados.items.length === 0
                        ? 'Nenhuma matéria encontrada.'
                        : dados.total_estimado > dados.items.length
                        ? `Mostrando ${dados.items.length} de ~${dados.total_estimado} disciplinas`
                        : `${dados.items.length} ${
                            dados.items.length === 1
                              ? 'disciplina encontrada'
                              : 'disciplinas encontradas'
                          }`}
                    </Text>
                    {carregando && <ActivityIndicator color="#009A5E" size="small" />}
                  </View>
                  <View style={styles.resultsMetaRight}>
                    {Platform.OS === 'web' && !isMobile && dados.items.length > 0 && (
                      <Text style={styles.kbdNavHint}>↑↓ navegar • Tab completar • ↵ abrir</Text>
                    )}
                  </View>
                </View>

                {dados.items.length === 0 ? (
                  <View style={styles.emptyStateBox}>
                    <Text style={styles.emptyStateTitle}>Nenhuma matéria encontrada</Text>
                    <Text style={styles.emptyStateDesc}>
                      {`Não encontramos resultados para "${termoLimpo}". Tente buscar por código (ex: MAT0025), sigla (ex: C1, APC) ou parte do nome.`}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.itemsList}>
                    {itensVisiveisDisciplinas.map((materia, idx, arr) => (
                      <ItemMateriaCard
                        key={`${materia.codigo_materia}-${materia.nivel_de_ensino ?? idx}`}
                        materia={materia}
                        isLast={idx === arr.length - 1}
                        isSelected={idx === indiceSeguro}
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
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* RESULTADOS DA ABA DOCENTES */}
            {buscaDocentesAtiva && carregandoDocentes && !dadosDocentes && (
              <View style={styles.loadingBox}>
                <ActivityIndicator color="#1349EB" size="small" />
                <Text style={styles.loadingText}>Buscando no corpo docente da UnB...</Text>
              </View>
            )}

            {buscaDocentesAtiva && !carregandoDocentes && erroDocentes && !dadosDocentes && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{erroDocentes}</Text>
              </View>
            )}

            {buscaDocentesAtiva && dadosDocentes && (
              <View style={styles.resultsContainer}>
                <View style={styles.resultsHeaderRow}>
                  <View style={styles.resultsCountRow}>
                    <Text style={styles.resultsTotalCount}>
                      {dadosDocentes.items.length === 0
                        ? 'Nenhum docente encontrado.'
                        : dadosDocentes.total_estimado > dadosDocentes.items.length
                        ? `Mostrando ${dadosDocentes.items.length} de ~${dadosDocentes.total_estimado} docentes`
                        : `${dadosDocentes.items.length} ${
                            dadosDocentes.items.length === 1
                              ? 'docente encontrado'
                              : 'docentes encontrados'
                          }`}
                    </Text>
                    {carregandoDocentes && <ActivityIndicator color="#1349EB" size="small" />}
                  </View>
                  <View style={styles.resultsMetaRight}>
                    {Platform.OS === 'web' && !isMobile && dadosDocentes.items.length > 0 && (
                      <Text style={styles.kbdNavHint}>↑↓ navegar • Tab completar • ↵ abrir</Text>
                    )}
                  </View>
                </View>

                {dadosDocentes.items.length === 0 ? (
                  <View style={styles.emptyStateBox}>
                    <Text style={styles.emptyStateTitle}>Nenhum docente encontrado</Text>
                    <Text style={styles.emptyStateDesc}>
                      {`Não encontramos resultados para "${termoLimpo}". Tente buscar por parte do nome ou sem acentos.`}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.itemsList}>
                    {itensVisiveisDocentes.map((professor, idx, arr) => (
                      <ItemProfessorCard
                        key={professor.id}
                        professor={professor}
                        isLast={idx === arr.length - 1}
                        isSelected={idx === indiceSeguro}
                        onPress={() => {
                          salvarBuscaRecente(
                            formatarNomeProfessor(professor.nome_completo),
                            termoLimpo || professor.nome_completo,
                            'docentes',
                          );
                          onSelectProfessor?.(professor.slug || professor.id, 'pesquisa');
                        }}
                      />
                    ))}
                  </View>
                )}
              </View>
            )}

            {activeTab === 'ia' && termoLimpo.length > 0 && (
              <View style={styles.categoryInfoBox}>
                <View style={[styles.categoryInfoIconCircle, { backgroundColor: '#EA580C' }]}>
                  <LightningIcon size={20} color="#FFFFFF" />
                </View>
                <View style={styles.categoryInfoTexts}>
                  <Text style={styles.categoryInfoTitle}>Pesquisa Inteligente UnBook IA</Text>
                  <Text style={styles.categoryInfoDesc}>
                    {`Analisando matriz curricular e requisitos para "${termoLimpo}". Sugestão de grade semestral sem choque de horários e com histórico das melhores turmas.`}
                  </Text>
                </View>
              </View>
            )}
            </View>
          </View>
        )}
      </View>

        {/* ========================================================================= */}
        {/* PESQUISAS RECENTES & CONTROLE DE DICAS (OCULTOS DURANTE A PESQUISA) */}
        {/* ========================================================================= */}
        {!emBusca && (
          <View style={[styles.recentSearchesRow, isMobile && styles.recentSearchesRowMobile]}>
            <View style={styles.recentSearchesLeft}>
              <Text style={styles.recentSearchesLabel}>PESQUISAS RECENTES:</Text>
              <View style={styles.recentPillsWrapper}>
                {RECENT_SEARCHES.map((item, idx) => (
                  <Pressable
                    key={idx}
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

            {/* Botão para habilitar ou desabilitar as dicas */}
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: exibirDicas }}
              accessibilityLabel={exibirDicas ? "Ocultar dicas de pesquisa" : "Exibir dicas de pesquisa"}
              onPress={() => setExibirDicas((prev) => !prev)}
              style={({ pressed }) => [
                styles.toggleDicasBtn,
                exibirDicas ? styles.toggleDicasBtnAtivo : styles.toggleDicasBtnInativo,
                pressed && styles.toggleDicasBtnPressed,
              ]}
            >
              <TipBulbIcon size={12} color={exibirDicas ? "#009A5E" : "#6B7280"} />
              <Text
                style={[
                  styles.toggleDicasTexto,
                  exibirDicas ? styles.toggleDicasTextoAtivo : styles.toggleDicasTextoInativo,
                ]}
              >
                {exibirDicas ? "DICAS: ATIVAS" : "DICAS: OCULTAS"}
              </Text>
              <View
                style={[
                  styles.toggleDicasSwitch,
                  exibirDicas && styles.toggleDicasSwitchAtivo,
                ]}
              >
                <View
                  style={[
                    styles.toggleDicasThumb,
                    exibirDicas && styles.toggleDicasThumbAtivo,
                  ]}
                />
              </View>
            </Pressable>
          </View>
        )}

        {/* ========================================================================= */}
        {/* DICAS DE PESQUISA (QUANDO NÃO ESTÁ EM BUSCA) */}
        {/* ========================================================================= */}
        {!emBusca && exibirDicas && (
          <SearchTipsBox
            activeTab={activeTab}
            isMobile={isMobile}
            onOpenFilters={() => setShowFilterTray(true)}
            onSelectQuery={(q, tab) => {
              if (tab) setActiveTab(tab);
              alterarTermo(q);
              if (inputRef.current) inputRef.current.focus();
            }}
          />
        )}

        {/* ========================================================================= */}
        {/* LINK RODAPÉ INFORMATIVO 'FERRAMENTA DE CAPTURA UNBOOK, COMO FUNCIONA?' */}
        {/* ========================================================================= */}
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

// =========================================================================
// SUBCOMPONENTES
// =========================================================================

interface TipSlideData {
  id: string;
  dicaNumero: string;
  tagColor: string;
  bgLight: string;
  title: string;
  description: string;
  chips?: { label: string; query: string; tab?: SearchTab }[];
  actionBtn?: { label: string; action: 'filters' };
}

const DICAS_CATALOGO: TipSlideData[] = [
  {
    id: 'dica-1',
    dicaNumero: 'DICA 01',
    tagColor: '#009A5E',
    bgLight: '#F0FDF4',
    title: 'Código Oficial da Matéria',
    description:
      'Digite a sigla e o código da matéria (ex: IFD0071, MAT0025, CIC0004) para abrir ementa, créditos e turmas abertas.',
    chips: [
      { label: 'IFD0071', query: 'IFD0071', tab: 'disciplinas' },
      { label: 'MAT0025', query: 'MAT0025', tab: 'disciplinas' },
      { label: 'CIC0004', query: 'CIC0004', tab: 'disciplinas' },
      { label: 'Cálculo 1', query: 'Cálculo 1', tab: 'disciplinas' },
    ],
  },
  {
    id: 'dica-2',
    dicaNumero: 'DICA 02',
    tagColor: '#1349EB',
    bgLight: '#EFF6FF',
    title: 'Docentes & Turmas Lecionadas',
    description:
      'Alterne para a aba Docentes ou busque o nome do professor para consultar e-mail institucional, SIAPE, Lattes e turmas que leciona.',
    chips: [
      { label: 'Charles Xavier', query: 'Charles Xavier', tab: 'docentes' },
      { label: 'Filtrar Docentes', query: '', tab: 'docentes' },
    ],
  },
  {
    id: 'dica-3',
    dicaNumero: 'DICA 03',
    tagColor: '#854D0E',
    bgLight: '#FEFCE8',
    title: 'Horários, Salas & Filtros',
    description:
      'Identifique locais no Darcy Ribeiro (ICC, PAT, BSA) ou FGA/FCE/FUP, ou abra Filtros para restringir por departamento.',
    actionBtn: { label: 'ABRIR FILTROS →', action: 'filters' },
  },
  {
    id: 'dica-4',
    dicaNumero: 'DICA 04',
    tagColor: '#7C3AED',
    bgLight: '#FAF5FF',
    title: 'Pesquisa Inteligente & Grade',
    description:
      'Consulte a IA ou o simulador semanal para identificar choques de horários e organizar sua grade semestral da UnB.',
    chips: [
      { label: 'Pesquisa Inteligente', query: '', tab: 'ia' },
      { label: 'Física 1', query: 'Física 1', tab: 'disciplinas' },
    ],
  },
];

interface SearchTipsBoxProps {
  activeTab: SearchTab;
  isMobile: boolean;
  onOpenFilters: () => void;
  onSelectQuery: (query: string, tab?: SearchTab) => void;
}

function SearchTipsBox({
  isMobile,
  onOpenFilters,
  onSelectQuery,
}: SearchTipsBoxProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [slideAnim] = useState(() => new Animated.Value(0));

  // Auto-play que desliza o card a cada 5 segundos
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % DICAS_CATALOGO.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused]);

  // Animação horizontal para deslizar o card para o lado
  useEffect(() => {
    if (containerWidth > 0) {
      Animated.timing(slideAnim, {
        toValue: -currentIndex * containerWidth,
        duration: 380,
        useNativeDriver: false,
      }).start();
    }
  }, [currentIndex, containerWidth, slideAnim]);

  const slideAnterior = () => {
    setCurrentIndex((prev) => (prev - 1 + DICAS_CATALOGO.length) % DICAS_CATALOGO.length);
  };

  const proximoSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % DICAS_CATALOGO.length);
  };

  const irParaSlide = (index: number) => {
    setCurrentIndex(index);
  };

  return (
    <View
      style={styles.tipsSingleCardContainer}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && w !== containerWidth) {
          setContainerWidth(w);
          slideAnim.setValue(-currentIndex * w);
        }
      }}
      {...(Platform.OS === 'web'
        ? ({
            onMouseEnter: () => setIsPaused(true),
            onMouseLeave: () => setIsPaused(false),
          } as any)
        : {})}
    >
      <Animated.View
        style={[
          styles.tipsTrack,
          {
            transform: [{ translateX: slideAnim }],
            width: containerWidth > 0 ? containerWidth * DICAS_CATALOGO.length : `${DICAS_CATALOGO.length * 100}%`,
          },
        ]}
      >
        {DICAS_CATALOGO.map((tip) => {
          return (
            <View
              key={tip.id}
              style={[
                styles.tipSlideItem,
                {
                  width: containerWidth > 0 ? containerWidth : '100%',
                  backgroundColor: tip.bgLight,
                },
              ]}
            >
              {/* Linha Superior: Tag DICA, Título e Controles de Deslizar */}
              <View style={styles.tipSlideHeader}>
                <View style={styles.tipSlideHeaderLeft}>
                  <View style={[styles.tipSlideBadge, { backgroundColor: tip.tagColor }]}>
                    <TipBulbIcon size={12} color="#FFFFFF" />
                    <Text style={styles.tipSlideBadgeText}>{tip.dicaNumero}</Text>
                  </View>
                  <Text style={styles.tipSlideTitle} numberOfLines={1}>
                    {tip.title}
                  </Text>
                </View>

                {/* Controles de navegação (dots, contador e setas) */}
                <View style={styles.tipSlideHeaderRight}>
                  {/* Dots de navegação */}
                  <View style={styles.tipDotsRow}>
                    {DICAS_CATALOGO.map((_, dotIdx) => (
                      <Pressable
                        key={dotIdx}
                        onPress={() => irParaSlide(dotIdx)}
                        style={[
                          styles.tipDot,
                          dotIdx === currentIndex && [
                            styles.tipDotActive,
                            { backgroundColor: tip.tagColor },
                          ],
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Ir para dica ${dotIdx + 1}`}
                      />
                    ))}
                  </View>

                  {/* Contador 1/4 */}
                  <Text style={styles.tipCounterText}>
                    {currentIndex + 1}/{DICAS_CATALOGO.length}
                  </Text>

                  {/* Botões de avançar/voltar */}
                  <View style={styles.tipNavButtonsRow}>
                    <Pressable
                      onPress={slideAnterior}
                      style={({ pressed }) => [
                        styles.tipNavBtn,
                        pressed && styles.tipNavBtnPressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Dica anterior"
                    >
                      <ChevronLeftIcon size={12} color="#1F1F1F" />
                    </Pressable>
                    <Pressable
                      onPress={proximoSlide}
                      style={({ pressed }) => [
                        styles.tipNavBtn,
                        pressed && styles.tipNavBtnPressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Próxima dica"
                    >
                      <ChevronRightIcon size={12} color="#1F1F1F" />
                    </Pressable>
                  </View>
                </View>
              </View>

              {/* Descrição da Dica */}
              <Text style={styles.tipSlideDesc}>{tip.description}</Text>

              {/* Chips e Ações */}
              <View style={styles.tipSlideFooter}>
                {tip.chips && (
                  <View style={styles.tipChipsRow}>
                    {tip.chips.map((chip, cIdx) => (
                      <Pressable
                        key={cIdx}
                        onPress={() => onSelectQuery(chip.query, chip.tab)}
                        style={({ pressed }) => [
                          styles.tipChip,
                          pressed && styles.tipChipPressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Buscar ${chip.label}`}
                      >
                        <Text style={styles.tipChipText}>{chip.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                {tip.actionBtn && (
                  <Pressable
                    onPress={onOpenFilters}
                    style={({ pressed }) => [
                      styles.tipChipHighlight,
                      pressed && styles.tipChipPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Abrir filtros de departamento"
                  >
                    <Text style={styles.tipChipHighlightText}>{tip.actionBtn.label}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </Animated.View>
    </View>
  );
}

function ItemMateriaCard({
  materia,
  isLast = false,
  isSelected = false,
  onPress,
}: {
  materia: AutocompleteMateriaItem;
  isLast?: boolean;
  isSelected?: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const nomeFormatado = formatarNomeProfessor(materia.nome);
  const deptoFormatado = materia.departamento
    ? formatarNomeDepartamentoLimpo(materia.departamento.nome)
    : null;
  const nivelVisual = estiloNivelEnsino(materia.nivel_de_ensino, materia.nome);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.materiaCard,
        !isLast && styles.materiaCardDivider,
        isSelected && styles.materiaCardSelected,
        hovered && styles.materiaCardHovered,
        pressed && styles.materiaCardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${materia.codigo_materia} - ${nomeFormatado}`}
    >
      <View
        style={[
          styles.materiaCodeBadge,
          { backgroundColor: nivelVisual.corSolida },
        ]}
      >
        <Text style={styles.materiaCodeText}>{materia.codigo_materia}</Text>
      </View>

      <View style={styles.materiaDetailsCol}>
        <Text style={styles.materiaNomeText} numberOfLines={1}>
          {nomeFormatado}
        </Text>
        <View style={styles.materiaMetaRow}>
          <View
            style={[
              styles.miniMetaPill,
              {
                backgroundColor: nivelVisual.bg,
                borderColor: nivelVisual.borda,
              },
            ]}
          >
            <Text style={[styles.miniMetaPillText, { color: nivelVisual.corTexto }]}>
              {nivelVisual.rotulo}
            </Text>
          </View>
          {deptoFormatado && (
            <Text style={styles.materiaDeptText} numberOfLines={1}>
              {deptoFormatado} ({materia.departamento!.codigo})
            </Text>
          )}
          {typeof materia.creditos === 'number' && materia.creditos > 0 && (
            <View style={styles.miniMetaPill}>
              <Text style={styles.miniMetaPillText}>{`${materia.creditos}cr`}</Text>
            </View>
          )}
          {typeof materia.total_turmas === 'number' && materia.total_turmas > 0 && (
            <View style={[styles.miniMetaPill, styles.miniMetaPillTurmas]}>
              <Text style={styles.miniMetaPillTurmasText}>
                {`${materia.total_turmas} ${materia.total_turmas === 1 ? 'turma' : 'turmas'}`}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.materiaActionCol}>
        <Text style={styles.materiaVerText}>{isSelected ? 'ABRIR ↵' : 'VER EMENTA →'}</Text>
      </View>
    </Pressable>
  );
}

function ItemProfessorCard({
  professor,
  isLast = false,
  isSelected = false,
  onPress,
}: {
  professor: AutocompleteProfessorItem;
  isLast?: boolean;
  isSelected?: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [imgError, setImgError] = useState(false);

  const temFoto = Boolean(professor.url_foto) && !imgError;
  const nomeFormatado = formatarNomeProfessor(professor.nome_completo);
  const iniciais = obterIniciaisDocente(professor.nome_completo);
  const deptoFormatado = formatarDepartamentoCurto(professor.departamento);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.materiaCard,
        !isLast && styles.materiaCardDivider,
        isSelected && styles.materiaCardSelectedBlue,
        hovered && styles.materiaCardHovered,
        pressed && styles.materiaCardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Ver perfil do docente ${nomeFormatado}`}
    >
      <View style={styles.profCardAvatar}>
        {temFoto ? (
          <Image
            source={{ uri: professor.url_foto! }}
            style={styles.profCardAvatarImg}
            resizeMode="cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <View style={styles.profCardAvatarFallback}>
            <Text style={styles.profCardAvatarInitials}>{iniciais}</Text>
          </View>
        )}
      </View>

      <View style={styles.materiaDetailsCol}>
        <Text style={styles.materiaNomeText} numberOfLines={1}>
          {nomeFormatado}
        </Text>

        {professor.departamento && (
          <Text style={styles.materiaDeptText} numberOfLines={1}>
            {deptoFormatado}
          </Text>
        )}

        <View style={styles.profCardMetaRow}>
          {professor.total_turmas > 0 && (
            <View style={styles.profTurmasBadge}>
              <Text style={styles.profTurmasBadgeText}>
                {professor.total_turmas} {professor.total_turmas === 1 ? 'TURMA' : 'TURMAS'}
              </Text>
            </View>
          )}
          {professor.email_institucional && (
            <View style={styles.profEmailWrapper}>
              <MailIcon size={12} color="#6B7280" />
              <Text style={styles.profEmailText} numberOfLines={1}>
                {professor.email_institucional}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.materiaActionCol}>
        <View style={styles.profVerBtn}>
          <Text style={styles.profVerText}>VER PERFIL →</Text>
        </View>
      </View>
    </Pressable>
  );
}

interface PaginacaoProps {
  pagina: number;
  totalPaginas: number;
  onMudar: (pagina: number) => void;
}

function Paginacao({ pagina, totalPaginas, onMudar }: PaginacaoProps) {
  return (
    <View style={styles.paginacao}>
      <Pressable
        onPress={() => onMudar(pagina - 1)}
        disabled={pagina <= 1}
        style={[styles.botaoPagina, pagina <= 1 && styles.botaoPaginaDesabilitado]}
        accessibilityRole="button"
      >
        <Text style={styles.textoBotaoPagina}>← ANTERIOR</Text>
      </Pressable>

      <Text style={styles.textoPagina}>
        PÁGINA {pagina} DE {totalPaginas}
      </Text>

      <Pressable
        onPress={() => onMudar(pagina + 1)}
        disabled={pagina >= totalPaginas}
        style={[styles.botaoPagina, pagina >= totalPaginas && styles.botaoPaginaDesabilitado]}
        accessibilityRole="button"
      >
        <Text style={styles.textoBotaoPagina}>PRÓXIMA →</Text>
      </Pressable>
    </View>
  );
}

// =========================================================================
// ESTILOS NEO-BRUTALISTAS
// =========================================================================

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
    ...(Platform.OS === 'web'
      ? ({
          scrollMarginTop: '30px',
        } as any)
      : {}),
  },
  sectionWrapperMobile: {
    paddingVertical: 56,
    paddingHorizontal: 16,
  },
  graphPaperClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  graphPaperTrack: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: -GRID_TILE_SIZE,
    ...(Platform.OS === 'web' ? ({ willChange: 'transform' } as object) : {}),
  },
  centerContainer: {
    width: '100%',
    maxWidth: 960,
    alignItems: 'center',
    position: 'relative',
    zIndex: 2,
  },

  // Tag Superior 'BUSCAR'
  topBadgeWrapper: {
    marginBottom: 16,
  },
  topBadge: {
    backgroundColor: '#009A5E',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    paddingHorizontal: 16,
    paddingVertical: 4.5,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
        } as any)
      : {}),
  },
  topBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 1.2,
  },

  // Título e Subtítulo
  mainTitle: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    color: '#1F1F1F',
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
    color: '#009A5E',
  },
  mainSubtitle: {
    fontSize: 14.5,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    maxWidth: 540,
    lineHeight: 22,
    fontWeight: '500',
  },
  mainSubtitleMobile: {
    fontSize: 13,
    marginBottom: 24,
  },

  // Card da Caixa de Pesquisa
  searchBoxCard: {
    width: '100%',
    maxWidth: 820,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 4.5, height: 4.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginBottom: 16,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '4.5px 4.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  searchBoxCardMobile: {
    shadowOffset: { width: 3, height: 3 },
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3px 3px 0px #1F1F1F',
        } as any)
      : {}),
  },

  // Área de Input
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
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
    color: '#1F1F1F',
    padding: 0,
    margin: 0,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  tabHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FCFAEC',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: 230,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  tabHintPillPressed: {
    backgroundColor: '#F1C321',
  },
  tabHintKey: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 0.4,
  },
  tabHintValue: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#009A5E',
    flexShrink: 1,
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
  },
  clearInputText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#9CA3AF',
  },

  // Toolbar Inferior
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3EBE4', // Fundo bege suave exato da imagem
    borderTopWidth: 1.5,
    borderTopColor: '#1F1F1F',
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 10,
    flexWrap: 'wrap',
  },
  toolbarRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    paddingVertical: 10,
  },

  // Linha das Abas de Filtro
  filterTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  filterTabsRowMobile: {
    gap: 6,
    justifyContent: 'flex-start',
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'all 0.14s ease-in-out',
        } as any)
      : {}),
  },
  filterTabDisciplinasActive: {
    backgroundColor: '#009A5E',
  },
  filterTabDocentesActive: {
    backgroundColor: '#1349EB',
  },
  filterTabArtigosActive: {
    backgroundColor: '#8B5CF6',
  },
  filterTabIaActive: {
    backgroundColor: '#EA580C',
  },
  filterTabInactive: {
    backgroundColor: '#FFFFFF',
  },
  filterTabPressed: {
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translate(1px, 1px)',
        } as any)
      : {}),
  },
  filterTabText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },
  filterTabTextInactive: {
    color: '#1F1F1F',
  },

  // Ações da Direita na Toolbar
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 7,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'all 0.14s cubic-bezier(0.34, 1.56, 0.64, 1)',
        } as any)
      : {}),
  },
  filtrosButtonActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#1F1F1F',
    shadowOffset: { width: 1, height: 1 },
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '1px 1px 0px #1F1F1F',
          transform: 'translate(1px, 1px)',
        } as any)
      : {}),
  },
  filtrosButtonPressed: {
    shadowOffset: { width: 0.5, height: 0.5 },
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translate(2px, 2px)',
          boxShadow: '0.5px 0.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  filtrosButtonText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 0.8,
  },
  filtrosArrow: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  filtrosActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#009A5E',
  },
  limparButton: {
    paddingHorizontal: 6,
    paddingVertical: 6,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  limparButtonPressed: {
    opacity: 0.7,
  },
  limparButtonText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.8,
  },
  pesquisarButton: {
    backgroundColor: '#F1C321', // Amarelo vibrante oficial da imagem
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 18,
    paddingVertical: 7,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2.5, height: 2.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2.5px 2.5px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'all 0.14s cubic-bezier(0.34, 1.56, 0.64, 1)',
        } as any)
      : {}),
  },
  pesquisarButtonHovered: {
    backgroundColor: '#F6CD35',
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateY(-1.5px)',
          boxShadow: '3.5px 3.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  pesquisarButtonPressed: {
    shadowOffset: { width: 0.5, height: 0.5 },
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translate(2px, 2px)',
          boxShadow: '0.5px 0.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  pesquisarButtonText: {
    color: '#1F1F1F',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  // Linha 'PESQUISAS RECENTES' & Toggle de Dicas
  recentSearchesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 820,
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 12,
  },
  recentSearchesRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 20,
  },
  recentSearchesLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
    flexShrink: 1,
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'transform 0.12s ease',
        } as any)
      : {}),
  },
  recentPillPressed: {
    backgroundColor: '#FAF9F5',
    ...(Platform.OS === 'web'
      ? ({
          transform: 'scale(0.97)',
        } as any)
      : {}),
  },
  recentPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1F1F1F',
  },

  // Botão Toggle Habilitar/Desabilitar Dicas
  toggleDicasBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderWidth: 1.5,
    borderRadius: 2,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          boxShadow: '1.5px 1.5px 0px #1F1F1F',
          transition: 'all 0.15s ease',
        } as any)
      : {}),
  },
  toggleDicasBtnAtivo: {
    backgroundColor: '#FFFFFF',
    borderColor: '#1F1F1F',
  },
  toggleDicasBtnInativo: {
    backgroundColor: '#F3F4F6',
    borderColor: '#9CA3AF',
    shadowOpacity: 0.4,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '1px 1px 0px rgba(31,31,31,0.3)',
        } as any)
      : {}),
  },
  toggleDicasBtnPressed: {
    transform: [{ translateY: 1 }],
  },
  toggleDicasTexto: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  toggleDicasTextoAtivo: {
    color: '#1F1F1F',
  },
  toggleDicasTextoInativo: {
    color: '#6B7280',
  },
  toggleDicasSwitch: {
    width: 22,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
    borderWidth: 1,
    borderColor: '#9CA3AF',
    justifyContent: 'center',
    paddingHorizontal: 1.5,
  },
  toggleDicasSwitchAtivo: {
    backgroundColor: '#86EFAC',
    borderColor: '#009A5E',
  },
  toggleDicasThumb: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6B7280',
    transform: [{ translateX: 0 }],
  },
  toggleDicasThumbAtivo: {
    backgroundColor: '#009A5E',
    transform: [{ translateX: 9 }],
  },

  // Card Único de Dica Deslizante (Slider / Carousel)
  tipsSingleCardContainer: {
    width: '100%',
    maxWidth: 820,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    marginBottom: 28,
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3.5, height: 3.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3.5px 3.5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  tipsTrack: {
    flexDirection: 'row',
  },
  tipSlideItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'space-between',
    minHeight: 125,
  },
  tipSlideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 10,
  },
  tipSlideHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  tipSlideBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 2,
  },
  tipSlideBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  tipSlideTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  tipSlideHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
  },
  tipDotActive: {
    width: 16,
    borderRadius: 3,
  },
  tipCounterText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  tipNavButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tipNavBtn: {
    width: 24,
    height: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  tipNavBtnPressed: {
    transform: [{ translateY: 1 }],
  },
  tipSlideDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 17,
    fontWeight: '500',
    marginBottom: 10,
  },
  tipSlideFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tipChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tipChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '1.5px 1.5px 0px #1F1F1F',
          cursor: 'pointer',
        } as any)
      : {}),
  },
  tipChipPressed: {
    transform: [{ translateY: 1 }],
  },
  tipChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  tipChipHighlight: {
    backgroundColor: '#F1C321',
    borderWidth: 1.2,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '1.5px 1.5px 0px #1F1F1F',
          cursor: 'pointer',
        } as any)
      : {}),
  },
  tipChipHighlightText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 0.5,
  },

  // Link Inferior 'COMO FUNCIONA?'
  captureInfoRow: {
    marginTop: 6,
    marginBottom: 20,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  captureInfoText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.8,
  },
  captureInfoLink: {
    color: '#1F1F1F',
    textDecorationLine: 'underline',
  },

  // Bandeja Dinâmica de Ferramentas (Dentro do Input Card)
  contextToolTray: {
    borderTopWidth: 1.5,
    borderTopColor: '#1F1F1F',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  toolTrayContent: {
    gap: 8,
  },
  toolTrayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  toolTagBadge: {
    borderRadius: 2,
    borderWidth: 1.2,
    borderColor: '#1F1F1F',
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  toolTagBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  toolTraySubtitle: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: '600',
  },
  toolControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  toolControlsRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  deptSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    maxWidth: 320,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  deptSelectorBtnActive: {
    backgroundColor: '#009A5E',
    borderColor: '#1F1F1F',
  },
  deptSelectorBtnPressed: {
    backgroundColor: '#FAF9F5',
  },
  deptSelectorBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1F1F1F',
    flexShrink: 1,
  },
  deptSelectorBtnTextActive: {
    color: '#FFFFFF',
  },
  deptSelectorBtnArrow: {
    fontSize: 9,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  deptClearActionBtn: {
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 5,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  deptClearActionText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#DC2626',
  },
  quickDeptsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  quickDeptChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'all 0.12s ease',
        } as any)
      : {}),
  },
  quickDeptChipPressed: {
    transform: [{ scale: 0.96 }],
  },
  quickDeptChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  quickDeptChipGreenActive: {
    backgroundColor: '#009A5E',
    borderColor: '#1F1F1F',
  },
  quickDeptChipBlueActive: {
    backgroundColor: '#1349EB',
    borderColor: '#1F1F1F',
  },
  quickDeptChipPurpleActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#1F1F1F',
  },
  quickDeptChipOrangeActive: {
    backgroundColor: '#EA580C',
    borderColor: '#1F1F1F',
  },
  quickDeptChipTextActive: {
    color: '#FFFFFF',
  },
  deptFullDropdownWrapper: {
    width: '100%',
    marginTop: 6,
  },
  cardActivePill: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 2,
    borderWidth: 1.2,
    borderColor: '#1F1F1F',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    zIndex: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '1px 1px 0px #1F1F1F',
        } as any)
      : {}),
  },
  cardActivePillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },

  // Área de Resultados como bandeja colorida (extensão do SearchBoxCard, igual aos Filtros)
  resultsArea: {
    width: '100%',
    borderTopWidth: 1.5,
    borderTopColor: '#1F1F1F',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  resultsInnerBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
        } as any)
      : {}),
  },
  noticeBox: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: '#FAF9F5',
  },
  noticeText: {
    fontSize: 12.5,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '600',
  },
  loadingBox: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAF9F5',
  },
  loadingText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    padding: 14,
  },
  errorText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 13,
    textAlign: 'center',
  },
  resultsContainer: {
    width: '100%',
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 9,
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E5E3D8',
  },
  resultsTotalCount: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#52524E',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  resultsCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupSubheader: {
    paddingHorizontal: 18,
    paddingVertical: 5,
    backgroundColor: '#F3FAF6',
    borderBottomWidth: 1,
    borderBottomColor: '#DCEEE4',
  },
  groupSubheaderBlue: {
    backgroundColor: '#F1F5FF',
    borderTopWidth: 1,
    borderTopColor: '#DCE4F8',
    borderBottomColor: '#DCE4F8',
  },
  groupSubheaderText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#007A4B',
    letterSpacing: 1,
  },
  resultsMetaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kbdNavHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  meiliSpeedBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: '#009A5E',
    letterSpacing: 0.3,
  },
  materiaCardSelected: {
    backgroundColor: '#FCFAEC',
    borderLeftWidth: 4,
    borderLeftColor: '#009A5E',
    paddingLeft: 14,
  },
  materiaCardSelectedBlue: {
    backgroundColor: '#EEF4FF',
    borderLeftWidth: 4,
    borderLeftColor: '#1349EB',
    paddingLeft: 14,
  },
  materiaMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  miniMetaPill: {
    backgroundColor: '#EFEDE1',
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderWidth: 1,
    borderColor: '#D9D9D9',
  },
  miniMetaPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#4B5563',
  },
  miniMetaPillTurmas: {
    backgroundColor: '#EAF7F0',
    borderColor: '#A7DFC5',
  },
  miniMetaPillTurmasText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#007A4B',
  },
  resultsQueryBadge: {
    fontSize: 12,
    color: '#009A5E',
    fontWeight: '800',
  },
  itemsList: {
    width: '100%',
  },
  resultsFooterPagination: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FAF9F5',
    borderTopWidth: 1.5,
    borderTopColor: '#E5E3D8',
  },
  emptyStateBox: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyStateTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  emptyStateDesc: {
    fontSize: 12.5,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
  },

  // Linha de Resultado colada e unificada (estilo UnBook)
  materiaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 13,
    paddingHorizontal: 18,
    gap: 14,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'background-color 0.14s ease',
        } as any)
      : {}),
  },
  materiaCardDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E3D8',
  },
  materiaCardHovered: {
    backgroundColor: '#FCFAEC',
  },
  materiaCardPressed: {
    backgroundColor: '#F3EBE4',
  },
  materiaCodeBadge: {
    backgroundColor: '#009A5E',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  materiaCodeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  materiaDetailsCol: {
    flex: 1,
  },
  materiaNomeText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#1F1F1F',
    marginBottom: 2,
  },
  materiaDeptText: {
    fontSize: 11.5,
    color: '#6B7280',
    fontWeight: '600',
  },
  materiaActionCol: {
    justifyContent: 'center',
  },
  materiaVerText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#1349EB',
    letterSpacing: 0.5,
  },

  // Estilos do Card de Professor (Docente)
  profCardAvatar: {
    width: 44,
    height: 44,
    borderRadius: 2,
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    overflow: 'hidden',
    backgroundColor: '#EEF4FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profCardAvatarImg: {
    width: '100%',
    height: '100%',
  },
  profCardAvatarFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1349EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profCardAvatarInitials: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  profCardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3,
  },
  profTurmasBadge: {
    backgroundColor: '#EFECE6',
    borderWidth: 1.2,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  profTurmasBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1F1F1F',
    letterSpacing: 0.3,
  },
  profEmailWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  profEmailText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  profVerBtn: {
    backgroundColor: '#1349EB',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  profVerText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  // Paginação
  paginacao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingHorizontal: 4,
  },
  textoPagina: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  botaoPagina: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 6,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
          cursor: 'pointer',
        } as any)
      : {}),
  },
  botaoPaginaDesabilitado: {
    opacity: 0.35,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'default',
        } as any)
      : {}),
  },
  textoBotaoPagina: {
    fontSize: 11,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 0.5,
  },

  // Feedback para Outras Abas (Docentes, Artigos, IA)
  categoryInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    padding: 16,
    gap: 14,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3px 3px 0px #1F1F1F',
        } as any)
      : {}),
  },
  categoryInfoIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryInfoTexts: {
    flex: 1,
  },
  categoryInfoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1F1F1F',
    marginBottom: 4,
  },
  categoryInfoDesc: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
    fontWeight: '500',
  },
});
