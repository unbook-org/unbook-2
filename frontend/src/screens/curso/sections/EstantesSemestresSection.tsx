import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { CheckCircle2, ChevronDown, ChevronUp, Search, X } from 'lucide-react-native';
import type { DadosContextoFluxo } from '../../../components/fluxograma/FluxogramaHelpers';
import { calcularStatusMateriaFluxo } from '../../../components/fluxograma/FluxogramaHelpers';
import { curvaCss } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import type { FluxogramaCurso, FluxogramaMateria } from '../../../services/api';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { nivelDaApi, type NivelEnsino } from '../../../utils/nivelEnsino';
import { temaLivroPorIndice } from '../../catalogo/catalogoData';
import { sombra } from '../../materia/estilos';

const BCE_FUNDO = require('../../../../assets/bce_fundo.jpeg');
const COR_OPTATIVAS = '#7C3AED';
const LIMITE_OPTATIVAS_ESTANTE = 16;

function normalizarBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function CardMateriaSemestre({
  materia,
  corTopo,
  index,
  concluida,
  emPrateleira,
  fullWidthMobile = false,
  onPress,
}: {
  materia: FluxogramaMateria;
  corTopo: string;
  index: number;
  concluida: boolean;
  emPrateleira: boolean;
  fullWidthMobile?: boolean;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);
  const reduced = useReducedMotion();
  const depto = (
    materia.departamento_codigo || materia.codigo_materia.replace(/[0-9]/g, '')
  ).toUpperCase();
  const qtdPrereq = materia.pre_requisitos?.length ?? 0;

  return (
    <View
      style={[
        styles.cardEntradaWrap,
        fullWidthMobile && styles.cardEntradaWrapFull,
        hover && styles.cardEntradaWrapHover,
        Platform.OS === 'web' && !reduced
          ? ({
              animationName: 'cartoonFadeUp',
              animationDuration: '280ms',
              animationTimingFunction: curvaCss.saida,
              animationFillMode: 'backwards',
              animationDelay: `${Math.min(index * 35, 240)}ms`,
            } as object)
          : null,
      ]}
    >
      <Pressable
        onPress={onPress}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        {...(Platform.OS === 'web'
          ? ({
              onMouseEnter: () => setHover(true),
              onMouseLeave: () => setHover(false),
            } as object)
          : {})}
        accessibilityRole="button"
        accessibilityLabel={`Abrir matéria ${materia.codigo_materia}: ${materia.nome}`}
        style={({ pressed }) => [
          styles.livroCard,
          fullWidthMobile && styles.livroCardFull,
          emPrateleira && styles.livroCardPrateleira,
          hover && !reduced && styles.livroHover,
          pressed && styles.livroPressed,
          Platform.OS === 'web' && !reduced
            ? ({
                transitionProperty: 'transform, border-color',
                transitionDuration: '200ms',
                transitionTimingFunction: curvaCss.saida,
              } as object)
            : null,
        ]}
      >
        <View style={[styles.faixaTopoLivro, { backgroundColor: corTopo }]} />

        <View style={[styles.livroCorpo, emPrateleira && styles.livroCorpoPrateleira]}>
          <View style={styles.livroTopoRow}>
            <View style={styles.etiquetaDepto}>
              <Text style={styles.etiquetaDeptoTxt}>{depto || 'UNB'}</Text>
            </View>
            <View style={styles.topoDirRow}>
              <View style={styles.codPill}>
                <Text style={styles.codPillTxt}>{materia.codigo_materia}</Text>
              </View>
              {concluida ? (
                <View style={styles.concluidaDot} accessibilityLabel="Disciplina concluída">
                  <CheckCircle2 size={13} color={theme.colors.secondary} strokeWidth={2.8} />
                </View>
              ) : null}
            </View>
          </View>

          <Text style={styles.livroTitulo} numberOfLines={2}>
            {formatarNomeProfessor(materia.nome)}
          </Text>

          <View style={styles.livroRodape}>
            <Text style={styles.livroMeta}>
              {materia.creditos} créd. · {materia.carga_horaria}h
            </Text>
            <View style={[styles.prereqPill, qtdPrereq === 0 && styles.prereqPillLivre]}>
              <Text style={[styles.prereqPillTxt, qtdPrereq === 0 && styles.prereqPillTxtLivre]}>
                {qtdPrereq === 0 ? 'Livre' : `${qtdPrereq} pré-req.`}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

function MolduraEstanteBce({
  nativeId,
  titulo,
  subtitulo,
  corPlaca,
  direitaSlot,
  children,
}: {
  nativeId?: string;
  titulo: string;
  subtitulo: string;
  corPlaca: string;
  direitaSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const isMobile = width < 640;

  return (
    <View nativeID={nativeId} style={styles.estanteMetalWrap}>
      <View style={styles.estanteHeader}>
        <View style={styles.headerEsq}>
          <View style={[styles.placaLateral, { backgroundColor: corPlaca }]} />
          <View style={styles.headerTextos}>
            <Text style={styles.estanteTitulo}>{titulo}</Text>
            <Text style={styles.estanteSub}>{subtitulo}</Text>
          </View>
        </View>
        {direitaSlot ? <View style={styles.headerDir}>{direitaSlot}</View> : null}
      </View>

      <View style={styles.metalFrame}>
        <View style={styles.montanteVertical} accessible={false}>
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
        </View>

        <View style={styles.metalMiolo}>
          <View style={styles.metalFundoTraseiro}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.prateleiraScroll,
                isMobile && styles.prateleiraScrollMobile,
              ]}
            >
              {children}
            </ScrollView>
          </View>

          <View style={styles.bandejaMetal}>
            <View style={styles.bandejaMetalAba} />
          </View>
        </View>

        <View style={styles.montanteVertical} accessible={false}>
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
        </View>
      </View>
    </View>
  );
}

export interface EstantesSemestresSectionProps {
  fluxo: FluxogramaCurso;
  dadosContexto: DadosContextoFluxo;
  autenticado: boolean;
  semestreAlvo?: { numero: number; seq: number } | null;
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
}

export function EstantesSemestresSection({
  fluxo,
  dadosContexto,
  autenticado,
  semestreAlvo,
  onSelectMateria,
}: EstantesSemestresSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const [busca, setBusca] = useState('');
  const [filtroModo, setFiltroModo] = useState<'todos' | 'optativas'>('todos');
  const [semestreAtivoChip, setSemestreAtivoChip] = useState<string>('todos');
  const [expandirOptativas, setExpandirOptativas] = useState(false);

  // Rola suavemente até o semestre clicado no gráfico de ritmo
  useEffect(() => {
    if (!semestreAlvo) return;
    let cancelado = false;
    Promise.resolve().then(() => {
      if (cancelado) return;
      setBusca('');
      setFiltroModo('todos');
      setSemestreAtivoChip(String(semestreAlvo.numero));
    });
    const timer = setTimeout(() => {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document
          .getElementById(`curso-semestre-${semestreAlvo.numero}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [semestreAlvo]);

  const termoNorm = useMemo(() => normalizarBusca(busca), [busca]);

  const corresponde = useMemo(() => {
    return (mat: FluxogramaMateria) => {
      if (!termoNorm) return true;
      const alvo = normalizarBusca(
        `${mat.codigo_materia} ${mat.nome} ${mat.departamento_codigo ?? ''}`,
      );
      return alvo.includes(termoNorm);
    };
  }, [termoNorm]);

  const semestresFiltrados = useMemo(() => {
    if (filtroModo === 'optativas') return [];
    return fluxo.semestres
      .map((sem) => ({
        ...sem,
        materias: sem.materias.filter(corresponde),
      }))
      .filter((sem) => sem.materias.length > 0);
  }, [fluxo.semestres, filtroModo, corresponde]);

  const optativasFiltradas = useMemo(
    () => fluxo.optativas.filter(corresponde),
    [fluxo.optativas, corresponde],
  );

  const abrirMateria = (mat: FluxogramaMateria) => {
    onSelectMateria(mat.codigo_materia, nivelDaApi(mat.nivel_de_ensino) ?? 'graduacao');
  };

  const statusConcluida = (mat: FluxogramaMateria) => {
    const st = calcularStatusMateriaFluxo(mat, dadosContexto, autenticado);
    return st === 'aprovada' || st === 'feita';
  };

  const rolarPara = (id: string) => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const nadaEncontrado = semestresFiltrados.length === 0 && optativasFiltradas.length === 0;
  const mostrarTodasOptativas = expandirOptativas || termoNorm.length > 0 || filtroModo === 'optativas';
  const optativasVisiveis = mostrarTodasOptativas
    ? optativasFiltradas
    : optativasFiltradas.slice(0, LIMITE_OPTATIVAS_ESTANTE);

  return (
    <View nativeID="curso-grade" style={styles.faixa}>
      <Image
        source={BCE_FUNDO}
        style={styles.bgImage}
        resizeMode="cover"
        accessible={false}
      />
      <View style={styles.bgWash} pointerEvents="none" />

      <View style={[styles.container, isMobile && styles.containerMobile]}>
        {/* Cabeçalho da seção */}
        <View style={styles.headerSecao}>
          <View style={styles.kickerRow}>
            <View style={styles.kickerBadge}>
              <Text style={styles.kickerTxt}>02</Text>
            </View>
            <Text style={styles.kickerLabel}>GRADE POR SEMESTRE</Text>
          </View>
          <Text style={[styles.tituloSecao, isMobile && styles.tituloSecaoMobile]}>
            Estantes da matriz curricular
          </Text>
          <Text style={styles.subSecao}>
            Clique em qualquer matéria para abrir ementa, turmas ofertadas e avaliações de docentes.
          </Text>
        </View>

        {/* Barra de busca local + atalhos de semestre */}
        <View style={styles.toolbarCard}>
          <View style={styles.searchRow}>
            <Search size={16} color={theme.colors.dark} strokeWidth={2.5} />
            <TextInput
              value={busca}
              onChangeText={setBusca}
              placeholder="Filtrar matéria por código ou nome..."
              placeholderTextColor="#6B7280"
              style={[styles.searchInput, isMobile && styles.searchInputMobile]}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {busca.length > 0 ? (
              <Pressable
                onPress={() => setBusca('')}
                accessibilityRole="button"
                accessibilityLabel="Limpar filtro de matéria"
                style={({ pressed }) => [styles.clearBtn, pressed && styles.pressMini]}
              >
                <X size={15} color={theme.colors.dark} strokeWidth={2.6} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Pressable
              onPress={() => {
                setFiltroModo('todos');
                setSemestreAtivoChip('todos');
              }}
              style={[
                styles.chip,
                semestreAtivoChip === 'todos' && filtroModo === 'todos' && styles.chipAtivo,
              ]}
            >
              <Text
                style={[
                  styles.chipTxt,
                  semestreAtivoChip === 'todos' && filtroModo === 'todos' && styles.chipTxtAtivo,
                ]}
              >
                Todos os semestres
              </Text>
            </Pressable>

            {fluxo.semestres.map((sem) => {
              const ativo = semestreAtivoChip === String(sem.semestre) && filtroModo === 'todos';
              return (
                <Pressable
                  key={sem.semestre}
                  onPress={() => {
                    setFiltroModo('todos');
                    setSemestreAtivoChip(String(sem.semestre));
                    setTimeout(() => rolarPara(`curso-semestre-${sem.semestre}`), 40);
                  }}
                  style={[styles.chip, ativo && styles.chipAtivo]}
                >
                  <Text style={[styles.chipTxt, ativo && styles.chipTxtAtivo]}>
                    {sem.semestre}º Sem
                  </Text>
                </Pressable>
              );
            })}

            {fluxo.optativas.length > 0 ? (
              <Pressable
                onPress={() => {
                  const proximo = filtroModo === 'optativas' ? 'todos' : 'optativas';
                  setFiltroModo(proximo);
                  setSemestreAtivoChip(proximo === 'optativas' ? 'optativas' : 'todos');
                  if (proximo === 'todos') {
                    setTimeout(() => rolarPara('curso-optativas'), 40);
                  }
                }}
                style={[
                  styles.chip,
                  styles.chipOptativa,
                  filtroModo === 'optativas' && styles.chipOptativaAtivo,
                ]}
              >
                <Text
                  style={[
                    styles.chipTxt,
                    styles.chipOptativaTxt,
                    filtroModo === 'optativas' && styles.chipTxtAtivo,
                  ]}
                >
                  Optativas ({fluxo.optativas.length})
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>

        {/* Lista de estantes metálicas */}
        {nadaEncontrado ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Nenhuma disciplina encontrada</Text>
            <Text style={styles.emptyDesc}>
              Não encontramos matérias para &ldquo;{busca}&rdquo; nesta matriz curricular.
            </Text>
            <Pressable
              onPress={() => {
                setBusca('');
                setFiltroModo('todos');
                setSemestreAtivoChip('todos');
              }}
              style={({ pressed }) => [styles.emptyBtn, pressed && styles.pressMini]}
            >
              <Text style={styles.emptyBtnTxt}>Limpar filtro</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.shelvesStack}>
            {semestresFiltrados.map((sem) => {
              const tema = temaLivroPorIndice(Math.max(0, sem.semestre - 1));
              return (
                <MolduraEstanteBce
                  key={sem.semestre}
                  nativeId={`curso-semestre-${sem.semestre}`}
                  titulo={`${sem.semestre}º SEMESTRE`}
                  subtitulo={`${sem.materias.length} ${sem.materias.length === 1 ? 'disciplina' : 'disciplinas'} · ${sem.total_creditos} créditos · ${sem.total_ch}h`}
                  corPlaca={tema.bg}
                >
                  {sem.materias.map((mat, idx) => (
                    <CardMateriaSemestre
                      key={`${sem.semestre}-${mat.id || mat.codigo_materia}`}
                      materia={mat}
                      corTopo={tema.bg}
                      index={idx}
                      concluida={statusConcluida(mat)}
                      emPrateleira
                      onPress={() => abrirMateria(mat)}
                    />
                  ))}
                </MolduraEstanteBce>
              );
            })}

            {/* Estante de Optativas */}
            {optativasFiltradas.length > 0 ? (
              <View nativeID="curso-optativas" style={styles.optativasWrap}>
                {mostrarTodasOptativas ? (
                  <View style={styles.optativasGridWrap}>
                    <View style={styles.estanteHeader}>
                      <View style={styles.headerEsq}>
                        <View style={[styles.placaLateral, { backgroundColor: COR_OPTATIVAS }]} />
                        <View style={styles.headerTextos}>
                          <Text style={styles.estanteTitulo}>DISCIPLINAS OPTATIVAS</Text>
                          <Text style={styles.estanteSub}>
                            {optativasFiltradas.length} opções disponíveis na matriz
                          </Text>
                        </View>
                      </View>

                      {filtroModo !== 'optativas' && termoNorm.length === 0 ? (
                        <Pressable
                          onPress={() => setExpandirOptativas(false)}
                          accessibilityRole="button"
                          style={({ pressed }) => [styles.toggleOptBtn, pressed && styles.pressMini]}
                        >
                          <ChevronUp size={14} color={theme.colors.dark} strokeWidth={2.7} />
                          <Text style={styles.toggleOptTxt}>RECOLHER PARA ESTANTE</Text>
                        </Pressable>
                      ) : null}
                    </View>

                    <View style={styles.optativasGrid}>
                      {optativasVisiveis.map((mat, idx) => (
                        <CardMateriaSemestre
                          key={`opt-grid-${mat.id || mat.codigo_materia}`}
                          materia={mat}
                          corTopo={COR_OPTATIVAS}
                          index={idx}
                          concluida={statusConcluida(mat)}
                          emPrateleira={false}
                          fullWidthMobile={isMobile}
                          onPress={() => abrirMateria(mat)}
                        />
                      ))}
                    </View>
                  </View>
                ) : (
                  <MolduraEstanteBce
                    titulo="DISCIPLINAS OPTATIVAS"
                    subtitulo={`${optativasFiltradas.length} opções disponíveis na matriz`}
                    corPlaca={COR_OPTATIVAS}
                    direitaSlot={
                      optativasFiltradas.length > LIMITE_OPTATIVAS_ESTANTE ? (
                        <Pressable
                          onPress={() => setExpandirOptativas(true)}
                          accessibilityRole="button"
                          style={({ pressed }) => [styles.toggleOptBtn, pressed && styles.pressMini]}
                        >
                          <Text style={styles.toggleOptTxt}>
                            VER TODAS ({optativasFiltradas.length})
                          </Text>
                          <ChevronDown size={14} color={theme.colors.dark} strokeWidth={2.7} />
                        </Pressable>
                      ) : undefined
                    }
                  >
                    {optativasVisiveis.map((mat, idx) => (
                      <CardMateriaSemestre
                        key={`opt-shelf-${mat.id || mat.codigo_materia}`}
                        materia={mat}
                        corTopo={COR_OPTATIVAS}
                        index={idx}
                        concluida={statusConcluida(mat)}
                        emPrateleira
                        onPress={() => abrirMateria(mat)}
                      />
                    ))}
                  </MolduraEstanteBce>
                )}
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    position: 'relative',
    width: '100%',
    backgroundColor: '#FFFFFF',
  },
  bgImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    opacity: 0.04,
  },
  bgWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  container: {
    position: 'relative',
    zIndex: 2,
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 38,
    gap: 24,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 26,
    gap: 18,
  },
  headerSecao: {
    gap: 6,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kickerBadge: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  kickerTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.warning,
    letterSpacing: 0.6,
  },
  kickerLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#4B5563',
    letterSpacing: 1,
  },
  tituloSecao: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  tituloSecaoMobile: {
    fontSize: 22,
  },
  subSecao: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#4B5563',
  },
  toolbarCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 14,
    gap: 12,
    ...sombra(3),
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  searchInputMobile: {
    fontSize: 16,
  },
  clearBtn: {
    width: 26,
    height: 26,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  chipsRow: {
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 11,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  chipAtivo: {
    backgroundColor: theme.colors.dark,
  },
  chipOptativa: {
    backgroundColor: '#EDE9FE',
    borderColor: COR_OPTATIVAS,
  },
  chipOptativaAtivo: {
    backgroundColor: COR_OPTATIVAS,
    borderColor: theme.colors.dark,
  },
  chipTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  chipOptativaTxt: {
    color: '#5B21B6',
  },
  chipTxtAtivo: {
    color: theme.colors.white,
  },
  shelvesStack: {
    gap: 30,
  },
  estanteMetalWrap: {
    width: '100%',
    gap: 10,
  },
  estanteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  headerEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  placaLateral: {
    width: 8,
    height: 36,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    flexShrink: 0,
  },
  headerTextos: {
    gap: 1,
    flexShrink: 1,
  },
  estanteTitulo: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  estanteSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  headerDir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metalFrame: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  montanteVertical: {
    width: 12,
    backgroundColor: '#A9B2BC',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 1,
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 8,
    zIndex: 3,
  },
  ranhura: {
    width: 4,
    height: 10,
    backgroundColor: '#4B5563',
    borderRadius: 1,
  },
  metalMiolo: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: -2,
  },
  metalFundoTraseiro: {
    backgroundColor: 'rgba(229, 231, 235, 0.55)',
    borderTopWidth: 2,
    borderTopColor: '#9CA3AF',
    paddingTop: 10,
    overflow: 'hidden',
    zIndex: 1,
  },
  bandejaMetal: {
    height: 16,
    width: '100%',
    backgroundColor: '#CBD2D9',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    position: 'relative',
    zIndex: 5,
    ...sombra(3),
  },
  bandejaMetalAba: {
    height: 5,
    width: '100%',
    backgroundColor: '#E5E9EE',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(31,31,31,0.22)',
  },
  prateleiraScroll: {
    gap: 14,
    paddingTop: 26,
    paddingBottom: 0,
    paddingHorizontal: 14,
    alignItems: 'flex-end',
  },
  prateleiraScrollMobile: {
    gap: 12,
    paddingHorizontal: 10,
  },
  cardEntradaWrap: {
    position: 'relative',
    zIndex: 1,
  },
  cardEntradaWrapFull: {
    width: '100%',
  },
  cardEntradaWrapHover: {
    zIndex: 20,
  },
  livroCard: {
    width: 244,
    height: 148,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    flexDirection: 'column',
    overflow: 'hidden',
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  livroCardFull: {
    width: '100%',
  },
  livroCardPrateleira: {
    height: 166,
    marginBottom: -18,
    borderBottomWidth: 0,
  },
  livroHover: {
    transform: [{ translateY: -14 }],
  },
  livroPressed: {
    transform: [{ translateY: 1 }, { scale: 0.97 }],
  },
  faixaTopoLivro: {
    width: '100%',
    height: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
  },
  livroCorpo: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    justifyContent: 'space-between',
    gap: 6,
  },
  livroCorpoPrateleira: {
    paddingBottom: 28,
  },
  livroTopoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  topoDirRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  etiquetaDepto: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  etiquetaDeptoTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  codPill: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  codPillTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  concluidaDot: {
    backgroundColor: '#D1FAE5',
    borderRadius: 10,
    padding: 1.5,
  },
  livroTitulo: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  livroRodape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  livroMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  prereqPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  prereqPillLivre: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  prereqPillTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#92400E',
  },
  prereqPillTxtLivre: {
    color: '#065F46',
  },
  optativasWrap: {
    width: '100%',
  },
  optativasGridWrap: {
    gap: 14,
  },
  optativasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  toggleOptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...sombra(2),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  toggleOptTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  pressMini: {
    transform: [{ scale: 0.96 }],
  },
  emptyBox: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 32,
    alignItems: 'center',
    gap: 10,
    ...sombra(3),
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  emptyDesc: {
    fontSize: 13,
    color: '#4B5563',
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 4,
    backgroundColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  emptyBtnTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
  },
});
