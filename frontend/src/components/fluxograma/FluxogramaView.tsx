import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Columns3,
  GitBranch,
  GraduationCap,
  Layers,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react-native';
import { CartoonButton } from '../CartoonButton';
import { SkeletonBlock } from '../SkeletonLoader';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import {
  buscarFluxogramaCursoApi,
  listarCursosApi,
  type CursoResumo,
  type FluxogramaCurso,
  type FluxogramaMateria,
} from '../../services/api';
import {
  atualizarStatusMateriaApi,
  buscarContextoAcademicoApi,
  type ContextoAcademico,
} from '../../services/auth';
import { nivelDaApi, type NivelEnsino } from '../../utils/nivelEnsino';
import { sombra } from '../../screens/materia/estilos';
import { BarraPrerequisitosHover } from './BarraPrerequisitosHover';
import { CardMateriaFluxo } from './CardMateriaFluxo';
import { FluxogramaGrafoView } from './FluxogramaGrafoView';
import { PainelDetalheMateriaFluxo } from './PainelDetalheMateriaFluxo';
import {
  calcularProgressoFluxo,
  calcularRelacoesHover,
  calcularStatusMateriaFluxo,
  construirDadosContextoFluxo,
  construirMapaMateriasFluxo,
  normalizarCodigo,
} from './FluxogramaHelpers';

export interface FluxogramaViewProps {
  modo: 'catalogo' | 'perfil' | 'curso';
  fullBleed?: boolean;
  ocultarResumoHeader?: boolean;
  preencherAltura?: boolean;
  abaControlada?: AbaMatriz;
  onChangeAba?: (aba: AbaMatriz) => void;
  modoVisControlado?: ModoVisualizacao;
  onChangeModoVis?: (modo: ModoVisualizacao) => void;
  cursoInicialCodigo?: string | null;
  cursoInicialNome?: string | null;
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onNavigateLogin?: () => void;
  onExplorarOutrosCursos?: () => void;
  onIrSelecionarCursoPerfil?: () => void;
}

type AbaMatriz = 'obrigatorias' | 'optativas';
type ModoVisualizacao = 'colunas' | 'fluxo';
type FiltroOptativa = 'todas' | 'liberadas' | 'com-prereq' | 'feitas';
type CampusFiltro = 'TODOS' | 'DARCY' | 'FGA' | 'FCE' | 'FUP';

const OPCOES_CAMPUS: { id: CampusFiltro; label: string }[] = [
  { id: 'TODOS', label: 'Todos' },
  { id: 'DARCY', label: 'Darcy' },
  { id: 'FGA', label: 'Gama (FGA)' },
  { id: 'FCE', label: 'Ceilândia (FCE)' },
  { id: 'FUP', label: 'Planaltina (FUP)' },
];

export function FluxogramaView({
  modo,
  fullBleed = false,
  ocultarResumoHeader = false,
  preencherAltura = false,
  abaControlada,
  onChangeAba,
  modoVisControlado,
  onChangeModoVis,
  cursoInicialCodigo,
  cursoInicialNome,
  onSelectMateria,
  onNavigateLogin,
  onExplorarOutrosCursos,
  onIrSelecionarCursoPerfil,
}: FluxogramaViewProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 1024;
  const { token, autenticado, usuario } = useAuth();

  // Estado da lista de cursos (somente no modo catálogo)
  const [cursos, setCursos] = useState<CursoResumo[]>([]);
  const [carregandoCursos, setCarregandoCursos] = useState(modo === 'catalogo');
  const [erroCursos, setErroCursos] = useState<string | null>(null);
  const [campusFiltro, setCampusFiltro] = useState<CampusFiltro>('TODOS');
  const [buscaCurso, setBuscaCurso] = useState('');
  const [seletorAberto, setSeletorAberto] = useState(false);

  // Curso selecionado (no modo perfil é sempre derivado diretamente das props do usuário)
  const [cursoCodigoSel, setCursoCodigoSel] = useState<string | null>(
    cursoInicialCodigo || usuario?.curso_codigo || null,
  );
  const [cursoNomeSel, setCursoNomeSel] = useState<string | null>(
    cursoInicialNome || usuario?.curso_nome || null,
  );
  const cursoCodigoAtivo =
    modo === 'perfil' || modo === 'curso' ? (cursoInicialCodigo || null) : cursoCodigoSel;
  const cursoNomeAtivo =
    modo === 'perfil' || modo === 'curso' ? (cursoInicialNome || null) : cursoNomeSel;

  // Dados do fluxograma
  const [fluxo, setFluxo] = useState<FluxogramaCurso | null>(null);
  const [carregandoFluxo, setCarregandoFluxo] = useState(false);
  const [erroFluxo, setErroFluxo] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  // Contexto acadêmico do usuário
  const [contexto, setContexto] = useState<ContextoAcademico | null>(null);
  const [salvandoCodigo, setSalvandoCodigo] = useState<string | null>(null);

  // Visualização e filtros
  const [aba, setAba] = useState<AbaMatriz>('obrigatorias');
  const [modoVis, setModoVis] = useState<ModoVisualizacao>('colunas');
  const abaAtual = abaControlada ?? aba;
  const modoVisAtual = modoVisControlado ?? modoVis;
  const mudarAba = (novaAba: AbaMatriz) => {
    if (onChangeAba) {
      onChangeAba(novaAba);
    } else {
      setAba(novaAba);
    }
  };
  const mudarModoVis = (novoModo: ModoVisualizacao) => {
    if (onChangeModoVis) {
      onChangeModoVis(novoModo);
    } else {
      setModoVis(novoModo);
    }
  };
  const [semestresAbertos, setSemestresAbertos] = useState<Set<number>>(() => new Set([1, 2]));
  const [codigoHover, setCodigoHover] = useState<string | null>(null);
  const [codigoFixado, setCodigoFixado] = useState<string | null>(null);

  // Optativas
  const [buscaOptativa, setBuscaOptativa] = useState('');
  const [filtroOptativa, setFiltroOptativa] = useState<FiltroOptativa>('todas');
  const [optativaHover, setOptativaHover] = useState<string | null>(null);
  const [optativaAbertaMobile, setOptativaAbertaMobile] = useState<string | null>(null);

  // Debounce de 50ms no hoverOut para eliminar flicker/loop ao cruzar bordas dos cards
  const hoverOutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleHoverMateria = useCallback((codigo: string | null) => {
    if (hoverOutTimerRef.current) {
      clearTimeout(hoverOutTimerRef.current);
      hoverOutTimerRef.current = null;
    }
    if (codigo !== null) {
      setCodigoHover(codigo);
    } else {
      hoverOutTimerRef.current = setTimeout(() => {
        setCodigoHover(null);
      }, 50);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (hoverOutTimerRef.current) clearTimeout(hoverOutTimerRef.current);
    };
  }, []);

  // Carrega lista de cursos no catálogo
  useEffect(() => {
    if (modo !== 'catalogo') return;
    const controller = new AbortController();
    let ativo = true;
    Promise.resolve().then(() => {
      if (!ativo) return;
      setCarregandoCursos(true);
      setErroCursos(null);
    });
    listarCursosApi({}, controller.signal)
      .then((lista) => {
        if (!ativo) return;
        setCursos(lista);
        setCursoCodigoSel((atual) => {
          if (atual) return atual;
          if (cursoInicialCodigo) return cursoInicialCodigo;
          if (usuario?.curso_codigo) return usuario.curso_codigo;
          const engSoft = lista.find((c) => c.codigo === '6360/2');
          return engSoft?.codigo ?? lista[0]?.codigo ?? null;
        });
      })
      .catch((err) => {
        if (!ativo || controller.signal.aborted) return;
        setErroCursos(err instanceof Error ? err.message : 'Erro ao carregar cursos.');
      })
      .finally(() => {
        if (ativo && !controller.signal.aborted) setCarregandoCursos(false);
      });
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [modo, retryKey, cursoInicialCodigo, usuario?.curso_codigo]);

  // Carrega contexto acadêmico quando autenticado
  useEffect(() => {
    if (!autenticado || !token) return;
    const controller = new AbortController();
    let ativo = true;
    buscarContextoAcademicoApi(token, controller.signal)
      .then((ctx) => {
        if (ativo) setContexto(ctx);
      })
      .catch(() => {
        // Silencioso: fluxograma continua navegável sem progresso
      });
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [autenticado, token]);

  // Carrega o fluxograma do curso ativo
  useEffect(() => {
    if (!cursoCodigoAtivo && !cursoNomeAtivo) return;
    const controller = new AbortController();
    let ativo = true;
    Promise.resolve().then(() => {
      if (!ativo) return;
      setCarregandoFluxo(true);
      setErroFluxo(null);
    });
    buscarFluxogramaCursoApi(
      {
        codigo: cursoCodigoAtivo,
        nome: !cursoCodigoAtivo ? cursoNomeAtivo : undefined,
      },
      controller.signal,
    )
      .then((dados) => {
        if (!ativo) return;
        setFluxo(dados);
        setCodigoHover(null);
        setCodigoFixado(null);
        setOptativaHover(null);
        setOptativaAbertaMobile(null);
      })
      .catch((err) => {
        if (!ativo || controller.signal.aborted) return;
        setFluxo(null);
        setErroFluxo(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar o fluxograma deste curso.',
        );
      })
      .finally(() => {
        if (ativo && !controller.signal.aborted) setCarregandoFluxo(false);
      });
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [cursoCodigoAtivo, cursoNomeAtivo, retryKey]);

  const contextoEfetivo = autenticado && token ? contexto : null;
  const dadosContexto = useMemo(
    () => construirDadosContextoFluxo(contextoEfetivo),
    [contextoEfetivo],
  );
  const mapaMaterias = useMemo(() => construirMapaMateriasFluxo(fluxo), [fluxo]);
  const progresso = useMemo(
    () => (fluxo ? calcularProgressoFluxo(fluxo, dadosContexto) : null),
    [fluxo, dadosContexto],
  );

  const codigoFocado = codigoHover || codigoFixado;
  const codigoPainelLateral = codigoFixado || codigoHover;
  const relacoesHover = useMemo(
    () => calcularRelacoesHover(codigoFocado, mapaMaterias),
    [codigoFocado, mapaMaterias],
  );
  const materiaFocada = codigoFocado ? mapaMaterias.get(normalizarCodigo(codigoFocado)) ?? null : null;
  const materiaPainelLateral = codigoPainelLateral
    ? mapaMaterias.get(normalizarCodigo(codigoPainelLateral)) ?? null
    : null;

  const cursosFiltrados = useMemo(() => {
    const termo = buscaCurso
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    return cursos.filter((c) => {
      if (campusFiltro !== 'TODOS') {
        const sigCampus = (c.campus_sigla || '').toUpperCase();
        const sigDepto = (c.departamento?.codigo || '').toUpperCase();
        if (campusFiltro === 'FGA' && !['FGA', 'FCTE'].includes(sigCampus) && !['FGA', 'FCTE'].includes(sigDepto)) {
          return false;
        }
        if (campusFiltro === 'FCE' && !['FCE', 'FCTS'].includes(sigCampus) && !['FCE', 'FCTS'].includes(sigDepto)) {
          return false;
        }
        if (campusFiltro === 'FUP' && !['FUP', 'FAL'].includes(sigCampus) && !['FUP', 'FAL'].includes(sigDepto)) {
          return false;
        }
        if (
          campusFiltro === 'DARCY' &&
          (['FGA', 'FCTE', 'FCE', 'FCTS', 'FUP', 'FAL'].includes(sigDepto) ||
            ['FGA', 'FCTE', 'FCE', 'FCTS', 'FUP', 'FAL'].includes(sigCampus))
        ) {
          return false;
        }
      }
      if (!termo) return true;
      const alvo = `${c.codigo} ${c.nome} ${c.departamento?.codigo || ''} ${c.departamento?.nome || ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return alvo.includes(termo);
    });
  }, [cursos, campusFiltro, buscaCurso]);

  const optativasFiltradas = useMemo(() => {
    if (!fluxo) return [];
    const termo = buscaOptativa
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    return fluxo.optativas.filter((mat) => {
      if (termo) {
        const alvo = `${mat.codigo_materia} ${mat.nome} ${mat.departamento_codigo || ''}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      if (filtroOptativa !== 'todas') {
        const st = calcularStatusMateriaFluxo(mat, dadosContexto, autenticado);
        if (filtroOptativa === 'liberadas' && st !== 'liberada') return false;
        if (filtroOptativa === 'com-prereq' && mat.pre_requisitos.length === 0) return false;
        if (filtroOptativa === 'feitas' && st !== 'aprovada' && st !== 'feita') return false;
      }
      return true;
    });
  }, [fluxo, buscaOptativa, filtroOptativa, dadosContexto, autenticado]);

  const handleAbrirMateria = useCallback(
    (codigo: string, nivelRaw?: string | null) => {
      onSelectMateria(codigo, nivelDaApi(nivelRaw) ?? 'graduacao');
    },
    [onSelectMateria],
  );

  const handleAlternarConcluido = useCallback(
    async (codigo: string, marcarConcluida: boolean) => {
      if (!token) {
        onNavigateLogin?.();
        return;
      }
      const cod = normalizarCodigo(codigo);
      setSalvandoCodigo(cod);
      try {
        await atualizarStatusMateriaApi(token, {
          codigo_materia: cod,
          status: marcarConcluida ? 'concluida' : 'remover',
        });
        setContexto((prev) => {
          const base: ContextoAcademico = prev ?? {
            curso_nome: usuario?.curso_nome || '',
            curso_codigo: usuario?.curso_codigo || null,
            avaliacoes: [],
            materias_status: [],
            naturezas_curso: {},
          };
          const resto = base.materias_status.filter(
            (item) => normalizarCodigo(item.codigo_materia) !== cod,
          );
          return {
            ...base,
            materias_status: marcarConcluida
              ? [...resto, { codigo_materia: cod, status: 'concluida', mencao_obtida: null }]
              : resto,
          };
        });
      } catch {
        // Silencioso: usuário pode tentar novamente
      } finally {
        setSalvandoCodigo(null);
      }
    },
    [token, onNavigateLogin, usuario?.curso_nome, usuario?.curso_codigo],
  );

  const alternarFixar = useCallback((codigo: string) => {
    const cod = normalizarCodigo(codigo);
    setCodigoFixado((prev) => (prev === cod ? null : cod));
  }, []);

  const alternarSemestreAccordion = (sem: number) => {
    setSemestresAbertos((prev) => {
      const next = new Set(prev);
      if (next.has(sem)) next.delete(sem);
      else next.add(sem);
      return next;
    });
  };

  const todosAbertos =
    fluxo !== null &&
    fluxo.semestres.length > 0 &&
    fluxo.semestres.every((s) => semestresAbertos.has(s.semestre));

  const alternarTodosSemestres = () => {
    if (!fluxo) return;
    if (todosAbertos) {
      setSemestresAbertos(new Set());
    } else {
      setSemestresAbertos(new Set(fluxo.semestres.map((s) => s.semestre)));
    }
  };

  const selecionarCurso = (curso: CursoResumo) => {
    setCursoCodigoSel(curso.codigo);
    setCursoNomeSel(curso.nome);
    setSeletorAberto(false);
    mudarAba('obrigatorias');
  };

  // Estado vazio específico do Perfil sem curso definido
  if (modo === 'perfil' && !cursoCodigoAtivo && !cursoNomeAtivo) {
    return (
      <View style={styles.emptyCard}>
        <GraduationCap size={32} color={theme.colors.dark} strokeWidth={2.2} />
        <Text style={styles.emptyTitle}>Defina seu curso para ver seu fluxograma</Text>
        <Text style={styles.emptyDesc}>
          Selecione seu curso oficial da UnB nas informações do estudante acima para acompanhar obrigatórias, optativas e pré-requisitos.
        </Text>
        <View style={styles.emptyActions}>
          {onIrSelecionarCursoPerfil ? (
            <CartoonButton variant="primary" size="sm" onPress={onIrSelecionarCursoPerfil}>
              Escolher meu curso
            </CartoonButton>
          ) : null}
          {onExplorarOutrosCursos ? (
            <CartoonButton variant="dark" appearance="outline" size="sm" onPress={onExplorarOutrosCursos}>
              Explorar fluxogramas
            </CartoonButton>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.wrapper,
        fullBleed && styles.wrapperFullBleed,
        preencherAltura && styles.wrapperFillHeight,
      ]}
    >
      {/* Seletor pesquisável de curso (apenas modo Catálogo) */}
      {modo === 'catalogo' ? (
        <View style={styles.selectorCard}>
          <View style={styles.selectorHeader}>
            <View style={styles.selectorTitleRow}>
              <GraduationCap size={18} color={theme.colors.dark} strokeWidth={2.5} />
              <Text style={styles.selectorTitle}>ESCOLHA O CURSO ({cursos.length})</Text>
            </View>
            <Pressable
              onPress={() => setSeletorAberto((v) => !v)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.togglePickerBtn, pressed && styles.pressed]}
            >
              <Text style={styles.togglePickerTxt}>
                {seletorAberto ? 'Fechar lista' : 'Trocar curso'}
              </Text>
              {seletorAberto ? (
                <ChevronUp size={15} color={theme.colors.dark} strokeWidth={2.5} />
              ) : (
                <ChevronDown size={15} color={theme.colors.dark} strokeWidth={2.5} />
              )}
            </Pressable>
          </View>

          {seletorAberto || (!fluxo && !carregandoFluxo) ? (
            <View style={styles.pickerBody}>
              <View style={styles.searchBox}>
                <Search size={16} color={theme.colors.dark} strokeWidth={2.3} />
                <TextInput
                  value={buscaCurso}
                  onChangeText={setBuscaCurso}
                  placeholder="Buscar por curso, código (ex.: 6360/2) ou departamento..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.searchInput}
                  autoCorrect={false}
                />
                {buscaCurso ? (
                  <Pressable onPress={() => setBuscaCurso('')}>
                    <X size={15} color="#6B7280" />
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.campusRow}>
                {OPCOES_CAMPUS.map((c) => {
                  const ativo = campusFiltro === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => setCampusFiltro(c.id)}
                      style={[styles.campusChip, ativo && styles.campusChipAtivo]}
                    >
                      <Text style={[styles.campusChipTxt, ativo && styles.campusChipTxtAtivo]}>
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {carregandoCursos ? (
                <SkeletonBlock height={120} borderRadius={4} />
              ) : erroCursos ? (
                <View style={styles.inlineError}>
                  <Text style={styles.inlineErrorTxt}>{erroCursos}</Text>
                </View>
              ) : cursosFiltrados.length === 0 ? (
                <Text style={styles.emptyMiniTxt}>Nenhum curso encontrado com esse filtro.</Text>
              ) : (
                <ScrollView
                  style={styles.cursosList}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator
                >
                  {cursosFiltrados.map((item) => {
                    const selecionado = fluxo?.curso.codigo === item.codigo;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => selecionarCurso(item)}
                        style={({ pressed }) => [
                          styles.cursoItem,
                          selecionado && styles.cursoItemAtivo,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View style={styles.cursoItemEsq}>
                          <Text
                            style={[
                              styles.cursoItemNome,
                              selecionado && styles.cursoItemNomeAtivo,
                            ]}
                            numberOfLines={1}
                          >
                            {item.nome}
                          </Text>
                          <Text style={styles.cursoItemMeta}>
                            {item.codigo} · {item.departamento?.codigo || 'UnB'} ·{' '}
                            {item.total_obrigatorias} obrig. · {item.total_optativas} opt.
                          </Text>
                        </View>
                        {item.periodo_entrada_vigor ? (
                          <View style={styles.vigenciaMini}>
                            <Text style={styles.vigenciaMiniTxt}>
                              {item.periodo_entrada_vigor}
                            </Text>
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Loading */}
      {carregandoFluxo ? (
        <View style={styles.skeletonWrap}>
          <SkeletonBlock height={112} borderRadius={4} />
          <View style={styles.skeletonCols}>
            <SkeletonBlock height={260} borderRadius={4} style={styles.flex1} />
            <SkeletonBlock height={260} borderRadius={4} style={styles.flex1} />
            {!isMobile ? (
              <SkeletonBlock height={260} borderRadius={4} style={styles.flex1} />
            ) : null}
          </View>
        </View>
      ) : erroFluxo ? (
        <View style={styles.emptyCard}>
          <AlertCircle size={30} color={theme.colors.danger} strokeWidth={2.4} />
          <Text style={styles.emptyTitle}>Erro ao carregar fluxograma</Text>
          <Text style={styles.emptyDesc}>{erroFluxo}</Text>
          <View style={styles.emptyActions}>
            <CartoonButton
              variant="primary"
              size="sm"
              onPress={() => setRetryKey((k) => k + 1)}
              leftIcon={<RefreshCw size={14} color={theme.colors.white} strokeWidth={2.5} />}
            >
              Tentar novamente
            </CartoonButton>
            {onExplorarOutrosCursos ? (
              <CartoonButton variant="dark" appearance="outline" size="sm" onPress={onExplorarOutrosCursos}>
                Ver outros cursos
              </CartoonButton>
            ) : null}
          </View>
        </View>
      ) : fluxo && progresso ? (
        <>
          {/* Card Resumo da Matriz (100% da largura no modo fullBleed/curso) */}
          {!ocultarResumoHeader ? (
          <View style={[styles.resumoCard, fullBleed && styles.resumoCardFullBleed]}>
            <View style={styles.resumoFaixa} />
            <View style={[styles.resumoBody, isMobile && styles.resumoBodyMobile]}>
              <View style={styles.resumoHeader}>
                <View style={styles.resumoTituloCol}>
                  <View style={styles.resumoBadges}>
                    <View style={styles.codBadge}>
                      <Text style={styles.codBadgeTxt}>MATRIZ {fluxo.curso.codigo}</Text>
                    </View>
                    {fluxo.curso.periodo_entrada_vigor ? (
                      <View style={styles.vigorBadge}>
                        <Text style={styles.vigorBadgeTxt}>
                          VIGÊNCIA {fluxo.curso.periodo_entrada_vigor}
                        </Text>
                      </View>
                    ) : null}
                    {fluxo.curso.departamento?.codigo ? (
                      <View style={styles.deptoBadge}>
                        <Text style={styles.deptoBadgeTxt}>
                          {fluxo.curso.departamento.codigo}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={[styles.cursoTitulo, isMobile && styles.cursoTituloMobile]}>
                    {fluxo.curso.nome}
                  </Text>
                  <Text style={styles.cursoSub}>
                    {[
                      fluxo.curso.modalidade,
                      fluxo.curso.prazo_medio
                        ? `Prazo: ${fluxo.curso.prazo_minimo}–${fluxo.curso.prazo_medio}–${fluxo.curso.prazo_maximo} sem.`
                        : null,
                      fluxo.curso.ch_total_minima
                        ? `CH Total: ${fluxo.curso.ch_total_minima}h`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>

                <View style={styles.kpisGrid}>
                  <View style={[styles.kpiBox, styles.kpiObrig]}>
                    <Text style={styles.kpiValor}>
                      {autenticado
                        ? `${progresso.obrigFeitas}/${progresso.obrigTotal}`
                        : progresso.obrigTotal}
                    </Text>
                    <Text style={styles.kpiLabel}>OBRIGATÓRIAS</Text>
                  </View>
                  <View style={[styles.kpiBox, styles.kpiOpt]}>
                    <Text style={styles.kpiValor}>
                      {autenticado
                        ? `${progresso.creditosOptFeitos}/${progresso.creditosOptMeta || '—'}`
                        : progresso.optTotal}
                    </Text>
                    <Text style={styles.kpiLabel}>
                      {autenticado ? 'CR. OPT.' : 'OPTATIVAS'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Barra de progresso quando autenticado */}
              {autenticado ? (
                <View style={styles.progressoWrap}>
                  <View style={styles.progressoLabels}>
                    <Text style={styles.progressoTxt}>
                      Progresso nas obrigatórias ({progresso.creditosObrigFeitos}/{progresso.creditosObrigMeta} cr.)
                    </Text>
                    <Text style={styles.progressoPct}>{progresso.percentualObrig}%</Text>
                  </View>
                  <View style={styles.progressoTrack}>
                    <View
                      style={[
                        styles.progressoFill,
                        { width: `${Math.min(100, progresso.percentualObrig)}%` },
                      ]}
                    />
                  </View>
                </View>
              ) : onNavigateLogin ? (
                <Pressable
                  onPress={onNavigateLogin}
                  accessibilityRole="button"
                  style={styles.loginHint}
                >
                  <Lock size={14} color={theme.colors.dark} strokeWidth={2.5} />
                  <Text style={styles.loginHintTxt}>
                    Entre com sua conta UnB para marcar disciplinas feitas e acompanhar seus pré-requisitos liberados.
                  </Text>
                  <Text style={styles.loginHintCta}>Entrar →</Text>
                </Pressable>
              ) : null}

              {/* Controles: Abas Obrigatórias/Optativas + Toggle Colunas/Fluxo */}
              <View style={styles.toolbarRow}>
                <View style={styles.abasGroup}>
                  <Pressable
                    onPress={() => mudarAba('obrigatorias')}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: abaAtual === 'obrigatorias' }}
                    style={[styles.abaBtn, abaAtual === 'obrigatorias' && styles.abaBtnAtiva]}
                  >
                    <Layers
                      size={14}
                      color={abaAtual === 'obrigatorias' ? theme.colors.white : theme.colors.dark}
                      strokeWidth={2.4}
                    />
                    <Text
                      style={[
                        styles.abaBtnTxt,
                        abaAtual === 'obrigatorias' && styles.abaBtnTxtAtiva,
                      ]}
                    >
                      Obrigatórias ({progresso.obrigTotal})
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => mudarAba('optativas')}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: abaAtual === 'optativas' }}
                    style={[styles.abaBtn, abaAtual === 'optativas' && styles.abaBtnAtivaOpt]}
                  >
                    <Sparkles
                      size={14}
                      color={abaAtual === 'optativas' ? theme.colors.white : theme.colors.dark}
                      strokeWidth={2.4}
                    />
                    <Text
                      style={[
                        styles.abaBtnTxt,
                        abaAtual === 'optativas' && styles.abaBtnTxtAtiva,
                      ]}
                    >
                      Optativas ({progresso.optTotal})
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.toolbarDir}>
                  {abaAtual === 'obrigatorias' && !isMobile ? (
                    <View style={styles.modoToggle}>
                      <Pressable
                        onPress={() => mudarModoVis('colunas')}
                        accessibilityRole="button"
                        style={[
                          styles.modoBtn,
                          modoVisAtual === 'colunas' && styles.modoBtnAtivo,
                        ]}
                      >
                        <Columns3
                          size={14}
                          color={modoVisAtual === 'colunas' ? theme.colors.white : theme.colors.dark}
                          strokeWidth={2.4}
                        />
                        <Text
                          style={[
                            styles.modoBtnTxt,
                            modoVisAtual === 'colunas' && styles.modoBtnTxtAtivo,
                          ]}
                        >
                          Colunas
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => mudarModoVis('fluxo')}
                        accessibilityRole="button"
                        style={[
                          styles.modoBtn,
                          modoVisAtual === 'fluxo' && styles.modoBtnAtivo,
                        ]}
                      >
                        <GitBranch
                          size={14}
                          color={modoVisAtual === 'fluxo' ? theme.colors.white : theme.colors.dark}
                          strokeWidth={2.4}
                        />
                        <Text
                          style={[
                            styles.modoBtnTxt,
                            modoVisAtual === 'fluxo' && styles.modoBtnTxtAtivo,
                          ]}
                        >
                          Fluxo
                        </Text>
                      </Pressable>
                    </View>
                  ) : abaAtual === 'obrigatorias' && isMobile ? (
                    <Pressable onPress={alternarTodosSemestres} style={styles.accordionAllBtn}>
                      <Text style={styles.accordionAllTxt}>
                        {todosAbertos ? 'Recolher tudo' : 'Expandir tudo'}
                      </Text>
                    </Pressable>
                  ) : null}

                  {modo === 'perfil' && onExplorarOutrosCursos ? (
                    <Pressable onPress={onExplorarOutrosCursos} style={styles.linkCatalogoBtn}>
                      <BookOpen size={13} color={theme.colors.primary} strokeWidth={2.4} />
                      <Text style={styles.linkCatalogoTxt}>Outros cursos</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
          ) : null}

          {/* CONTEÚDO: 2 COLUNAS NA CURSO SCREEN (SLIDE + PAINEL LATERAL IGUAL À BCE) */}
          <View
            style={[
              fullBleed && isDesktop && styles.splitDesktopRow,
              preencherAltura && styles.splitDesktopRowFillHeight,
            ]}
          >
          <View
            style={[
              fullBleed && isDesktop && styles.splitMainCol,
              preencherAltura && styles.splitMainColFillHeight,
            ]}
          >
          {/* CONTEÚDO: ABA OBRIGATÓRIAS */}
          {abaAtual === 'obrigatorias' ? (
            fluxo.semestres.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Nenhuma obrigatória cadastrada</Text>
                <Text style={styles.emptyDesc}>
                  Confira a aba de Optativas para ver os componentes vinculados a esta matriz.
                </Text>
              </View>
            ) : (
              <View style={[styles.boardSection, preencherAltura && styles.boardSectionFillHeight]}>
                {isMobile ? (
                  /* MOBILE: ACORDEÃO POR SEMESTRE */
                  <ScrollView
                    scrollEnabled={preencherAltura}
                    showsVerticalScrollIndicator={preencherAltura}
                    style={preencherAltura ? styles.flex1Min0 : undefined}
                    contentContainerStyle={[
                      styles.accordionList,
                      fullBleed && styles.conteudoCentralizado,
                    ]}
                  >
                    {fluxo.semestres.map((sem) => {
                      const aberto = semestresAbertos.has(sem.semestre);
                      const feitas = sem.materias.filter((m) =>
                        dadosContexto.codigosConcluidos.has(normalizarCodigo(m.codigo_materia)),
                      ).length;
                      return (
                        <View key={`acc-${sem.semestre}`} style={styles.accordionCard}>
                          <Pressable
                            onPress={() => alternarSemestreAccordion(sem.semestre)}
                            accessibilityRole="button"
                            accessibilityState={{ expanded: aberto }}
                            style={styles.accordionHeader}
                          >
                            <View style={styles.accordionTitleWrap}>
                              <View style={styles.semNumBadge}>
                                <Text style={styles.semNumBadgeTxt}>{sem.semestre}º</Text>
                              </View>
                              <View>
                                <Text style={styles.accordionTitle}>
                                  {sem.semestre}º Semestre
                                </Text>
                                <Text style={styles.accordionMeta}>
                                  {sem.materias.length} disciplinas · {sem.total_creditos} cr. ·{' '}
                                  {sem.total_ch}h
                                </Text>
                              </View>
                            </View>
                            <View style={styles.accordionDir}>
                              {autenticado ? (
                                <View style={styles.accProgressPill}>
                                  <Text style={styles.accProgressTxt}>
                                    {feitas}/{sem.materias.length}
                                  </Text>
                                </View>
                              ) : null}
                              {aberto ? (
                                <ChevronUp size={18} color={theme.colors.dark} strokeWidth={2.5} />
                              ) : (
                                <ChevronDown size={18} color={theme.colors.dark} strokeWidth={2.5} />
                              )}
                            </View>
                          </Pressable>

                          {aberto ? (
                            <View style={styles.accordionBody}>
                              {sem.materias.map((mat) => {
                                const cod = normalizarCodigo(mat.codigo_materia);
                                const status = calcularStatusMateriaFluxo(
                                  mat,
                                  dadosContexto,
                                  autenticado,
                                );
                                const fixado = codigoFixado === cod;
                                return (
                                  <View key={mat.id} style={styles.accItemWrap}>
                                    <CardMateriaFluxo
                                      materia={mat}
                                      status={status}
                                      estadoDestaque={fixado ? 'ativo' : 'normal'}
                                      autenticado={autenticado}
                                      cursadaManual={dadosContexto.concluidasManualmente.has(cod)}
                                      salvando={salvandoCodigo === cod}
                                      fixado={fixado}
                                      onPress={() => alternarFixar(cod)}
                                      onAbrirMateria={() =>
                                        handleAbrirMateria(cod, mat.nivel_de_ensino)
                                      }
                                      onAlternarConcluido={(marcar) =>
                                        handleAlternarConcluido(cod, marcar)
                                      }
                                    />
                                    {fixado ? (
                                      <View style={styles.inlinePreBox}>
                                        <BarraPrerequisitosHover
                                          materia={mat}
                                          autenticado={autenticado}
                                          codigosConcluidos={dadosContexto.codigosConcluidos}
                                          compacto
                                          fixada
                                          onLimparFixacao={() => setCodigoFixado(null)}
                                          onSelectMateria={(c) =>
                                            handleAbrirMateria(c, mat.nivel_de_ensino)
                                          }
                                        />
                                      </View>
                                    ) : null}
                                  </View>
                                );
                              })}
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </ScrollView>
                ) : (
                  /* DESKTOP: CANVAS INTERATIVO COM DRAG PAN, ZOOM E HUD FLUTUANTE (ZERO LAYOUT SHIFT) */
                  <FluxogramaGrafoView
                    titulo={`${modoVisAtual === 'fluxo' ? 'Fluxo Curricular' : 'Grade por Semestre'} — ${fluxo.curso.nome}`}
                    semestres={fluxo.semestres}
                    dadosContexto={dadosContexto}
                    autenticado={autenticado}
                    relacoesHover={relacoesHover}
                    codigoFixado={codigoFixado}
                    salvandoCodigo={salvandoCodigo}
                    fullBleed={fullBleed}
                    preencherAltura={preencherAltura}
                    ocultarHudFlutuante={fullBleed && isDesktop}
                    modoLayout={modoVisAtual}
                    materiaFocada={materiaFocada}
                    onLimparFixacao={() => setCodigoFixado(null)}
                    onHoverMateria={handleHoverMateria}
                    onToggleFixarMateria={alternarFixar}
                    onAbrirMateria={handleAbrirMateria}
                    onAlternarConcluido={handleAlternarConcluido}
                  />
                )}
              </View>
            )
          ) : (
            /* CONTEÚDO: ABA OPTATIVAS (SEPARADA, COM PRÉ-REQ NO HOVER SEM LAYOUT SHIFT) */
            <ScrollView
              scrollEnabled={preencherAltura}
              showsVerticalScrollIndicator={preencherAltura}
              style={preencherAltura ? styles.flex1Min0 : undefined}
              contentContainerStyle={[
                styles.optativasSection,
                fullBleed && styles.optativasPadFullBleed,
              ]}
            >
              <View style={styles.optToolbar}>
                <View style={[styles.searchBox, styles.flex1]}>
                  <Search size={16} color={theme.colors.dark} strokeWidth={2.3} />
                  <TextInput
                    value={buscaOptativa}
                    onChangeText={setBuscaOptativa}
                    placeholder="Filtrar optativas por código, nome ou departamento..."
                    placeholderTextColor="#9CA3AF"
                    style={styles.searchInput}
                    autoCorrect={false}
                  />
                  {buscaOptativa ? (
                    <Pressable onPress={() => setBuscaOptativa('')}>
                      <X size={15} color="#6B7280" />
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.optChips}>
                  {(
                    [
                      { id: 'todas', label: 'Todas' },
                      { id: 'liberadas', label: 'Liberadas' },
                      { id: 'com-prereq', label: 'Com pré-req.' },
                      ...(autenticado ? [{ id: 'feitas', label: 'Feitas' }] : []),
                    ] as { id: FiltroOptativa; label: string }[]
                  ).map((chip) => {
                    const ativo = filtroOptativa === chip.id;
                    return (
                      <Pressable
                        key={chip.id}
                        onPress={() => setFiltroOptativa(chip.id)}
                        style={[styles.campusChip, ativo && styles.optChipAtivo]}
                      >
                        <Text style={[styles.campusChipTxt, ativo && styles.campusChipTxtAtivo]}>
                          {chip.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Faixa superior de ALTURA FIXA para hover de optativas (zero layout shift!) */}
              {!isMobile ? (
                <View style={styles.optInspectorSlot}>
                  {optativaHover && mapaMaterias.get(optativaHover) ? (
                    (() => {
                      const matOpt = mapaMaterias.get(optativaHover)!;
                      return (
                        <BarraPrerequisitosHover
                          materia={matOpt}
                          autenticado={autenticado}
                          codigosConcluidos={dadosContexto.codigosConcluidos}
                          compacto
                          onSelectMateria={(c) => handleAbrirMateria(c, matOpt.nivel_de_ensino)}
                        />
                      );
                    })()
                  ) : (
                    <View style={styles.dicaHoverBarFixed}>
                      <Sparkles size={14} color={theme.colors.dark} strokeWidth={2.4} />
                      <Text style={styles.dicaHoverTxt}>
                        Passe o mouse sobre qualquer optativa abaixo para inspecionar seus pré-requisitos aqui e no card.
                      </Text>
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.dicaHoverBar}>
                  <Sparkles size={13} color={theme.colors.dark} strokeWidth={2.4} />
                  <Text style={styles.dicaHoverTxt}>
                    Toque em uma optativa para revelar seus pré-requisitos.
                  </Text>
                </View>
              )}

              {optativasFiltradas.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>Nenhuma optativa encontrada</Text>
                  <Text style={styles.emptyDesc}>
                    Ajuste a busca ou limpe os filtros para ver todas as optativas da matriz.
                  </Text>
                </View>
              ) : (
                <View style={styles.optGrid}>
                  {optativasFiltradas.map((mat: FluxogramaMateria) => {
                    const cod = normalizarCodigo(mat.codigo_materia);
                    const status = calcularStatusMateriaFluxo(mat, dadosContexto, autenticado);
                    const mostrandoPre = isMobile
                      ? optativaAbertaMobile === cod
                      : optativaHover === cod;
                    return (
                      <View
                        key={mat.id}
                        style={[
                          styles.optCardWrap,
                          isMobile && styles.optCardWrapMobile,
                          mostrandoPre && styles.optCardWrapAtivo,
                        ]}
                        {...(Platform.OS === 'web'
                          ? {
                              onMouseEnter: () => setOptativaHover(cod),
                              onMouseLeave: () =>
                                setOptativaHover((prev) => (prev === cod ? null : prev)),
                            }
                          : {})}
                      >
                        <CardMateriaFluxo
                          materia={mat}
                          status={status}
                          estadoDestaque={mostrandoPre ? 'ativo' : 'normal'}
                          autenticado={autenticado}
                          cursadaManual={dadosContexto.concluidasManualmente.has(cod)}
                          salvando={salvandoCodigo === cod}
                          onPress={() => {
                            if (isMobile) {
                              setOptativaAbertaMobile((prev) => (prev === cod ? null : cod));
                            } else {
                              handleAbrirMateria(cod, mat.nivel_de_ensino);
                            }
                          }}
                          onAbrirMateria={() => handleAbrirMateria(cod, mat.nivel_de_ensino)}
                          onAlternarConcluido={(marcar) =>
                            handleAlternarConcluido(cod, marcar)
                          }
                        />
                        {mostrandoPre ? (
                          <View
                            pointerEvents="none"
                            style={[
                              styles.optPopover,
                              !isMobile && styles.optPopoverFloating,
                            ]}
                          >
                            {mat.pre_requisitos.length === 0 ? (
                              <Text style={styles.optPopoverLivre}>
                                Sem pré-requisitos — livre para cursar.
                              </Text>
                            ) : (
                              <View style={styles.optPopoverInner}>
                                <Text style={styles.optPopoverLabel}>PRÉ-REQUISITOS:</Text>
                                <View style={styles.optPopoverChips}>
                                  {mat.pre_requisitos.map((r) => {
                                    const ok = dadosContexto.codigosConcluidos.has(
                                      normalizarCodigo(r.codigo),
                                    );
                                    return (
                                      <View
                                        key={r.codigo}
                                        style={[
                                          styles.optReqPill,
                                          ok && styles.optReqPillOk,
                                        ]}
                                      >
                                        <Text
                                          style={[
                                            styles.optReqPillTxt,
                                            ok && styles.optReqPillTxtOk,
                                          ]}
                                        >
                                          {r.codigo}
                                        </Text>
                                      </View>
                                    );
                                  })}
                                </View>
                              </View>
                            )}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          )}
          </View>

          {fullBleed && isDesktop ? (
            <View style={[styles.splitSideCol, preencherAltura && styles.splitSideColFill]}>
              {ocultarResumoHeader ? (
                <View style={styles.sideControlsBox}>
                  <Text style={styles.sideControlsLabel}>VISUALIZAÇÃO</Text>
                  <View style={styles.sideAbasRow}>
                    <Pressable
                      onPress={() => mudarAba('obrigatorias')}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: abaAtual === 'obrigatorias' }}
                      style={[
                        styles.sideCtrlBtn,
                        abaAtual === 'obrigatorias' && styles.abaBtnAtiva,
                      ]}
                    >
                      <Layers
                        size={13}
                        color={abaAtual === 'obrigatorias' ? theme.colors.white : theme.colors.dark}
                        strokeWidth={2.5}
                      />
                      <Text
                        style={[
                          styles.sideCtrlTxt,
                          abaAtual === 'obrigatorias' && styles.abaBtnTxtAtiva,
                        ]}
                      >
                        Obrig. ({progresso.obrigTotal})
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => mudarAba('optativas')}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: abaAtual === 'optativas' }}
                      style={[
                        styles.sideCtrlBtn,
                        abaAtual === 'optativas' && styles.abaBtnAtivaOpt,
                      ]}
                    >
                      <Sparkles
                        size={13}
                        color={abaAtual === 'optativas' ? theme.colors.white : theme.colors.dark}
                        strokeWidth={2.5}
                      />
                      <Text
                        style={[
                          styles.sideCtrlTxt,
                          abaAtual === 'optativas' && styles.abaBtnTxtAtiva,
                        ]}
                      >
                        Opt. ({progresso.optTotal})
                      </Text>
                    </Pressable>
                  </View>

                  {abaAtual === 'obrigatorias' ? (
                    <View style={styles.sideModoRow}>
                      <Pressable
                        onPress={() => mudarModoVis('colunas')}
                        accessibilityRole="button"
                        style={[
                          styles.sideModoBtn,
                          modoVisAtual === 'colunas' && styles.modoBtnAtivo,
                        ]}
                      >
                        <Columns3
                          size={13}
                          color={modoVisAtual === 'colunas' ? theme.colors.white : theme.colors.dark}
                          strokeWidth={2.5}
                        />
                        <Text
                          style={[
                            styles.sideCtrlTxt,
                            modoVisAtual === 'colunas' && styles.modoBtnTxtAtivo,
                          ]}
                        >
                          Colunas
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => mudarModoVis('fluxo')}
                        accessibilityRole="button"
                        style={[
                          styles.sideModoBtn,
                          modoVisAtual === 'fluxo' && styles.modoBtnAtivo,
                        ]}
                      >
                        <GitBranch
                          size={13}
                          color={modoVisAtual === 'fluxo' ? theme.colors.white : theme.colors.dark}
                          strokeWidth={2.5}
                        />
                        <Text
                          style={[
                            styles.sideCtrlTxt,
                            modoVisAtual === 'fluxo' && styles.modoBtnTxtAtivo,
                          ]}
                        >
                          Fluxo
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <ScrollView
                scrollEnabled={preencherAltura}
                showsVerticalScrollIndicator={false}
                style={preencherAltura ? styles.flex1Min0 : undefined}
              >
              <PainelDetalheMateriaFluxo
                materia={materiaPainelLateral}
                status={
                  materiaPainelLateral
                    ? calcularStatusMateriaFluxo(materiaPainelLateral, dadosContexto, autenticado)
                    : null
                }
                autenticado={autenticado}
                codigosConcluidos={dadosContexto.codigosConcluidos}
                cursadaManual={
                  materiaPainelLateral
                    ? dadosContexto.concluidasManualmente.has(
                        normalizarCodigo(materiaPainelLateral.codigo_materia),
                      )
                    : false
                }
                salvando={
                  materiaPainelLateral
                    ? salvandoCodigo === normalizarCodigo(materiaPainelLateral.codigo_materia)
                    : false
                }
                fixada={
                  materiaPainelLateral !== null &&
                  codigoFixado === normalizarCodigo(materiaPainelLateral.codigo_materia)
                }
                onLimparFixacao={() => setCodigoFixado(null)}
                onFocarMateria={(cod) => {
                  const norm = normalizarCodigo(cod);
                  if (mapaMaterias.has(norm)) {
                    setCodigoFixado(norm);
                  } else {
                    handleAbrirMateria(norm, materiaPainelLateral?.nivel_de_ensino);
                  }
                }}
                onAbrirMateria={handleAbrirMateria}
                onAlternarConcluido={handleAlternarConcluido}
              />
              </ScrollView>
            </View>
          ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 18,
  },
  wrapperFullBleed: {
    gap: 0,
  },
  wrapperFillHeight: {
    flex: 1,
    minHeight: 0,
  },
  splitDesktopRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  splitDesktopRowFillHeight: {
    flex: 1,
    minHeight: 0,
    borderBottomWidth: 0,
  },
  splitMainCol: {
    flex: 1,
    minWidth: 0,
  },
  splitMainColFillHeight: {
    minHeight: 0,
  },
  flex1Min0: {
    flex: 1,
    minHeight: 0,
  },
  boardSectionFillHeight: {
    flex: 1,
    minHeight: 0,
  },
  splitSideCol: {
    width: 348,
    flexShrink: 0,
    backgroundColor: '#FAF7EE',
    borderLeftWidth: 2.5,
    borderLeftColor: theme.colors.dark,
  },
  splitSideColFill: {
    flexDirection: 'column',
    minHeight: 0,
  },
  sideControlsBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F3EFE4',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    gap: 8,
  },
  sideControlsLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#4B5563',
    letterSpacing: 0.9,
  },
  sideAbasRow: {
    flexDirection: 'row',
    gap: 6,
  },
  sideCtrlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingVertical: 7,
    paddingHorizontal: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  sideCtrlTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  sideModoRow: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: theme.colors.white,
  },
  sideModoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  optativasPadFullBleed: {
    padding: 20,
  },
  resumoCardFullBleed: {
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: 'none' } as object) : {}),
  },
  conteudoCentralizado: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  optInspectorSlot: {
    minHeight: 92,
    maxHeight: 118,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  dicaHoverBarFixed: {
    height: 92,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 16,
  },
  flex1: {
    flex: 1,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  selectorCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 14,
    gap: 12,
    ...sombra(3),
  },
  selectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  selectorTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  selectorTitle: {
    color: theme.colors.dark,
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  togglePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  togglePickerTxt: {
    color: theme.colors.dark,
    fontSize: 11.5,
    fontWeight: '800',
  },
  pickerBody: {
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 11,
    minHeight: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: theme.colors.dark,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  campusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  campusChip: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  campusChipAtivo: {
    backgroundColor: theme.colors.dark,
  },
  optChipAtivo: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.dark,
  },
  campusChipTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  campusChipTxtAtivo: {
    color: theme.colors.white,
  },
  cursosList: {
    maxHeight: 260,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    backgroundColor: theme.colors.surface.cardWarm,
  },
  cursoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(31,31,31,0.1)',
  },
  cursoItemAtivo: {
    backgroundColor: '#DBEAFE',
  },
  cursoItemEsq: {
    flex: 1,
    gap: 2,
  },
  cursoItemNome: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  cursoItemNomeAtivo: {
    color: theme.colors.primary,
  },
  cursoItemMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
  },
  vigenciaMini: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  vigenciaMiniTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  skeletonWrap: {
    gap: 14,
  },
  skeletonCols: {
    flexDirection: 'row',
    gap: 12,
  },
  emptyCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    ...sombra(3),
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    color: '#4B5563',
    textAlign: 'center',
    maxWidth: 460,
    lineHeight: 19,
  },
  emptyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
    justifyContent: 'center',
  },
  emptyMiniTxt: {
    fontSize: 12.5,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 12,
  },
  inlineError: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: theme.colors.danger,
    borderRadius: 3,
    padding: 10,
  },
  inlineErrorTxt: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '700',
  },
  resumoCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(4),
  },
  resumoFaixa: {
    height: 6,
    backgroundColor: theme.colors.secondary,
  },
  resumoBody: {
    padding: 18,
    gap: 14,
  },
  resumoBodyMobile: {
    padding: 14,
  },
  resumoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 14,
  },
  resumoTituloCol: {
    flex: 1,
    minWidth: 220,
    gap: 6,
  },
  resumoBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  codBadge: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  codBadgeTxt: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  vigorBadge: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  vigorBadgeTxt: {
    color: theme.colors.dark,
    fontSize: 10,
    fontWeight: '900',
  },
  deptoBadge: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  deptoBadgeTxt: {
    color: theme.colors.dark,
    fontSize: 10,
    fontWeight: '900',
  },
  cursoTitulo: {
    fontSize: 21,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 26,
  },
  cursoTituloMobile: {
    fontSize: 18,
    lineHeight: 22,
  },
  cursoSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#4B5563',
  },
  kpisGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiBox: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 96,
  },
  kpiObrig: {
    backgroundColor: '#D1FAE5',
  },
  kpiOpt: {
    backgroundColor: '#FEF3C7',
  },
  kpiValor: {
    fontSize: 19,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  kpiLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  progressoWrap: {
    gap: 6,
  },
  progressoLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressoTxt: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#374151',
  },
  progressoPct: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  progressoTrack: {
    height: 10,
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressoFill: {
    height: '100%',
    backgroundColor: theme.colors.secondary,
  },
  loginHint: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  loginHintTxt: {
    flex: 1,
    minWidth: 180,
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  loginHintCta: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(31,31,31,0.12)',
  },
  abasGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  abaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  abaBtnAtiva: {
    backgroundColor: theme.colors.dark,
  },
  abaBtnAtivaOpt: {
    backgroundColor: theme.colors.secondary,
  },
  abaBtnTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  abaBtnTxtAtiva: {
    color: theme.colors.white,
  },
  toolbarDir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  modoToggle: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
  },
  modoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  modoBtnAtivo: {
    backgroundColor: theme.colors.primary,
  },
  modoBtnTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  modoBtnTxtAtivo: {
    color: theme.colors.white,
  },
  accordionAllBtn: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  accordionAllTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  linkCatalogoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 3,
    backgroundColor: '#EFF6FF',
  },
  linkCatalogoTxt: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  boardSection: {
    gap: 12,
  },
  dicaHoverBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dicaHoverTxt: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#374151',
  },
  colunasScroll: {
    gap: 14,
    paddingBottom: 12,
  },
  colunaSem: {
    width: 238,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(3),
  },
  colunaHeader: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  colunaHeaderTxt: {
    color: theme.colors.white,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  colunaHeaderMeta: {
    color: theme.colors.warning,
    fontSize: 10.5,
    fontWeight: '900',
  },
  colunaCards: {
    padding: 10,
    gap: 10,
    backgroundColor: theme.colors.surface.card,
    flex: 1,
  },
  accordionList: {
    gap: 10,
  },
  accordionCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(3),
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    backgroundColor: theme.colors.surface.cardWarm,
  },
  accordionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  semNumBadge: {
    width: 32,
    height: 32,
    borderRadius: 3,
    backgroundColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  semNumBadgeTxt: {
    color: theme.colors.warning,
    fontSize: 12.5,
    fontWeight: '900',
  },
  accordionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  accordionMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
  },
  accordionDir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accProgressPill: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  accProgressTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#065F46',
  },
  accordionBody: {
    padding: 10,
    gap: 10,
    borderTopWidth: 2,
    borderTopColor: theme.colors.dark,
    backgroundColor: theme.colors.surface.card,
  },
  accItemWrap: {
    gap: 6,
  },
  inlinePreBox: {
    marginTop: 2,
  },
  optativasSection: {
    gap: 12,
  },
  optToolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  optChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  optGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  optCardWrap: {
    width: '31.8%',
    minWidth: 250,
    flexGrow: 1,
    position: 'relative',
    zIndex: 1,
    gap: 6,
  },
  optCardWrapAtivo: {
    zIndex: 40,
  },
  optCardWrapMobile: {
    width: '100%',
    minWidth: 0,
  },
  optPopover: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    padding: 8,
    ...sombra(3),
  },
  optPopoverFloating: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    zIndex: 45,
  },
  optPopoverInner: {
    gap: 4,
  },
  optPopoverLabel: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#92400E',
    letterSpacing: 0.4,
  },
  optPopoverChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  optReqPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  optReqPillOk: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  optReqPillTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#92400E',
  },
  optReqPillTxtOk: {
    color: '#065F46',
  },
  optPopoverLivre: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#065F46',
  },
});
