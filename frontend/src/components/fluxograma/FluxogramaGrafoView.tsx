import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Maximize2, Move, ZoomIn, ZoomOut } from 'lucide-react-native';
import Svg, { Path, Polygon } from 'react-native-svg';
import { theme } from '../../constants/theme';
import type { FluxogramaMateria, FluxogramaSemestre } from '../../services/api';
import { sombra } from '../../screens/materia/estilos';
import { BarraPrerequisitosHover } from './BarraPrerequisitosHover';
import { CardMateriaFluxo } from './CardMateriaFluxo';
import {
  calcularStatusMateriaFluxo,
  normalizarCodigo,
  obterEstadoDestaqueCard,
  type DadosContextoFluxo,
  type RelacoesHoverFluxo,
} from './FluxogramaHelpers';

const COL_WIDTH = 228;
const COL_GAP_FLUXO = 56;
const COL_GAP_COLUNAS = 18;
const CARD_HEIGHT = 128;
const CARD_GAP = 14;
const HEADER_HEIGHT = 50;
const BOARD_PADDING = 28;
const MIN_ZOOM = 0.45;
const MAX_ZOOM = 1.45;
const ZOOM_STEP = 0.15;

interface PosicaoNo {
  x: number;
  y: number;
  colIdx: number;
}

export interface FluxogramaGrafoViewProps {
  titulo: string;
  semestres: FluxogramaSemestre[];
  dadosContexto: DadosContextoFluxo;
  autenticado: boolean;
  relacoesHover: RelacoesHoverFluxo | null;
  codigoFixado: string | null;
  salvandoCodigo: string | null;
  fullBleed?: boolean;
  preencherAltura?: boolean;
  ocultarHudFlutuante?: boolean;
  modoLayout?: 'fluxo' | 'colunas';
  materiaFocada?: FluxogramaMateria | null;
  onLimparFixacao?: () => void;
  onHoverMateria: (codigo: string | null) => void;
  onToggleFixarMateria: (codigo: string) => void;
  onAbrirMateria: (codigo: string, nivelRaw?: string | null) => void;
  onAlternarConcluido?: (codigo: string, marcarConcluida: boolean) => void;
}

export function FluxogramaGrafoView({
  titulo,
  semestres,
  dadosContexto,
  autenticado,
  relacoesHover,
  codigoFixado,
  salvandoCodigo,
  fullBleed = false,
  preencherAltura = false,
  ocultarHudFlutuante = false,
  modoLayout = 'fluxo',
  materiaFocada = null,
  onLimparFixacao,
  onHoverMateria,
  onToggleFixarMateria,
  onAbrirMateria,
  onAlternarConcluido,
}: FluxogramaGrafoViewProps) {
  const isWeb = Platform.OS === 'web';
  const colGap = modoLayout === 'fluxo' ? COL_GAP_FLUXO : COL_GAP_COLUNAS;

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [viewportSize, setViewportSize] = useState({ w: 0, h: 0 });

  const viewportRef = useRef<View | null>(null);
  const canvasLayerRef = useRef<View | null>(null);
  const panRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const rafPanRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    ativo: boolean;
    moveu: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    ativo: false,
    moveu: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });
  const arrastouRecentementeRef = useRef(false);
  const resetDragFlagTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const aplicarTransformDom = useCallback(
    (x: number, y: number, z: number) => {
      if (!isWeb) return;
      const el = canvasLayerRef.current as unknown as HTMLElement | null;
      if (el && el.style) {
        el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
      }
    },
    [isWeb],
  );

  const { posicoes, boardWidth, boardHeight, arestas } = useMemo(() => {
    const pos = new Map<string, PosicaoNo>();
    let maxLinhas = 1;

    semestres.forEach((sem, colIdx) => {
      if (sem.materias.length > maxLinhas) {
        maxLinhas = sem.materias.length;
      }
      const x = BOARD_PADDING + colIdx * (COL_WIDTH + colGap);
      sem.materias.forEach((mat, rowIdx) => {
        const y = BOARD_PADDING + HEADER_HEIGHT + rowIdx * (CARD_HEIGHT + CARD_GAP);
        pos.set(normalizarCodigo(mat.codigo_materia), { x, y, colIdx });
      });
    });

    const edges: {
      key: string;
      de: string;
      para: string;
      d: string;
      arrowPoints: string;
    }[] = [];

    if (modoLayout === 'fluxo') {
      for (const sem of semestres) {
        for (const mat of sem.materias) {
          const destinoCod = normalizarCodigo(mat.codigo_materia);
          const pDest = pos.get(destinoCod);
          if (!pDest) continue;

          for (const req of mat.pre_requisitos) {
            const origCod = normalizarCodigo(req.codigo);
            const pOrig = pos.get(origCod);
            if (!pOrig || origCod === destinoCod) continue;

            const startX = pOrig.x + COL_WIDTH;
            const startY = pOrig.y + CARD_HEIGHT / 2;
            const endX = pDest.x;
            const endY = pDest.y + CARD_HEIGHT / 2;

            let d = '';
            if (pOrig.colIdx < pDest.colIdx) {
              const dx = Math.max(30, (endX - startX) * 0.5);
              d = `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;
            } else {
              const offset = 26;
              d = `M ${pOrig.x + COL_WIDTH / 2} ${pOrig.y + CARD_HEIGHT} Q ${(pOrig.x + pDest.x + COL_WIDTH) / 2} ${Math.max(pOrig.y, pDest.y) + CARD_HEIGHT + offset}, ${pDest.x + COL_WIDTH / 2} ${pDest.y + CARD_HEIGHT}`;
            }

            const arrowPoints = `${endX},${endY} ${endX - 6},${endY - 4} ${endX - 6},${endY + 4}`;
            edges.push({
              key: `${origCod}->${destinoCod}`,
              de: origCod,
              para: destinoCod,
              d,
              arrowPoints,
            });
          }
        }
      }
    }

    const width =
      BOARD_PADDING * 2 +
      semestres.length * COL_WIDTH +
      Math.max(0, semestres.length - 1) * colGap;
    const height =
      BOARD_PADDING * 2 +
      HEADER_HEIGHT +
      maxLinhas * CARD_HEIGHT +
      Math.max(0, maxLinhas - 1) * CARD_GAP +
      96;

    return {
      posicoes: pos,
      boardWidth: Math.max(width, 640),
      boardHeight: Math.max(height, 420),
      arestas: edges,
    };
  }, [semestres, colGap, modoLayout]);

  const ajustarZoomTela = useCallback(() => {
    if (viewportSize.w <= 0) {
      zoomRef.current = 1;
      panRef.current = { x: 0, y: 0 };
      aplicarTransformDom(0, 0, 1);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const fitZoom = Number(
      Math.min(1, Math.max(MIN_ZOOM, (viewportSize.w - 32) / boardWidth)).toFixed(2),
    );
    const offsetX = Math.round(Math.max(0, (viewportSize.w - boardWidth * fitZoom) / 2));
    zoomRef.current = fitZoom;
    panRef.current = { x: offsetX, y: 0 };
    aplicarTransformDom(offsetX, 0, fitZoom);
    setZoom(fitZoom);
    setPan({ x: offsetX, y: 0 });
  }, [viewportSize.w, boardWidth, aplicarTransformDom]);

  const resetarZoom = useCallback(() => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    aplicarTransformDom(0, 0, 1);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [aplicarTransformDom]);

  const alterarZoom = useCallback(
    (delta: number) => {
      setZoom((prev) => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2))));
        zoomRef.current = next;
        aplicarTransformDom(panRef.current.x, panRef.current.y, next);
        return next;
      });
    },
    [aplicarTransformDom],
  );

  // Listeners globais de drag pan (rAF direto no DOM = 60/120fps) e Ctrl+Scroll zoom (apenas Web)
  useEffect(() => {
    if (!isWeb || typeof window === 'undefined') return;

    const handleMouseMove = (ev: MouseEvent) => {
      const st = dragStateRef.current;
      if (!st.ativo) return;
      const dx = ev.clientX - st.startX;
      const dy = ev.clientY - st.startY;
      if (!st.moveu && Math.hypot(dx, dy) > 5) {
        st.moveu = true;
        setIsDragging(true);
      }
      if (st.moveu) {
        const nx = st.origPanX + dx;
        const ny = st.origPanY + dy;
        panRef.current = { x: nx, y: ny };
        if (rafPanRef.current === null) {
          rafPanRef.current = window.requestAnimationFrame(() => {
            rafPanRef.current = null;
            aplicarTransformDom(panRef.current.x, panRef.current.y, zoomRef.current);
          });
        }
      }
    };

    const handleMouseUp = () => {
      const st = dragStateRef.current;
      if (!st.ativo) return;
      const moveu = st.moveu;
      st.ativo = false;
      st.moveu = false;
      if (rafPanRef.current !== null) {
        window.cancelAnimationFrame(rafPanRef.current);
        rafPanRef.current = null;
      }
      aplicarTransformDom(panRef.current.x, panRef.current.y, zoomRef.current);
      setIsDragging(false);
      if (moveu) {
        setPan({ x: panRef.current.x, y: panRef.current.y });
        arrastouRecentementeRef.current = true;
        if (resetDragFlagTimerRef.current) clearTimeout(resetDragFlagTimerRef.current);
        resetDragFlagTimerRef.current = setTimeout(() => {
          arrastouRecentementeRef.current = false;
        }, 80);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (rafPanRef.current !== null) {
        window.cancelAnimationFrame(rafPanRef.current);
        rafPanRef.current = null;
      }
      if (resetDragFlagTimerRef.current) clearTimeout(resetDragFlagTimerRef.current);
    };
  }, [isWeb, aplicarTransformDom]);

  const handleViewportMouseDown = useCallback(
    (ev: { button?: number; clientX?: number; clientY?: number; target?: unknown }) => {
      if (!isWeb) return;
      if (typeof ev.button === 'number' && ev.button !== 0) return;
      const targetEl = ev.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-zoom-control="true"]')) return;
      if (targetEl?.closest?.('[data-hud-panel="true"]')) return;

      dragStateRef.current = {
        ativo: true,
        moveu: false,
        startX: ev.clientX ?? 0,
        startY: ev.clientY ?? 0,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
    },
    [isWeb],
  );

  const handleViewportWheel = useCallback(
    (ev: { ctrlKey?: boolean; metaKey?: boolean; deltaY?: number; preventDefault?: () => void }) => {
      if (!isWeb) return;
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault?.();
        const delta = (ev.deltaY ?? 0) > 0 ? -0.1 : 0.1;
        alterarZoom(delta);
      }
    },
    [isWeb, alterarZoom],
  );

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setViewportSize({ w: width, h: height });
  }, []);

  const handleToggleFixarSeguro = useCallback(
    (cod: string) => {
      if (arrastouRecentementeRef.current) return;
      onToggleFixarMateria(cod);
    },
    [onToggleFixarMateria],
  );

  const handleAbrirSeguro = useCallback(
    (cod: string, nivelRaw?: string | null) => {
      if (arrastouRecentementeRef.current) return;
      onAbrirMateria(cod, nivelRaw);
    },
    [onAbrirMateria],
  );

  const classificarAresta = (de: string, para: string) => {
    if (!relacoesHover) {
      return { stroke: 'rgba(31,31,31,0.16)', width: 1.5, opacity: 1, z: 0 };
    }
    const { ativo, prerequisitosTransitivos, desbloqueiaTransitivos } = relacoesHover;
    const ehCaminhoPre =
      (para === ativo || prerequisitosTransitivos.has(para)) &&
      prerequisitosTransitivos.has(de);
    if (ehCaminhoPre) {
      return { stroke: '#D97706', width: 2.8, opacity: 1, z: 2 };
    }
    const ehCaminhoDesb =
      (de === ativo || desbloqueiaTransitivos.has(de)) &&
      desbloqueiaTransitivos.has(para);
    if (ehCaminhoDesb) {
      return { stroke: theme.colors.primary, width: 2.6, opacity: 1, z: 2 };
    }
    return { stroke: 'rgba(31,31,31,0.12)', width: 1.2, opacity: 0.08, z: 0 };
  };

  const arestasOrdenadas = useMemo(() => {
    return arestas
      .map((a) => ({ ...a, estilo: classificarAresta(a.de, a.para) }))
      .sort((a, b) => a.estilo.z - b.estilo.z);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arestas, relacoesHover]);

  const boardContent = useMemo(
    () => (
      <View style={[styles.board, { width: boardWidth, height: boardHeight }]}>
        {modoLayout === 'fluxo' ? (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width={boardWidth} height={boardHeight}>
              {arestasOrdenadas.map((edge) => (
                <React.Fragment key={edge.key}>
                  <Path
                    d={edge.d}
                    stroke={edge.estilo.stroke}
                    strokeWidth={edge.estilo.width}
                    strokeOpacity={edge.estilo.opacity}
                    fill="none"
                  />
                  {edge.estilo.opacity > 0.2 ? (
                    <Polygon
                      points={edge.arrowPoints}
                      fill={edge.estilo.stroke}
                      fillOpacity={edge.estilo.opacity}
                    />
                  ) : null}
                </React.Fragment>
              ))}
            </Svg>
          </View>
        ) : null}

        {semestres.map((sem, colIdx) => {
          const left = BOARD_PADDING + colIdx * (COL_WIDTH + colGap);
          const feitas = sem.materias.filter((m) =>
            dadosContexto.codigosConcluidos.has(normalizarCodigo(m.codigo_materia)),
          ).length;
          return (
            <View
              key={`hdr-${sem.semestre}`}
              style={[styles.colHeader, { left, top: BOARD_PADDING, width: COL_WIDTH }]}
            >
              <Text style={styles.colHeaderTitle}>{sem.semestre}º SEMESTRE</Text>
              <Text style={styles.colHeaderMeta}>
                {autenticado ? `${feitas}/${sem.materias.length}` : `${sem.total_creditos} cr.`}
              </Text>
            </View>
          );
        })}

        {semestres.map((sem) =>
          sem.materias.map((mat: FluxogramaMateria) => {
            const cod = normalizarCodigo(mat.codigo_materia);
            const p = posicoes.get(cod);
            if (!p) return null;
            const status = calcularStatusMateriaFluxo(mat, dadosContexto, autenticado);
            const destaque = obterEstadoDestaqueCard(cod, relacoesHover);

            return (
              <View
                key={mat.id}
                style={[styles.nodeWrap, { left: p.x, top: p.y, width: COL_WIDTH }]}
              >
                <CardMateriaFluxo
                  materia={mat}
                  status={status}
                  estadoDestaque={destaque}
                  autenticado={autenticado}
                  cursadaManual={dadosContexto.concluidasManualmente.has(cod)}
                  salvando={salvandoCodigo === cod}
                  alturaFixa={CARD_HEIGHT}
                  compacto
                  fixado={codigoFixado === cod}
                  onHoverIn={() => onHoverMateria(cod)}
                  onHoverOut={() => onHoverMateria(null)}
                  onPress={() => handleToggleFixarSeguro(cod)}
                  onAbrirMateria={() => handleAbrirSeguro(cod, mat.nivel_de_ensino)}
                  onAlternarConcluido={
                    onAlternarConcluido
                      ? (marcar) => {
                          if (!arrastouRecentementeRef.current) {
                            onAlternarConcluido(cod, marcar);
                          }
                        }
                      : undefined
                  }
                />
              </View>
            );
          }),
        )}
      </View>
    ),
    [
      boardWidth,
      boardHeight,
      modoLayout,
      arestasOrdenadas,
      semestres,
      colGap,
      dadosContexto,
      autenticado,
      posicoes,
      relacoesHover,
      salvandoCodigo,
      codigoFixado,
      onHoverMateria,
      handleToggleFixarSeguro,
      handleAbrirSeguro,
      onAlternarConcluido,
    ],
  );

  return (
    <View
      style={[
        styles.frame,
        fullBleed && styles.frameFullBleed,
        preencherAltura && styles.frameFillHeight,
      ]}
    >
      {!preencherAltura ? (
        <>
          <View style={styles.faixaTopo} />
          <View style={styles.cabecalho}>
            <View style={styles.cabecalhoEsq}>
              <Text style={styles.titulo}>{titulo.toUpperCase()}</Text>
              <Text style={styles.subtitulo}>
                {modoLayout === 'fluxo'
                  ? 'Passe o mouse para destacar pré-requisitos (âmbar) e desbloqueios (azul). Clique para fixar.'
                  : 'Colunas organizadas por semestre ideal. Clique em uma matéria para fixar os pré-requisitos.'}
              </Text>
            </View>
            <View style={styles.badgeConexoes}>
              <Text style={styles.badgeConexoesTxt}>
                {String(posicoes.size).padStart(2, '0')} MAT
                {modoLayout === 'fluxo' ? ` · ${arestas.length} CONEXÕES` : ''}
              </Text>
            </View>
          </View>
        </>
      ) : null}

      {isWeb ? (
        <View
          ref={viewportRef}
          onLayout={handleLayout}
          style={[
            styles.viewportWeb,
            preencherAltura
              ? styles.viewportFillHeight
              : fullBleed
                ? styles.viewportFullBleed
                : styles.viewportPadrao,
            isDragging ? styles.viewportGrabbing : styles.viewportGrab,
          ]}
          {...({
            onMouseDown: handleViewportMouseDown,
            onWheel: handleViewportWheel,
          } as object)}
        >
          {/* Canvas transformado por GPU (translate3d + scale direto via rAF no drag) */}
          <View
            ref={canvasLayerRef}
            pointerEvents={isDragging ? 'none' : 'auto'}
            style={[
              styles.canvasLayer,
              {
                width: boardWidth,
                height: boardHeight,
                transform: [
                  { translateX: pan.x },
                  { translateY: pan.y },
                  { scale: zoom },
                ],
              },
              isWeb ? ({ transformOrigin: '0 0' } as object) : null,
            ]}
          >
            {boardContent}
          </View>

          {/* Dica discreta no canto superior direito */}
          <View pointerEvents="none" style={styles.dragHintBadge}>
            <Move size={12} color={theme.colors.dark} strokeWidth={2.4} />
            <Text style={styles.dragHintTxt}>Arraste para navegar · Ctrl+Scroll zoom</Text>
          </View>

          {/* HUD flutuante de pré-requisitos (omitido quando o painel lateral está visível) */}
          {!ocultarHudFlutuante && materiaFocada ? (
            <View
              pointerEvents={codigoFixado ? 'auto' : 'none'}
              style={[
                styles.hudPrerequisitos,
                { maxWidth: Math.max(300, Math.min(680, viewportSize.w - 230 || 640)) },
              ]}
              {...({ 'data-hud-panel': 'true' } as object)}
            >
              <BarraPrerequisitosHover
                materia={materiaFocada}
                autenticado={autenticado}
                codigosConcluidos={dadosContexto.codigosConcluidos}
                fixada={codigoFixado === normalizarCodigo(materiaFocada.codigo_materia)}
                compacto
                onLimparFixacao={onLimparFixacao}
                onSelectMateria={(cod) => handleAbrirSeguro(cod, materiaFocada.nivel_de_ensino)}
              />
            </View>
          ) : null}

          {/* Controles de Zoom no canto inferior direito */}
          <View
            style={styles.zoomBar}
            {...({ 'data-zoom-control': 'true' } as object)}
          >
            <Pressable
              onPress={() => alterarZoom(-ZOOM_STEP)}
              accessibilityRole="button"
              accessibilityLabel="Reduzir zoom"
              style={({ pressed }) => [styles.zoomBtn, pressed && styles.zoomBtnPressed]}
            >
              <ZoomOut size={15} color={theme.colors.dark} strokeWidth={2.4} />
            </Pressable>

            <Pressable
              onPress={resetarZoom}
              accessibilityRole="button"
              accessibilityLabel="Resetar zoom para 100%"
              style={({ pressed }) => [styles.zoomPctBtn, pressed && styles.zoomBtnPressed]}
            >
              <Text style={styles.zoomPctTxt}>{Math.round(zoom * 100)}%</Text>
            </Pressable>

            <Pressable
              onPress={() => alterarZoom(ZOOM_STEP)}
              accessibilityRole="button"
              accessibilityLabel="Aumentar zoom"
              style={({ pressed }) => [styles.zoomBtn, pressed && styles.zoomBtnPressed]}
            >
              <ZoomIn size={15} color={theme.colors.dark} strokeWidth={2.4} />
            </Pressable>

            <View style={styles.zoomDivider} />

            <Pressable
              onPress={ajustarZoomTela}
              accessibilityRole="button"
              accessibilityLabel="Ajustar fluxograma à tela"
              style={({ pressed }) => [styles.zoomFitBtn, pressed && styles.zoomBtnPressed]}
            >
              <Maximize2 size={13} color={theme.colors.white} strokeWidth={2.5} />
              <Text style={styles.zoomFitTxt}>Ajustar</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          contentContainerStyle={styles.scrollContent}
        >
          {boardContent}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(4),
  },
  frameFullBleed: {
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: 'none' } as object) : {}),
  },
  frameFillHeight: {
    flex: 1,
    minHeight: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  faixaTopo: {
    height: 6,
    backgroundColor: theme.colors.secondary,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    backgroundColor: theme.colors.surface.cardWarm,
  },
  cabecalhoEsq: {
    gap: 2,
    flexShrink: 1,
  },
  titulo: {
    color: theme.colors.dark,
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  subtitulo: {
    color: '#4B5563',
    fontSize: 11.5,
    fontWeight: '600',
  },
  badgeConexoes: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeConexoesTxt: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  viewportWeb: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: theme.colors.surface.card,
  },
  viewportPadrao: {
    height: 580,
  },
  viewportFullBleed: {
    height: 680,
    ...(Platform.OS === 'web' ? ({ height: '74vh', minHeight: 560 } as object) : {}),
  },
  viewportFillHeight: {
    flex: 1,
    minHeight: 0,
  },
  viewportGrab: {
    ...(Platform.OS === 'web' ? ({ cursor: 'grab' } as object) : {}),
  },
  viewportGrabbing: {
    ...(Platform.OS === 'web' ? ({ cursor: 'grabbing', userSelect: 'none' } as object) : {}),
  },
  canvasLayer: {
    position: 'absolute',
    left: 0,
    top: 0,
    ...(Platform.OS === 'web'
      ? ({ willChange: 'transform', backfaceVisibility: 'hidden' } as object)
      : {}),
  },
  scrollContent: {
    flexGrow: 1,
  },
  board: {
    position: 'relative',
    backgroundColor: theme.colors.surface.card,
  },
  colHeader: {
    position: 'absolute',
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
  },
  colHeaderTitle: {
    color: theme.colors.white,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  colHeaderMeta: {
    color: theme.colors.warning,
    fontSize: 10.5,
    fontWeight: '900',
  },
  nodeWrap: {
    position: 'absolute',
  },
  dragHintBadge: {
    position: 'absolute',
    top: 12,
    right: 14,
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  dragHintTxt: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  hudPrerequisitos: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    zIndex: 45,
  },
  zoomBar: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    zIndex: 50,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(3),
  },
  zoomBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
  },
  zoomPctBtn: {
    minWidth: 52,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.surface.cardWarm,
    paddingHorizontal: 6,
  },
  zoomPctTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  zoomDivider: {
    width: 1.5,
    height: 34,
    backgroundColor: theme.colors.dark,
  },
  zoomFitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 10,
    backgroundColor: theme.colors.dark,
  },
  zoomFitTxt: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
  },
  zoomBtnPressed: {
    opacity: 0.78,
  },
});
