import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ArrowRight, ArrowUpRight, ChevronRight, GitBranch } from 'lucide-react-native';
import { curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { AutocompleteMateriaItem, CursoResumo } from '../../services/api';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { sombra } from '../materia/estilos';
import { temaLivroPorIndice, type TemaLivroBce } from './catalogoData';

const transitionWeb = (reduced: boolean) =>
  Platform.OS === 'web' && !reduced
    ? ({
        transitionProperty: 'transform, box-shadow, border-color',
        transitionDuration: '200ms',
        transitionTimingFunction: curvaCss.saida,
      } as object)
    : {};

export function CardLivroMateria({
  materia,
  tema,
  index,
  selecionado = false,
  emPrateleira = true,
  onPress,
  onAbrirDireto,
  onHoverPreview,
}: {
  materia: AutocompleteMateriaItem;
  tema: TemaLivroBce;
  index: number;
  selecionado?: boolean;
  emPrateleira?: boolean;
  onPress: () => void;
  onAbrirDireto?: () => void;
  onHoverPreview?: () => void;
}) {
  const [hover, setHover] = useState(false);
  const reduced = useReducedMotion();
  const depto = (
    materia.departamento?.codigo || materia.codigo_materia.replace(/[0-9]/g, '')
  ).toUpperCase();
  const turmas = materia.total_turmas ?? 0;

  return (
    <View
      style={[
        styles.cardEntradaWrap,
        hover && styles.cardEntradaWrapHover,
        Platform.OS === 'web' && !reduced
          ? ({
              animationName: 'cartoonFadeUp',
              animationDuration: '280ms',
              animationTimingFunction: curvaCss.saida,
              animationFillMode: 'backwards',
              animationDelay: `${Math.min(index * 40, 280)}ms`,
            } as object)
          : null,
      ]}
    >
      <Pressable
        onPress={onPress}
        onHoverIn={() => {
          setHover(true);
          onHoverPreview?.();
        }}
        onHoverOut={() => setHover(false)}
        {...(Platform.OS === 'web'
          ? ({
              onMouseEnter: () => {
                setHover(true);
                onHoverPreview?.();
              },
              onMouseLeave: () => setHover(false),
            } as object)
          : {})}
        accessibilityRole="button"
        accessibilityLabel={`Abrir matéria ${materia.codigo_materia}: ${materia.nome}`}
        style={({ pressed }) => [
          styles.livroCard,
          emPrateleira && styles.livroCardPrateleira,
          selecionado && styles.cardSelecionado,
          hover && !reduced && styles.livroHover,
          pressed && styles.livroPressed,
          transitionWeb(reduced),
        ]}
      >
        {/* Faixa colorida somente na borda de cima */}
        <View style={[styles.faixaTopoLivro, { backgroundColor: tema.bg }]} />

        <View style={[styles.livroCorpo, emPrateleira && styles.livroCorpoPrateleira]}>
          <View style={styles.livroTopoRow}>
            <View style={styles.etiquetaCodSimples}>
              <Text style={styles.etiquetaCodSimplesTxt}>
                {depto || materia.codigo_materia.slice(0, 3)}
              </Text>
            </View>
            <View style={styles.topoDirRow}>
              <View style={styles.codPillSimples}>
                <Text style={styles.codPillSimplesTxt}>
                  {materia.codigo_materia}
                </Text>
              </View>
              {onAbrirDireto ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation?.();
                    onAbrirDireto();
                  }}
                  accessibilityRole="link"
                  accessibilityLabel={`Abrir matéria ${materia.codigo_materia}`}
                  style={({ pressed }) => [styles.miniAbrirBtn, pressed && styles.pressMini]}
                >
                  <ArrowUpRight size={11} color={theme.colors.dark} strokeWidth={2.7} />
                </Pressable>
              ) : null}
            </View>
          </View>

          <Text style={styles.livroTituloSimples} numberOfLines={2}>
            {formatarNomeProfessor(materia.nome)}
          </Text>

          <View style={styles.livroRodapeSimples}>
            <Text style={styles.livroMetaSimples}>
              {materia.creditos} créd. · {materia.carga_horaria}h
            </Text>
            <Text style={styles.livroTurmasSimples}>
              {turmas > 0 ? `${turmas} ${turmas === 1 ? 'turma' : 'turmas'}` : 'Acervo'}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

/**
 * Card de Curso em formato volume quadrado/alto preenchido com fita marcadora.
 */
export function CaixaCursoBce({
  curso,
  tema,
  index,
  selecionado = false,
  emPrateleira = true,
  onPress,
  onAbrirDireto,
  onHoverPreview,
}: {
  curso: CursoResumo;
  tema: TemaLivroBce;
  index: number;
  selecionado?: boolean;
  emPrateleira?: boolean;
  onPress: () => void;
  onAbrirDireto?: () => void;
  onHoverPreview?: () => void;
}) {
  const [hover, setHover] = useState(false);
  const reduced = useReducedMotion();

  const tituloCurto = curso.nome
    .replace(
      /\s*-\s*(Bacharelado|Licenciatura|Enfermeiro|Engenheiro.*|Arquiteto.*|Nutricionista|Cirurgião.*|Médico.*)\s*/gi,
      ' ',
    )
    .replace(/\((Diurno|Noturno)\)/gi, '')
    .trim();

  return (
    <View
      style={[
        styles.cardEntradaWrap,
        hover && styles.cardEntradaWrapHover,
        Platform.OS === 'web' && !reduced
          ? ({
              animationName: 'cartoonFadeUp',
              animationDuration: '320ms',
              animationTimingFunction: curvaCss.saida,
              animationFillMode: 'backwards',
              animationDelay: `${Math.min(index * 45, 320)}ms`,
            } as object)
          : null,
      ]}
    >
      <Pressable
        onPress={onPress}
        onHoverIn={() => {
          setHover(true);
          onHoverPreview?.();
        }}
        onHoverOut={() => setHover(false)}
        {...(Platform.OS === 'web'
          ? ({
              onMouseEnter: () => {
                setHover(true);
                onHoverPreview?.();
              },
              onMouseLeave: () => setHover(false),
            } as object)
          : {})}
        accessibilityRole="button"
        accessibilityLabel={`Ver curso ${curso.nome}`}
        style={({ pressed }) => [
          styles.volumeCursoCard,
          emPrateleira && styles.volumeCursoCardPrateleira,
          { backgroundColor: tema.bg },
          selecionado && styles.cardSelecionado,
          hover && !reduced && styles.volumeHover,
          pressed && styles.livroPressed,
          transitionWeb(reduced),
        ]}
      >
        {/* Lombada esquerda */}
        <View style={[styles.lombadaGrossa, { backgroundColor: tema.lombada }]}>
          <View style={styles.lombadaFilete} />
          <View style={styles.lombadaFilete} />
          <View style={styles.lombadaFilete} />
        </View>

        <View style={[styles.volumeCorpo, emPrateleira && styles.volumeCorpoPrateleira]}>
          <View style={styles.volumeTopBlock}>
            <View style={styles.livroTopoRow}>
              <View
                style={[
                  styles.etiquetaCod,
                  { backgroundColor: tema.badgeBg, borderColor: tema.bordaBadge },
                ]}
              >
                <Text style={[styles.etiquetaCodTxt, { color: tema.badgeTexto }]}>
                  {curso.departamento?.codigo || 'UnB'}
                </Text>
              </View>
              <View style={styles.topoDirRow}>
                <View style={[styles.turmasPill, { backgroundColor: tema.pillBg }]}>
                  <Text style={[styles.turmasPillTxt, { color: tema.pillTexto }]}>
                    {curso.codigo}
                  </Text>
                </View>
                {onAbrirDireto ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      onAbrirDireto();
                    }}
                    accessibilityRole="link"
                    accessibilityLabel={`Abrir fluxograma de ${curso.nome}`}
                    style={({ pressed }) => [styles.miniAbrirBtn, pressed && styles.pressMini]}
                  >
                    <ArrowUpRight size={11} color={theme.colors.dark} strokeWidth={2.7} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            <Text style={[styles.volumeTitulo, { color: tema.texto }]} numberOfLines={3}>
              {tituloCurto.toUpperCase()}
            </Text>

            <Text style={[styles.volumeGrau, { color: tema.metaTexto }]} numberOfLines={1}>
              {[curso.grau, curso.turno].filter(Boolean).join(' · ')}
            </Text>
          </View>

          <View style={styles.volumeRodapeWrap}>
            <View style={styles.volumeDivider} />
            <Text style={[styles.livroMeta, { color: tema.metaTexto }]}>
              {curso.total_obrigatorias} OBRIG. · {curso.total_optativas} OPT.
            </Text>
            <View style={styles.volumeCtaRow}>
              <GitBranch size={12} color={tema.texto} strokeWidth={2.6} />
              <Text style={[styles.volumeCtaTxt, { color: tema.texto }]}>
                ABRIR FLUXOGRAMA
              </Text>
              <ArrowRight size={12} color={tema.texto} strokeWidth={2.6} />
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

/**
 * Moldura de Estante Metálica da BCE (inspirada na foto 3):
 * Montantes verticais cinza-aço, placa suspensa numerada de corredor e bandeja dobrada.
 */
function MolduraEstanteMetalBce({
  nativeId,
  numero,
  siglaPlaca,
  titulo,
  subtitulo,
  corPlaca,
  quantidadeLabel,
  onVerTodas,
  children,
}: {
  nativeId?: string;
  numero: string;
  siglaPlaca: string;
  titulo: string;
  subtitulo: string;
  corPlaca: string;
  quantidadeLabel: string;
  onVerTodas?: () => void;
  children: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const isMobile = width < 640;

  return (
    <View nativeID={nativeId} style={styles.estanteMetalWrap}>
      {/* Cabeçalho limpo no estilo anterior (faixa lateral + título forte) */}
      <View style={styles.estanteHeader}>
        <View style={styles.headerEsq}>
          <View style={[styles.placaLateral, { backgroundColor: corPlaca }]} />
          <View style={styles.headerTextos}>
            <Text style={styles.estanteTitulo}>{titulo}</Text>
            <Text style={styles.estanteSub}>{subtitulo}</Text>
          </View>
        </View>

        <View style={styles.headerDir}>
          {!isMobile ? <Text style={styles.qtdLabel}>{quantidadeLabel}</Text> : null}
          {onVerTodas ? (
            <Pressable
              onPress={onVerTodas}
              accessibilityRole="button"
              style={({ pressed }) => [styles.verTodasBtn, pressed && styles.pressMini]}
            >
              <Text style={styles.verTodasTxt}>VER TODAS</Text>
              <ChevronRight size={13} color={theme.colors.dark} strokeWidth={2.7} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Estrutura física da estante metálica BCE */}
      <View style={styles.metalFrame}>
        {/* Montante esquerdo */}
        <View style={styles.montanteVertical} accessible={false}>
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
          <View style={styles.ranhura} />
        </View>

        {/* Área interna da prateleira */}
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

          {/* Bandeja metálica dobrada (base da estante) */}
          <View style={styles.bandejaMetal}>
            <View style={styles.bandejaMetalAba} />
          </View>
        </View>

        {/* Montante direito */}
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

function BookendVerMais({
  alto,
  label = 'VER MAIS',
  onPress,
}: {
  alto: boolean;
  label?: string;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);
  const reduced = useReducedMotion();

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.bookend,
        alto ? styles.bookendAlto : styles.bookendBaixo,
        hover && !reduced && styles.livroHover,
        pressed && styles.livroPressed,
        transitionWeb(reduced),
      ]}
    >
      <ArrowRight size={20} color={theme.colors.white} strokeWidth={2.5} />
      <Text style={styles.bookendTxt}>{label}</Text>
    </Pressable>
  );
}

export function EstanteMateriasBce({
  nativeId,
  numero,
  siglaPlaca,
  titulo,
  subtitulo,
  corPlaca,
  materias,
  colorOffset = 0,
  selecionadoCodigo,
  onSelectMateria,
  onAbrirMateriaDireto,
  onHoverMateria,
  onVerTodas,
}: {
  nativeId?: string;
  numero: string;
  siglaPlaca: string;
  titulo: string;
  subtitulo: string;
  corPlaca: string;
  materias: AutocompleteMateriaItem[];
  colorOffset?: number;
  selecionadoCodigo?: string | null;
  onSelectMateria: (materia: AutocompleteMateriaItem) => void;
  onAbrirMateriaDireto?: (materia: AutocompleteMateriaItem) => void;
  onHoverMateria?: (materia: AutocompleteMateriaItem) => void;
  onVerTodas: () => void;
}) {
  if (materias.length === 0) return null;

  return (
    <MolduraEstanteMetalBce
      nativeId={nativeId}
      numero={numero}
      siglaPlaca={siglaPlaca}
      titulo={titulo}
      subtitulo={subtitulo}
      corPlaca={corPlaca}
      quantidadeLabel={`${materias.length} ${materias.length === 1 ? 'LIVRO' : 'LIVROS'}`}
      onVerTodas={onVerTodas}
    >
      {materias.map((mat, idx) => (
        <CardLivroMateria
          key={mat.id}
          materia={mat}
          tema={temaLivroPorIndice(idx, colorOffset)}
          index={idx}
          selecionado={selecionadoCodigo === mat.codigo_materia}
          onPress={() => onSelectMateria(mat)}
          onAbrirDireto={onAbrirMateriaDireto ? () => onAbrirMateriaDireto(mat) : undefined}
          onHoverPreview={onHoverMateria ? () => onHoverMateria(mat) : undefined}
        />
      ))}
      <BookendVerMais alto={false} label="VER MAIS" onPress={onVerTodas} />
    </MolduraEstanteMetalBce>
  );
}

export function EstanteCursosBce({
  nativeId,
  numero,
  siglaPlaca,
  titulo,
  subtitulo,
  corPlaca,
  cursos,
  colorOffset = 0,
  selecionadoCodigo,
  onSelectCurso,
  onAbrirCursoDireto,
  onHoverCurso,
  onVerTodos,
}: {
  nativeId?: string;
  numero: string;
  siglaPlaca: string;
  titulo: string;
  subtitulo: string;
  corPlaca: string;
  cursos: CursoResumo[];
  colorOffset?: number;
  selecionadoCodigo?: string | null;
  onSelectCurso: (curso: CursoResumo) => void;
  onAbrirCursoDireto?: (curso: CursoResumo) => void;
  onHoverCurso?: (curso: CursoResumo) => void;
  onVerTodos: () => void;
}) {
  if (cursos.length === 0) return null;

  return (
    <MolduraEstanteMetalBce
      nativeId={nativeId}
      numero={numero}
      siglaPlaca={siglaPlaca}
      titulo={titulo}
      subtitulo={subtitulo}
      corPlaca={corPlaca}
      quantidadeLabel={`${cursos.length} ${cursos.length === 1 ? 'CURSO' : 'CURSOS'}`}
      onVerTodas={onVerTodos}
    >
      {cursos.slice(0, 8).map((curso, idx) => (
        <CaixaCursoBce
          key={curso.id}
          curso={curso}
          tema={temaLivroPorIndice(idx, colorOffset)}
          index={idx}
          selecionado={selecionadoCodigo === curso.codigo}
          onPress={() => onSelectCurso(curso)}
          onAbrirDireto={onAbrirCursoDireto ? () => onAbrirCursoDireto(curso) : undefined}
          onHoverPreview={onHoverCurso ? () => onHoverCurso(curso) : undefined}
        />
      ))}
      <BookendVerMais alto label="VER TODOS" onPress={onVerTodos} />
    </MolduraEstanteMetalBce>
  );
}

const styles = StyleSheet.create({
  estanteMetalWrap: {
    width: '100%',
    gap: 10,
  },
  estanteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  headerEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  placaLateral: {
    width: 7,
    height: 36,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 1,
  },
  headerTextos: {
    gap: 1,
    flexShrink: 1,
  },
  estanteTitulo: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  estanteSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  headerDir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtdLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  verTodasBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    ...sombra(2),
  },
  verTodasTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  pressMini: {
    transform: [{ scale: 0.94 }],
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
  cardEntradaWrap: {
    position: 'relative',
    zIndex: 1,
  },
  cardEntradaWrapHover: {
    zIndex: 20,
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
  livroCard: {
    width: 238,
    height: 144,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    flexDirection: 'column',
    overflow: 'hidden',
    position: 'relative',
  },
  livroCardPrateleira: {
    height: 162,
    marginBottom: -18,
    borderBottomWidth: 0,
  },
  faixaTopoLivro: {
    width: '100%',
    height: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
  },
  cardSelecionado: {
    borderColor: theme.colors.primary,
    borderWidth: 3,
  },
  livroHover: {
    transform: [{ translateY: -14 }],
  },
  livroPressed: {
    transform: [{ translateY: 1 }, { scale: 0.97 }],
  },
  etiquetaCodSimples: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  etiquetaCodSimplesTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  codPillSimples: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  codPillSimplesTxt: {
    fontSize: 9,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.3,
  },
  livroTituloSimples: {
    fontSize: 14.5,
    fontWeight: '900',
    lineHeight: 18.5,
    color: theme.colors.dark,
  },
  livroRodapeSimples: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(31,31,31,0.12)',
  },
  livroMetaSimples: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4B5563',
  },
  livroTurmasSimples: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  lombada: {
    width: 14,
    height: '100%',
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.dark,
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 14,
  },
  lombadaFilete: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  cortePaginasTopo: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 0,
    height: 5,
    backgroundColor: '#FAF7EE',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(31,31,31,0.32)',
  },
  livroCorpo: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 11,
    paddingBottom: 10,
    justifyContent: 'space-between',
  },
  livroCorpoPrateleira: {
    paddingBottom: 28,
  },
  livroTopoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  topoDirRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  etiquetaCod: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  etiquetaCodTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  turmasPill: {
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  turmasPillTxt: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  miniAbrirBtn: {
    width: 20,
    height: 20,
    borderRadius: 2,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livroTitulo: {
    fontSize: 14.5,
    fontWeight: '900',
    lineHeight: 18,
  },
  livroRodape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  livroMeta: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  livroTurmas: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  // CARD DE CURSO (quadrado/retrato preenchido)
  volumeCursoCard: {
    width: 222,
    height: 236,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    position: 'relative',
  },
  volumeCursoCardPrateleira: {
    height: 254,
    marginBottom: -18,
    borderBottomWidth: 0,
  },
  volumeHover: {
    transform: [{ translateY: -14 }],
  },
  lombadaGrossa: {
    width: 16,
    height: '100%',
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.dark,
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 20,
  },
  volumeCorpo: {
    flex: 1,
    paddingHorizontal: 13,
    paddingTop: 28,
    paddingBottom: 12,
    justifyContent: 'space-between',
  },
  volumeCorpoPrateleira: {
    paddingBottom: 30,
  },
  volumeTopBlock: {
    gap: 8,
  },
  volumeTitulo: {
    fontSize: 17.5,
    fontWeight: '900',
    lineHeight: 21,
    letterSpacing: 0.2,
  },
  volumeGrau: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  volumeRodapeWrap: {
    gap: 5,
  },
  volumeDivider: {
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  volumeCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  volumeCtaTxt: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  bookend: {
    width: 136,
    backgroundColor: theme.colors.dark,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bookendBaixo: {
    height: 162,
    marginBottom: -18,
    paddingBottom: 18,
  },
  bookendAlto: {
    height: 254,
    marginBottom: -18,
    paddingBottom: 18,
  },
  bookendTxt: {
    color: theme.colors.white,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
});
