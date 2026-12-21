import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  BookOpenCheck,
  CalendarCheck2,
  ClipboardCheck,
  Minus,
  Plus,
  Users,
} from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { AnimatedEmoji } from '../../../components/AnimatedEmoji';
import { CartoonButton } from '../../../components/CartoonButton';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import { VIBES_TURMA } from '../../../components/VibeIcon';
import { curva, curvaCss } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { sombra } from '../../materia/estilos';
import { TituloSecao } from '../../materia/sections/TituloSecao';
import type {
  DesfechoSemestreItem,
  EstatisticasResultado,
  IndicadorMetodologia,
} from '../types';

const SENHOR_INCRIVEL_TRANQUILO = require('../../../../assets/senhor-incrivel-1.jpeg');
const SENHOR_INCRIVEL_RUIM = require('../../../../assets/senhor-incrivel-2.png');

const TABELA_FALTAS_UNB = [
  { horas: 30, faltas: 7 },
  { horas: 45, faltas: 11 },
  { horas: 60, faltas: 15 },
  { horas: 75, faltas: 18 },
  { horas: 90, faltas: 22 },
  { horas: 120, faltas: 30 },
];

export const OPCOES_EMOJI_TURMA = VIBES_TURMA;

export function obterCorEmoji(emoji: string): string {
  return VIBES_TURMA.find((item) => item.emoji === emoji)?.bg ?? '#93C5FD';
}

const CORES_BLOCOS_VIBE: Record<string, string> = {
  '😎': '#2563EB',
  '🙂': '#10B981',
  '🤔': '#8B5CF6',
  '🫠': '#F97316',
  '🥱': '#EAB308',
  '😠': '#EF4444',
};

function obterVereditoPorcentagem(
  id: IndicadorMetodologia['id'],
  pctSim: number,
): { texto: string; cor: string; corBarra: string; tag: string; bgCard: string } {
  if (id === 'provasCondizentes') {
    if (pctSim >= 75) return { texto: 'Sim, bem condizentes', cor: '#065F46', corBarra: '#009A5E', tag: 'ÓTIMO', bgCard: '#FEF9C3' };
    if (pctSim >= 45) return { texto: 'Parcialmente condizentes', cor: '#92400E', corBarra: '#D97706', tag: 'MÉDIO', bgCard: '#FEF9C3' };
    return { texto: 'Cobrança acima da aula', cor: '#991B1B', corBarra: '#DC2626', tag: 'ATENÇÃO', bgCard: '#FEF9C3' };
  }
  if (id === 'materialOnline') {
    if (pctSim >= 75) return { texto: 'Disponibiliza sempre', cor: '#065F46', corBarra: '#009A5E', tag: 'COMPLETO', bgCard: '#D1FAE5' };
    if (pctSim >= 45) return { texto: 'Disponibiliza às vezes', cor: '#92400E', corBarra: '#D97706', tag: 'PARCIAL', bgCard: '#D1FAE5' };
    return { texto: 'Quase não posta material', cor: '#991B1B', corBarra: '#DC2626', tag: 'POUCO', bgCard: '#D1FAE5' };
  }
  if (id === 'chamada') {
    if (pctSim >= 65) return { texto: 'Sim, cobra presença', cor: '#991B1B', corBarra: '#DC2626', tag: 'RIGOROSO', bgCard: '#FFE4E6' };
    if (pctSim >= 35) return { texto: 'Alterna / Flexível', cor: '#92400E', corBarra: '#D97706', tag: 'FLEXÍVEL', bgCard: '#FFE4E6' };
    return { texto: 'Não costuma cobrar', cor: '#065F46', corBarra: '#009A5E', tag: 'LIVRE', bgCard: '#FFE4E6' };
  }
  if (pctSim >= 65) return { texto: 'Sim, monitoria ativa', cor: '#1E40AF', corBarra: '#1349EB', tag: 'ATIVO', bgCard: '#DBEAFE' };
  if (pctSim >= 35) return { texto: 'Monitoria eventual', cor: '#92400E', corBarra: '#D97706', tag: 'EVENTUAL', bgCard: '#DBEAFE' };
  return { texto: 'Sem monitoria ativa', cor: '#991B1B', corBarra: '#DC2626', tag: 'AUSENTE', bgCard: '#DBEAFE' };
}

function obterIconeIndicador(id: IndicadorMetodologia['id']) {
  switch (id) {
    case 'provasCondizentes':
      return <ClipboardCheck size={20} color={theme.colors.dark} strokeWidth={2.3} />;
    case 'materialOnline':
      return <BookOpenCheck size={20} color={theme.colors.dark} strokeWidth={2.3} />;
    case 'chamada':
      return <CalendarCheck2 size={20} color={theme.colors.dark} strokeWidth={2.3} />;
    case 'monitoria':
      return <Users size={20} color={theme.colors.dark} strokeWidth={2.3} />;
  }
}

function obterInsightDesfecho(
  pctPassei: number,
  pctTranquei: number,
  pctReprovei: number,
): { titulo: string; descricao: string; dica: string } {
  if (pctPassei >= 70) {
    return {
      titulo: 'Maior taxa de aprovações',
      descricao: `Muitas pessoas passam nessa matéria (${pctPassei}% de aprovação relatada).`,
      dica: 'Mantendo a frequência nas listas e revisando provas anteriores, a aprovação costuma ser tranquila.',
    };
  }
  if (pctTranquei >= 30) {
    return {
      titulo: 'Índice relevante de trancamento',
      descricao: `${pctTranquei}% dos estudantes optaram por trancar antes do fim do semestre.`,
      dica: 'Acompanhe o ritmo das primeiras semanas para decidir com antecedência se a carga cabe na sua grade.',
    };
  }
  if (pctReprovei >= 35) {
    return {
      titulo: 'Disciplina de cobrança rigorosa',
      descricao: `${pctReprovei}% relataram reprovação nesta oferta docente.`,
      dica: 'Priorize horários de monitoria e resolva as listas antes de cada avaliação.',
    };
  }
  return {
    titulo: 'Desfecho equilibrado na turma',
    descricao: `${pctPassei}% passaram, ${pctTranquei}% trancaram e ${pctReprovei}% reprovaram.`,
    dica: 'Compare os critérios de avaliação logo no plano de ensino da primeira semana.',
  };
}

const DURACAO_BARRA_MS = 700;
const DURACAO_SVG_MS = 750;
const STAGGER_GRAFICO_MS = 80;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function useViewportOnce(
  ref: React.RefObject<unknown>,
  reducedMotion: boolean,
): boolean {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;

    let raf1: number | null = null;
    let raf2: number | null = null;
    const ativar = () => {
      if (typeof requestAnimationFrame !== 'function') {
        raf1 = setTimeout(() => setVisivel(true), 16) as unknown as number;
        return;
      }
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisivel(true));
      });
    };
    const limparRaf = () => {
      if (raf1 !== null) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf1);
        else clearTimeout(raf1);
      }
      if (raf2 !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(raf2);
      }
    };

    if (Platform.OS !== 'web' || typeof IntersectionObserver === 'undefined') {
      ativar();
      return limparRaf;
    }

    const node = ref.current as Element | null;
    if (!node) {
      ativar();
      return limparRaf;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          ativar();
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      limparRaf();
    };
  }, [ref, reducedMotion]);

  return reducedMotion || visivel;
}

function BarraRaioXAnimada({
  pctSim,
  corPositiva,
  staggerIndex = 0,
}: {
  pctSim: number;
  corPositiva: string;
  staggerIndex?: number;
}) {
  const reducedMotion = useReducedMotion();
  const barraRef = useRef<unknown>(null);
  const visivel = useViewportOnce(barraRef, reducedMotion);
  const [progresso] = useState(() => new Animated.Value(0));

  const pctClamped = Math.max(0, Math.min(100, pctSim));
  const atrasoMs = staggerIndex * STAGGER_GRAFICO_MS;

  useEffect(() => {
    if (Platform.OS === 'web' || !visivel || reducedMotion) return;
    Animated.timing(progresso, {
      toValue: 1,
      duration: DURACAO_BARRA_MS,
      delay: atrasoMs,
      easing: curva.saida,
      useNativeDriver: true,
    }).start();
  }, [atrasoMs, progresso, reducedMotion, visivel]);

  return (
    <View
      // @ts-expect-error - ref aceita HTMLElement no react-native-web
      ref={barraRef}
      style={styles.linhaMetricaBarra}
    >
      <View style={styles.linhaMetricaNegativaBg} />
      {Platform.OS === 'web' ? (
        <View
          style={[
            styles.linhaMetricaFill,
            {
              width: `${pctClamped}%`,
              backgroundColor: corPositiva,
              transform: [{ scaleX: visivel ? 1 : 0 }],
            },
            {
              transformOrigin: 'left center',
              ...(reducedMotion
                ? null
                : {
                    transitionProperty: 'transform',
                    transitionDuration: `${DURACAO_BARRA_MS}ms`,
                    transitionTimingFunction: curvaCss.saida,
                    transitionDelay: `${atrasoMs}ms`,
                    willChange: 'transform',
                  }),
            } as object,
          ]}
        />
      ) : (
        <Animated.View
          style={[
            styles.linhaMetricaFill,
            {
              width: `${pctClamped}%`,
              backgroundColor: corPositiva,
              transform: [{ scaleX: reducedMotion ? 1 : progresso }],
              transformOrigin: 'left center',
            },
          ]}
        />
      )}
    </View>
  );
}

function BarraSegmentoVibeFill({
  visivel,
  cor,
  staggerIndex,
  reducedMotion,
}: {
  visivel: boolean;
  cor: string;
  staggerIndex: number;
  reducedMotion: boolean;
}) {
  const [progresso] = useState(() => new Animated.Value(0));
  const atrasoMs = staggerIndex * STAGGER_GRAFICO_MS;

  useEffect(() => {
    if (Platform.OS === 'web' || !visivel || reducedMotion) return;
    Animated.timing(progresso, {
      toValue: 1,
      duration: DURACAO_BARRA_MS,
      delay: atrasoMs,
      easing: curva.saida,
      useNativeDriver: true,
    }).start();
  }, [atrasoMs, progresso, reducedMotion, visivel]);

  const fillBase = {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: cor,
  };

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          fillBase,
          { transform: [{ scaleX: visivel ? 1 : 0 }] },
          {
            transformOrigin: 'left center',
            ...(reducedMotion
              ? null
              : {
                  transitionProperty: 'transform',
                  transitionDuration: `${DURACAO_BARRA_MS}ms`,
                  transitionTimingFunction: curvaCss.saida,
                  transitionDelay: `${atrasoMs}ms`,
                  willChange: 'transform',
                }),
          } as object,
        ]}
      />
    );
  }

  return (
    <Animated.View
      style={[
        fillBase,
        {
          transform: [{ scaleX: reducedMotion ? 1 : progresso }],
          transformOrigin: 'left center',
        },
      ]}
    />
  );
}

function EscudoInsigniaSvg({
  corExterna,
  corInterna,
  width,
  height,
}: {
  corExterna: string;
  corInterna: string;
  width: number;
  height: number;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 100 112" fill="none">
      <Path
        d="M14 8 H86 C92 8 96 12 96 18 V56 C96 84 68 102 50 108 C32 102 4 84 4 56 V18 C4 12 8 8 14 8 Z"
        fill={corExterna}
        stroke="#1F1F1F"
        strokeWidth="3.5"
      />
      <Path
        d="M20 16 H80 C84 16 88 19 88 24 V55 C88 78 65 93 50 98 C35 93 12 78 12 55 V24 C12 19 16 16 20 16 Z"
        fill={corInterna}
      />
      <Path
        d="M16 56 L66 16 H82 L22 76 C18 70 16 63 16 56 Z"
        fill="rgba(255, 255, 255, 0.24)"
      />
    </Svg>
  );
}

function InsigniasVibePodio({
  topVibes,
  isMobile,
}: {
  topVibes: { emoji: string; badge: string }[];
  isMobile: boolean;
}) {
  const [flutuar] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(flutuar, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(flutuar, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [flutuar]);

  const translateCentro = flutuar.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -5],
  });
  const translateLados = flutuar.interpolate({
    inputRange: [0, 1],
    outputRange: [-2, 3],
  });

  const primeiro = topVibes[0] ?? VIBES_TURMA[5];
  const segundo = topVibes[1] ?? VIBES_TURMA[4];
  const terceiro = topVibes[2] ?? VIBES_TURMA[3];

  const mainW = isMobile ? 96 : 112;
  const mainH = isMobile ? 108 : 124;
  const sideW = isMobile ? 72 : 84;
  const sideH = isMobile ? 82 : 94;

  return (
    <View style={styles.insigniasPodioWrap}>
      {/* Brilhos decorativos */}
      <View style={[styles.insigniaSparkle, styles.insigniaSparkleTop]} />
      <View style={[styles.insigniaSparklePeq, styles.insigniaSparkleMid]} />
      <View style={[styles.insigniaSparkle, styles.insigniaSparkleBot]} />

      {/* Insígnia esquerda (2º mais votado) */}
      <Animated.View
        style={[
          styles.insigniaSideLeft,
          {
            width: sideW,
            height: sideH,
            transform: [{ rotate: '-14deg' }, { translateY: translateLados }],
          },
        ]}
      >
        <EscudoInsigniaSvg
          corExterna="#D99B66"
          corInterna="#C47F47"
          width={sideW}
          height={sideH}
        />
        <View style={styles.insigniaEmojiOverlay}>
          <AnimatedEmoji emoji={segundo.emoji} size={isMobile ? 34 : 40} />
        </View>
      </Animated.View>

      {/* Insígnia direita (3º mais votado) */}
      <Animated.View
        style={[
          styles.insigniaSideRight,
          {
            width: sideW,
            height: sideH,
            transform: [{ rotate: '14deg' }, { translateY: translateLados }],
          },
        ]}
      >
        <EscudoInsigniaSvg
          corExterna="#CBD5E1"
          corInterna="#94A3B8"
          width={sideW}
          height={sideH}
        />
        <View style={styles.insigniaEmojiOverlay}>
          <AnimatedEmoji emoji={terceiro.emoji} size={isMobile ? 34 : 40} />
        </View>
      </Animated.View>

      {/* Insígnia central dourada (1º lugar) */}
      <Animated.View
        style={[
          styles.insigniaCenter,
          {
            width: mainW,
            height: mainH,
            transform: [{ translateY: translateCentro }],
          },
        ]}
      >
        <EscudoInsigniaSvg
          corExterna="#FDE047"
          corInterna="#FACC15"
          width={mainW}
          height={mainH}
        />
        <View style={styles.insigniaEmojiOverlay}>
          <AnimatedEmoji emoji={primeiro.emoji} size={isMobile ? 54 : 64} />
        </View>
      </Animated.View>
    </View>
  );
}

function ArcoDesfechoAnimado({
  cx,
  cy,
  r,
  cor,
  strokeWidth,
  circunferencia,
  fatia,
  anguloInicial,
  visivel,
  staggerIndex,
  reducedMotion,
}: {
  cx: number;
  cy: number;
  r: number;
  cor: string;
  strokeWidth: number;
  circunferencia: number;
  fatia: number;
  anguloInicial: number;
  visivel: boolean;
  staggerIndex: number;
  reducedMotion: boolean;
}) {
  const [progresso] = useState(() => new Animated.Value(0));
  const atrasoMs = staggerIndex * STAGGER_GRAFICO_MS;
  const offsetFinal = circunferencia - fatia;
  const offsetAtual = visivel ? offsetFinal : circunferencia;

  useEffect(() => {
    if (Platform.OS === 'web' || !visivel || reducedMotion) return;
    Animated.timing(progresso, {
      toValue: 1,
      duration: DURACAO_SVG_MS,
      delay: atrasoMs,
      easing: curva.saida,
      useNativeDriver: false,
    }).start();
  }, [atrasoMs, progresso, reducedMotion, visivel]);

  if (Platform.OS === 'web') {
    return (
      <Circle
        cx={cx}
        cy={cy}
        r={r}
        stroke={cor}
        strokeWidth={strokeWidth}
        strokeDasharray={`${circunferencia} ${circunferencia}`}
        strokeDashoffset={offsetAtual}
        strokeLinecap="butt"
        fill="none"
        transform={`rotate(${anguloInicial} ${cx} ${cy})`}
        // @ts-expect-error - react-native-svg web encaminha style para o elemento SVG
        style={
          {
            strokeDashoffset: String(offsetAtual),
            ...(reducedMotion
              ? {}
              : {
                  transitionProperty: 'stroke-dashoffset',
                  transitionDuration: `${DURACAO_SVG_MS}ms`,
                  transitionTimingFunction: curvaCss.saida,
                  transitionDelay: `${atrasoMs}ms`,
                }),
          } as object
        }
      />
    );
  }

  const offsetAnim = progresso.interpolate({
    inputRange: [0, 1],
    outputRange: [circunferencia, offsetFinal],
  });

  return (
    <AnimatedCircle
      cx={cx}
      cy={cy}
      r={r}
      stroke={cor}
      strokeWidth={strokeWidth}
      strokeDasharray={`${circunferencia} ${circunferencia}`}
      strokeDashoffset={reducedMotion ? offsetFinal : offsetAnim}
      strokeLinecap="butt"
      fill="none"
      transform={`rotate(${anguloInicial} ${cx} ${cy})`}
    />
  );
}

function GraficoPizzaDesfecho({
  pctPassei,
  pctTranquei,
  pctReprovei,
  totalRelatos,
  desfechosPorSemestre,
}: {
  pctPassei: number;
  pctTranquei: number;
  pctReprovei: number;
  totalRelatos: number;
  desfechosPorSemestre: DesfechoSemestreItem[];
}) {
  const reducedMotion = useReducedMotion();
  const pizzaRef = useRef<unknown>(null);
  const visivel = useViewportOnce(pizzaRef, reducedMotion);

  const size = 152;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circunferencia = 2 * Math.PI * radius;

  const fatiaPassei = (pctPassei / 100) * circunferencia;
  const fatiaTranquei = (pctTranquei / 100) * circunferencia;
  const fatiaReprovei = Math.max(0, circunferencia - fatiaPassei - fatiaTranquei);

  const fatias = [
    pctPassei > 0
      ? { key: 'passei', cor: '#10B981', fatia: fatiaPassei, anguloInicial: -90 }
      : null,
    pctTranquei > 0
      ? {
          key: 'tranquei',
          cor: '#F59E0B',
          fatia: fatiaTranquei,
          anguloInicial: -90 + (pctPassei / 100) * 360,
        }
      : null,
    pctReprovei > 0
      ? {
          key: 'reprovei',
          cor: '#EF4444',
          fatia: fatiaReprovei,
          anguloInicial: -90 + ((pctPassei + pctTranquei) / 100) * 360,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <View style={styles.pizzaDesfechoContainer}>
      <View
        // @ts-expect-error - ref aceita HTMLElement no react-native-web
        ref={pizzaRef}
        style={styles.pizzaWrap}
      >
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {fatias.map((item, idx) => (
            <ArcoDesfechoAnimado
              key={item.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              cor={item.cor}
              strokeWidth={strokeWidth}
              circunferencia={circunferencia}
              fatia={item.fatia}
              anguloInicial={item.anguloInicial}
              visivel={visivel}
              staggerIndex={idx}
              reducedMotion={reducedMotion}
            />
          ))}
        </Svg>

        {/* Elemento central da pizza */}
        <View style={styles.pizzaCentroBadge}>
          <Text style={styles.pizzaCentroPct}>{pctPassei}%</Text>
          <Text style={styles.pizzaCentroSub}>aprovação</Text>
          <Text style={styles.pizzaCentroRelatos}>{totalRelatos} relatos</Text>
        </View>
      </View>

      {desfechosPorSemestre.length > 0 ? (
        <View style={styles.pizzaSemestresResumo}>
          {desfechosPorSemestre.slice(-4).map((sem) => {
            const tot = Math.max(1, sem.passei + sem.tranquei + sem.reprovei);
            const pct = Math.round((sem.passei / tot) * 100);
            return (
              <View key={sem.semestre} style={styles.pizzaSemestrePill}>
                <Text style={styles.pizzaSemestreLabel}>{sem.semestre}</Text>
                <Text style={styles.pizzaSemestrePct}>{pct}%</Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

interface RaioXTurmaSectionProps {
  emojiPrincipal: string;
  totalAvaliacoes: number;
  emojiContagens: Record<string, number>;
  resultados: EstatisticasResultado;
  desfechosPorSemestre?: DesfechoSemestreItem[];
  analiseTexto: string;
  onAbrirAvaliacao: () => void;
}

export function RaioXTurmaSection({
  emojiPrincipal,
  totalAvaliacoes,
  emojiContagens,
  resultados,
  desfechosPorSemestre = [],
  analiseTexto,
  onAbrirAvaliacao,
}: RaioXTurmaSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;

  const reducedMotion = useReducedMotion();
  const vibesBarRef = useRef<unknown>(null);
  const vibesVisivel = useViewportOnce(vibesBarRef, reducedMotion);

  const [hoverEmojiCard, setHoverEmojiCard] = useState(false);
  const [hoverDesfecho, setHoverDesfecho] = useState(false);

  const vibesAtivas = VIBES_TURMA.filter((item) => (emojiContagens[item.emoji] ?? 0) > 0);

  const itemPrincipal =
    VIBES_TURMA.find((item) => item.emoji === emojiPrincipal) ?? VIBES_TURMA[5];

  const vibesOrdenadas = [
    itemPrincipal,
    ...VIBES_TURMA.filter((v) => v.emoji !== itemPrincipal.emoji).sort(
      (a, b) => (emojiContagens[b.emoji] ?? 0) - (emojiContagens[a.emoji] ?? 0),
    ),
  ];

  const totalVotosEmoji = Math.max(
    1,
    VIBES_TURMA.reduce((acc, item) => acc + (emojiContagens[item.emoji] ?? 0), 0),
  );

  const totalResultados = Math.max(
    1,
    resultados.passei + resultados.tranquei + resultados.reprovei,
  );
  const pctPassei = Math.round((resultados.passei / totalResultados) * 100);
  const pctTranquei = Math.round((resultados.tranquei / totalResultados) * 100);
  const pctReprovei = Math.max(0, 100 - pctPassei - pctTranquei);
  const insightDesfecho = obterInsightDesfecho(pctPassei, pctTranquei, pctReprovei);

  return (
    <ScrollRevealView style={styles.faixaExperiencia}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        {/* ZIGUE-ZAGUE 1: Panorama Geral (Esquerda) ↔ Emoji Vibe & Distribuição (Direita) */}
        <View
          style={[
            styles.zigZagRow,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: isDesktop ? '1fr 1.15fr' : '1fr',
                  gap: '28px',
                  alignItems: 'center',
                } as object)
              : null,
          ]}
        >
          <View style={styles.zigTextCol}>
            <TituloSecao
              tag="01 / AVALIAÇÕES"
              corTag={theme.colors.warning}
              corTextoTag={theme.colors.dark}
              titulo="Experiência em sala"
              subtitulo="Entenda a percepção geral, o índice de aprovação e a rotina com este docente."
            />

            <View style={styles.panoramaBloco}>
              <View style={styles.tagMiniCard}>
                <Text style={styles.tagMiniCardTxt}>PANORAMA GERAL</Text>
              </View>
              <Text style={styles.analiseTexto}>{analiseTexto}</Text>
              <Text style={styles.analiseRodape}>
                Baseado nas {totalAvaliacoes}{' '}
                {totalAvaliacoes === 1 ? 'avaliação registrada' : 'avaliações registradas'} para esta oferta.
              </Text>
            </View>

            <CartoonButton
              variant="primary"
              size="md"
              style={styles.btnAvaliarAuto}
              onPress={onAbrirAvaliacao}
            >
              AVALIAR MATÉRIA →
            </CartoonButton>
          </View>

          <View
            // @ts-expect-error - eventos de mouse no react-native-web
            onMouseEnter={() => setHoverEmojiCard(true)}
            onMouseLeave={() => setHoverEmojiCard(false)}
            style={[styles.cardVisual, hoverEmojiCard && styles.hoverLift]}
          >
            <View style={styles.vibeHeaderRow}>
              <View style={styles.tagMiniCardAzul}>
                <Text style={styles.tagMiniCardAzulTxt}>VIBE DA OFERTA</Text>
              </View>
              <Text style={styles.segmentadoTotalTxt}>{totalVotosEmoji} votos</Text>
            </View>

            <View style={styles.vibeHeroInline}>
              <InsigniasVibePodio topVibes={vibesOrdenadas} isMobile={isMobile} />
              <View style={styles.vibeHeroTextos}>
                <Text style={styles.vibeHeroBadge}>{itemPrincipal.badge}</Text>
                <Text style={styles.vibeHeroSub}>Expressão mais escolhida pelos alunos</Text>
              </View>
            </View>

            <View
              // @ts-expect-error - ref aceita HTMLElement no react-native-web
              ref={vibesBarRef}
              style={styles.barraSegmentadaVibesWrap}
            >
              {vibesAtivas.map((item, idx) => {
                const qtd = emojiContagens[item.emoji] ?? 0;
                const corBloco = CORES_BLOCOS_VIBE[item.emoji] ?? theme.colors.primary;
                const textoEscuro = item.emoji === '🥱';
                return (
                  <View
                    key={item.emoji}
                    style={[
                      styles.blocoSegmentadoVibe,
                      { flex: qtd },
                    ]}
                  >
                    <BarraSegmentoVibeFill
                      visivel={vibesVisivel}
                      cor={corBloco}
                      staggerIndex={idx}
                      reducedMotion={reducedMotion}
                    />
                    <View
                      style={[
                        styles.blocoSegmentadoConteudo,
                        Platform.OS === 'web'
                          ? ({
                              opacity: vibesVisivel ? 1 : 0,
                              ...(reducedMotion
                                ? {}
                                : {
                                    transitionProperty: 'opacity',
                                    transitionDuration: '300ms',
                                    transitionTimingFunction: curvaCss.saida,
                                    transitionDelay: `${idx * STAGGER_GRAFICO_MS + 180}ms`,
                                  }),
                            } as object)
                          : null,
                      ]}
                    >
                      <AnimatedEmoji emoji={item.emoji} size={20} />
                      <Text
                        style={[
                          styles.blocoSegmentadoQtd,
                          textoEscuro && styles.blocoSegmentadoQtdEscura,
                        ]}
                      >
                        {qtd}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.divisorSecao} />

        {/* ZIGUE-ZAGUE 2: Gráfico de Desfecho (Esquerda) ↔ Texto de Aprovação (Direita) */}
        <View
          style={[
            styles.zigZagRow,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: isDesktop ? '1.15fr 1fr' : '1fr',
                  gap: '28px',
                  alignItems: 'center',
                } as object)
              : null,
          ]}
        >
          <View
            // @ts-expect-error - eventos de mouse no react-native-web
            onMouseEnter={() => setHoverDesfecho(true)}
            onMouseLeave={() => setHoverDesfecho(false)}
            style={[styles.cardVisual, hoverDesfecho && styles.hoverLift]}
          >
            <View style={styles.desfechoTopoRow}>
              <View style={styles.tagMiniCardAmarelo}>
                <Text style={styles.tagMiniCardTxt}>DESFECHO NA DISCIPLINA</Text>
              </View>
              <Text style={styles.desfechoPctDestaque}>+{pctPassei}% aprovação</Text>
            </View>

            <View style={styles.desfechoKpiRow}>
              <View style={[styles.desfechoKpiBox, { backgroundColor: '#ECFDF5' }]}>
                <Text style={[styles.desfechoKpiNum, { color: '#065F46' }]}>{pctPassei}%</Text>
                <Text style={styles.desfechoKpiLabel}>Passaram</Text>
              </View>
              <View style={[styles.desfechoKpiBox, { backgroundColor: '#FFFBEB' }]}>
                <Text style={[styles.desfechoKpiNum, { color: '#92400E' }]}>{pctTranquei}%</Text>
                <Text style={styles.desfechoKpiLabel}>Trancaram</Text>
              </View>
              <View style={[styles.desfechoKpiBox, { backgroundColor: '#FEF2F2' }]}>
                <Text style={[styles.desfechoKpiNum, { color: '#991B1B' }]}>{pctReprovei}%</Text>
                <Text style={styles.desfechoKpiLabel}>Reprovaram</Text>
              </View>
            </View>

            <GraficoPizzaDesfecho
              pctPassei={pctPassei}
              pctTranquei={pctTranquei}
              pctReprovei={pctReprovei}
              totalRelatos={totalResultados}
              desfechosPorSemestre={desfechosPorSemestre}
            />
          </View>

          <View style={styles.zigTextCol}>
            <View style={styles.tagMiniCard}>
              <Text style={styles.tagMiniCardTxt}>TAXA DE APROVAÇÃO</Text>
            </View>
            <Text style={styles.zigTitulo}>{insightDesfecho.titulo}</Text>
            <Text style={styles.analiseTexto}>{insightDesfecho.descricao}</Text>
            <Text style={styles.zigDicaTexto}>{insightDesfecho.dica}</Text>
          </View>
        </View>

      </View>
    </ScrollRevealView>
  );
}

interface RaioXSalaDetalhadoSectionProps {
  indicadores: IndicadorMetodologia[];
  cargaHoraria?: number;
}

const OPCOES_DIAS_PERDIDOS = [0, 1, 2, 4, 6, 7];

function obterMaxFaltasUnb(cargaHoraria: number): number {
  const encontrado = TABELA_FALTAS_UNB.find((item) => item.horas === cargaHoraria);
  if (encontrado) return encontrado.faltas;
  return Math.floor(cargaHoraria * 0.25);
}

function calcularPctSim(ind?: IndicadorMetodologia) {
  if (!ind) return { pctSim: 0, pctNeg: 100 };
  const desconsidera = ind.desconsidera ?? 0;
  const total = Math.max(0.1, ind.sim + ind.nao + desconsidera);
  const pctSim = Math.round((ind.sim / total) * 100);
  return { pctSim, pctNeg: Math.max(0, 100 - pctSim) };
}

export function RaioXSalaDetalhadoSection({
  indicadores,
  cargaHoraria = 60,
}: RaioXSalaDetalhadoSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;

  const [hoverCard, setHoverCard] = useState<string | null>(null);
  const [diasPerdidos, setDiasPerdidos] = useState(1);
  const [diasInput, setDiasInput] = useState('1');

  // Regra da UnB: mínimo 75% de presença => máx 25% de faltas; 1 dia perdido = 2 faltas
  const cargaEfetiva = cargaHoraria > 0 ? cargaHoraria : 60;
  const maxFaltas = obterMaxFaltasUnb(cargaEfetiva);
  const maxDiasPerdidos = Math.max(1, Math.floor(maxFaltas / 2));
  const faltasTotais = diasPerdidos * 2;
  const estaTranquilo = faltasTotais <= Math.max(2, maxFaltas - 2);
  const pctPresenca = Math.max(
    0,
    Math.round(((cargaEfetiva - faltasTotais) / cargaEfetiva) * 100),
  );

  const atualizarDias = (novoValor: number) => {
    const limitado = Math.max(0, Math.min(maxDiasPerdidos + 6, novoValor));
    setDiasPerdidos(limitado);
    setDiasInput(String(limitado));
  };

  const aoDigitarDias = (texto: string) => {
    const somenteDigitos = texto.replace(/[^0-9]/g, '');
    setDiasInput(somenteDigitos);
    if (somenteDigitos === '') {
      setDiasPerdidos(0);
      return;
    }
    const parsed = parseInt(somenteDigitos, 10);
    if (!Number.isNaN(parsed)) {
      setDiasPerdidos(Math.max(0, Math.min(maxDiasPerdidos + 6, parsed)));
    }
  };

  const statusFalta =
    faltasTotais > maxFaltas
      ? { label: 'REPROVADO POR FALTA', cor: '#991B1B', bg: '#FEE2E2' }
      : faltasTotais >= Math.max(2, maxFaltas - 2)
        ? { label: 'LIMITE CRÍTICO', cor: '#92400E', bg: '#FEF3C7' }
        : { label: 'FREQUÊNCIA SEGURA', cor: '#065F46', bg: '#D1FAE5' };

  const indProvas = indicadores.find((i) => i.id === 'provasCondizentes');
  const indMaterial = indicadores.find((i) => i.id === 'materialOnline');
  const indMonitoria = indicadores.find((i) => i.id === 'monitoria');
  const indChamada = indicadores.find((i) => i.id === 'chamada');

  const provasStats = calcularPctSim(indProvas);
  const provasVeredito = obterVereditoPorcentagem('provasCondizentes', provasStats.pctSim);

  const materialStats = calcularPctSim(indMaterial);
  const materialVeredito = obterVereditoPorcentagem('materialOnline', materialStats.pctSim);

  const monitoriaStats = calcularPctSim(indMonitoria);
  const monitoriaVeredito = obterVereditoPorcentagem('monitoria', monitoriaStats.pctSim);

  const chamadaStats = calcularPctSim(indChamada);
  const chamadaVeredito = obterVereditoPorcentagem('chamada', chamadaStats.pctSim);

  return (
    <ScrollRevealView style={styles.faixaExperiencia}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <TituloSecao
          tag="03 / RAIO-X DA SALA"
          corTag="#1349EB"
          corTextoTag={theme.colors.white}
          titulo="Critérios, rotina e simulador de faltas"
          subtitulo="Veja o ritmo das avaliações, cobrança de presença e simule quantos dias você ainda pode faltar na UnB."
        />

        {/* BENTO GRID: Coluna Esquerda (Provas largo + Monitoria/Chamada) | Coluna Direita (Material 3 ícones + Simulador Verde) */}
        <View
          style={[
            styles.bentoOuterGrid,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: isDesktop ? '1.75fr 1fr' : '1fr',
                  gap: '18px',
                  alignItems: 'stretch',
                } as object)
              : null,
          ]}
        >
          {/* COLUNA ESQUERDA */}
          <View style={styles.bentoLeftCol}>
            {/* Card Largo Superior: Provas condizentes */}
            {indProvas ? (
              <View
                // @ts-expect-error - eventos de mouse no react-native-web
                onMouseEnter={() => setHoverCard('provas')}
                onMouseLeave={() => setHoverCard(null)}
                style={[
                  styles.bentoCardLightWide,
                  hoverCard === 'provas' && styles.hoverLift,
                ]}
              >
                <View style={styles.bentoWideTextCol}>
                  <View style={styles.bentoPillRow}>
                    <View style={styles.perguntaTagPill}>
                      <Text style={[styles.perguntaTagTxt, { color: provasVeredito.cor }]}>
                        PROVAS • {provasVeredito.tag}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.bentoWideTitle}>{indProvas.pergunta}</Text>
                  <Text style={styles.bentoWideSub}>
                    {provasVeredito.texto} — {provasStats.pctSim}% dos alunos confirmam que as
                    avaliações acompanham o conteúdo de sala.
                  </Text>
                </View>

                <View style={styles.bentoProvasLinhaBox}>
                  <Text style={[styles.bentoProvasPctTxt, { color: provasVeredito.cor }]}>
                    {provasStats.pctSim}% Sim ({provasStats.pctNeg}% Não)
                  </Text>
                  <BarraRaioXAnimada
                    pctSim={provasStats.pctSim}
                    corPositiva={provasVeredito.corBarra}
                    staggerIndex={0}
                  />
                  <View style={styles.bentoProvasExtrasRow}>
                    <View style={styles.bentoProvasBadgeBox}>
                      <ClipboardCheck size={16} color={provasVeredito.cor} strokeWidth={2.3} />
                      <Text style={styles.bentoProvasBadgeTxt}>
                        {provasStats.pctSim}% alinhadas ao conteúdo
                      </Text>
                    </View>
                    <View style={styles.bentoProvasDicaPill}>
                      <Text style={styles.bentoProvasDicaTxt}>
                        Dica: foque nas listas e provas antigas antes da P1.
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}

            {/* Linha Inferior da Coluna Esquerda: 2 Cards lado a lado */}
            <View
              style={[
                styles.bentoBottomTwoGrid,
                Platform.OS === 'web'
                  ? ({
                      display: 'grid',
                      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                      gap: '18px',
                      alignItems: 'stretch',
                    } as object)
                  : null,
              ]}
            >
              {/* Card Azul/Roxo: Monitoria */}
              {indMonitoria ? (
                <View
                  // @ts-expect-error - eventos de mouse no react-native-web
                  onMouseEnter={() => setHoverCard('monitoria')}
                  onMouseLeave={() => setHoverCard(null)}
                  style={[
                    styles.bentoCardIndigo,
                    hoverCard === 'monitoria' && styles.hoverLift,
                  ]}
                >
                  <View style={styles.bentoIndigoPatternRow}>
                    <View style={styles.bentoIndigoCircleGhost} />
                    <View style={styles.bentoIndigoCircleGhost} />
                    <View style={styles.bentoIndigoIconCircle}>
                      <Users size={26} color="#4F46E5" strokeWidth={2.4} />
                    </View>
                    <View style={styles.bentoIndigoCircleGhost} />
                    <View style={styles.bentoIndigoCircleGhost} />
                  </View>

                  <View style={styles.bentoIndigoFooter}>
                    <Text style={styles.bentoIndigoTag}>
                      MONITORIA • {monitoriaVeredito.tag}
                    </Text>
                    <Text style={styles.bentoIndigoTitle}>{indMonitoria.pergunta}</Text>
                    <Text style={styles.bentoIndigoSub}>
                      {monitoriaVeredito.texto} ({monitoriaStats.pctSim}% vs{' '}
                      {monitoriaStats.pctNeg}%)
                    </Text>
                    <BarraRaioXAnimada
                      pctSim={monitoriaStats.pctSim}
                      corPositiva="#FACC15"
                      staggerIndex={1}
                    />
                  </View>
                </View>
              ) : null}

              {/* Card Central Inferior: Chamada / Presença */}
              {indChamada ? (
                <View
                  // @ts-expect-error - eventos de mouse no react-native-web
                  onMouseEnter={() => setHoverCard('chamada')}
                  onMouseLeave={() => setHoverCard(null)}
                  style={[
                    styles.bentoCardChamada,
                    hoverCard === 'chamada' && styles.hoverLift,
                  ]}
                >
                  <View style={styles.bentoChamadaTop}>
                    <View style={styles.perguntaIconBox}>
                      {obterIconeIndicador('chamada')}
                    </View>
                    <View style={styles.perguntaTagPill}>
                      <Text style={[styles.perguntaTagTxt, { color: chamadaVeredito.cor }]}>
                        PRESENÇA • {chamadaVeredito.tag}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.bentoChamadaBody}>
                    <Text style={styles.perguntaCardTitulo}>{indChamada.pergunta}</Text>
                    <Text style={[styles.perguntaCardVeredito, { color: chamadaVeredito.cor }]}>
                      {chamadaVeredito.texto} ({chamadaStats.pctSim}% vs {chamadaStats.pctNeg}%)
                    </Text>
                    <BarraRaioXAnimada
                      pctSim={chamadaStats.pctSim}
                      corPositiva={chamadaVeredito.corBarra}
                      staggerIndex={2}
                    />
                    <View style={styles.tabelaFaltasMiniBox}>
                      <Text style={styles.tabelaFaltasMiniTitulo}>GUIA DE FALTAS UNB (75%)</Text>
                      <View style={styles.tabelaFaltasPillsWrap}>
                        {TABELA_FALTAS_UNB.map((item) => {
                          const atual = item.horas === cargaEfetiva;
                          return (
                            <View
                              key={item.horas}
                              style={[
                                styles.tabelaFaltaPill,
                                atual && styles.tabelaFaltaPillAtiva,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.tabelaFaltaPillTxt,
                                  atual && styles.tabelaFaltaPillTxtAtiva,
                                ]}
                              >
                                {item.horas}h → {item.faltas}f
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                </View>
              ) : null}
            </View>
          </View>

          {/* COLUNA DIREITA: Card 3 Ícones (Material Online) + Card Verde Alto (Simulador de Faltas) */}
          <View style={styles.bentoRightCol}>
            {indMaterial ? (
              <View
                // @ts-expect-error - eventos de mouse no react-native-web
                onMouseEnter={() => setHoverCard('material')}
                onMouseLeave={() => setHoverCard(null)}
                style={[
                  styles.bentoCardMaterial,
                  hoverCard === 'material' && styles.hoverLift,
                ]}
              >
                <View style={styles.bentoThreeSquaresRow}>
                  <View style={[styles.bentoSquareIcon, { backgroundColor: '#4F46E5' }]}>
                    <BookOpenCheck size={20} color={theme.colors.white} strokeWidth={2.3} />
                  </View>
                  <View style={[styles.bentoSquareIcon, { backgroundColor: '#009A5E' }]}>
                    <ClipboardCheck size={20} color={theme.colors.white} strokeWidth={2.3} />
                  </View>
                  <View style={[styles.bentoSquareIcon, { backgroundColor: '#FACC15' }]}>
                    <CalendarCheck2 size={20} color={theme.colors.dark} strokeWidth={2.3} />
                  </View>
                </View>

                <Text style={styles.perguntaCardTitulo}>{indMaterial.pergunta}</Text>
                <Text style={[styles.perguntaCardVeredito, { color: materialVeredito.cor }]}>
                  {materialVeredito.texto} ({materialStats.pctSim}% vs {materialStats.pctNeg}%)
                </Text>
                <BarraRaioXAnimada
                  pctSim={materialStats.pctSim}
                  corPositiva={materialVeredito.corBarra}
                  staggerIndex={3}
                />
              </View>
            ) : null}

            {/* CARD VERDE: Simulador de Faltas UnB (1 dia perdido = 2 faltas) */}
            <View
              // @ts-expect-error - eventos de mouse no react-native-web
              onMouseEnter={() => setHoverCard('simulador')}
              onMouseLeave={() => setHoverCard(null)}
              style={[
                styles.bentoCardSimuladorVerde,
                hoverCard === 'simulador' && styles.hoverLift,
              ]}
            >
              <View style={styles.simuladorVerdeTopo}>
                <View>
                  <Text style={styles.simuladorVerdeKpi}>{pctPresenca}%</Text>
                  <Text style={styles.simuladorVerdeKpiSub}>
                    de presença estimada ({cargaEfetiva}h)
                  </Text>
                </View>

                <View style={[styles.statusFaltaPill, { backgroundColor: statusFalta.bg }]}>
                  <Text style={[styles.statusFaltaTxt, { color: statusFalta.cor }]}>
                    {statusFalta.label}
                  </Text>
                </View>
              </View>

              {/* Imagem de reação do Senhor Incrível no lugar do gráfico */}
              <View style={styles.simuladorSenhorWrap}>
                <Image
                  source={estaTranquilo ? SENHOR_INCRIVEL_TRANQUILO : SENHOR_INCRIVEL_RUIM}
                  style={styles.simuladorSenhorImg}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.simuladorVerdeControlsBox}>
                <View style={styles.stepperWrapCentralizado}>
                  <Pressable
                    onPress={() => atualizarDias(diasPerdidos - 1)}
                    style={styles.stepperBtn}
                    accessibilityLabel="Diminuir dias perdidos"
                  >
                    <Minus size={15} color={theme.colors.dark} strokeWidth={2.5} />
                  </Pressable>

                  <View style={styles.stepperInputBox}>
                    <TextInput
                      value={diasInput}
                      onChangeText={aoDigitarDias}
                      keyboardType="numeric"
                      maxLength={2}
                      style={styles.stepperTextInput}
                      accessibilityLabel="Quantidade de dias perdidos"
                    />
                    <Text style={styles.stepperHorasTxt}>
                      {diasPerdidos === 1 ? 'dia' : 'dias'} = {faltasTotais}f
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => atualizarDias(diasPerdidos + 1)}
                    style={styles.stepperBtn}
                    accessibilityLabel="Aumentar dias perdidos"
                  >
                    <Plus size={15} color={theme.colors.dark} strokeWidth={2.5} />
                  </Pressable>
                </View>

                <View style={styles.simuladorPresetsPillsCentral}>
                  {OPCOES_DIAS_PERDIDOS.map((qtdDias) => {
                    const ativo = diasPerdidos === qtdDias;
                    return (
                      <Pressable
                        key={qtdDias}
                        onPress={() => atualizarDias(qtdDias)}
                        style={[
                          styles.presetPillVerde,
                          ativo && styles.presetPillVerdeAtiva,
                        ]}
                      >
                        <Text
                          style={[
                            styles.presetPillVerdeTxt,
                            ativo && styles.presetPillVerdeTxtAtivo,
                          ]}
                        >
                          {qtdDias}d ({qtdDias * 2}f)
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollRevealView>
  );
}

const styles = StyleSheet.create({
  faixaExperiencia: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.dark,
    borderTopWidth: 2,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 38,
    gap: 28,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    gap: 22,
  },
  zigZagRow: {
    gap: 24,
  },
  zigTextCol: {
    gap: 12,
    justifyContent: 'center',
  },
  zigTitulo: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.4,
  },
  zigDicaTexto: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.secondary,
    lineHeight: 20,
  },
  panoramaBloco: {
    gap: 8,
  },
  btnAvaliarAuto: {
    alignSelf: 'flex-start',
  },
  cardVisual: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    padding: 20,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    gap: 14,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  hoverLift: {
    transform: [{ translateY: -5 }, { scale: 1.01 }],
  },
  vibeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  vibeHeroInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingVertical: 6,
  },
  insigniasPodioWrap: {
    position: 'relative',
    width: 196,
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insigniaSideLeft: {
    position: 'absolute',
    left: 6,
    bottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  insigniaSideRight: {
    position: 'absolute',
    right: 6,
    bottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  insigniaCenter: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  insigniaEmojiOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 4,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insigniaSparkle: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 3,
    backgroundColor: '#FEF08A',
    transform: [{ rotate: '45deg' }],
    zIndex: 2,
  },
  insigniaSparklePeq: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 2,
    backgroundColor: '#FACC15',
    transform: [{ rotate: '45deg' }],
    zIndex: 2,
  },
  insigniaSparkleTop: {
    top: 4,
    left: 44,
  },
  insigniaSparkleMid: {
    top: 20,
    left: 34,
  },
  insigniaSparkleBot: {
    bottom: 6,
    right: 36,
  },
  vibeHeroTextos: {
    flex: 1,
    gap: 4,
  },
  vibeHeroBadge: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  vibeHeroSub: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.gray,
  },
  segmentadoTotalTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.secondary,
  },
  barraSegmentadaVibesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    borderColor: theme.colors.dark,
    borderWidth: 2,
  },
  blocoSegmentadoVibe: {
    position: 'relative',
    overflow: 'hidden',
    minWidth: 72,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  blocoSegmentadoConteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  blocoSegmentadoQtd: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.white,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  blocoSegmentadoQtdEscura: {
    color: theme.colors.dark,
    textShadowColor: 'transparent',
  },
  barraSegmentadaWrap: {
    flexDirection: 'row',
    height: 24,
    gap: 4,
    width: '100%',
  },
  blocoSegmentado: {
    height: '100%',
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  divisorSecao: {
    width: '100%',
    height: 1.5,
    backgroundColor: 'rgba(31, 31, 31, 0.1)',
  },
  desfechoTopoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  desfechoPctDestaque: {
    fontSize: 13,
    fontWeight: '900',
    color: '#065F46',
  },
  desfechoKpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  desfechoKpiBox: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  desfechoKpiNum: {
    fontSize: 20,
    fontWeight: '900',
  },
  desfechoKpiLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  pizzaDesfechoContainer: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    gap: 12,
  },
  pizzaWrap: {
    position: 'relative',
    width: 152,
    height: 152,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pizzaCentroBadge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pizzaCentroPct: {
    fontSize: 22,
    fontWeight: '900',
    color: '#065F46',
    lineHeight: 24,
  },
  pizzaCentroSub: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.dark,
    textTransform: 'uppercase',
  },
  pizzaCentroRelatos: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.gray,
  },
  pizzaSemestresResumo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    width: '100%',
  },
  pizzaSemestrePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pizzaSemestreLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  pizzaSemestrePct: {
    fontSize: 11,
    fontWeight: '900',
    color: '#065F46',
  },
  raioXBlocoWrapper: {
    gap: 18,
  },
  raioXCabecalho: {
    gap: 6,
  },
  perguntasCardsGrid: {
    gap: 16,
  },
  perguntaCard: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 16,
    gap: 10,
    justifyContent: 'space-between',
    ...sombra(3),
  },
  chamadaCardFull: {
    justifyContent: 'center',
  },
  perguntaCardTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  perguntaIconBox: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perguntaTagPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  perguntaTagTxt: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  perguntaCardTitulo: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 19,
  },
  perguntaCardVeredito: {
    fontSize: 13,
    fontWeight: '900',
  },
  chamadaNotaTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
  },
  bentoOuterGrid: {
    gap: 18,
  },
  bentoLeftCol: {
    gap: 18,
  },
  bentoRightCol: {
    gap: 18,
  },
  bentoBottomTwoGrid: {
    gap: 18,
    flex: 1,
  },
  bentoCardLightWide: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    height: 350,
    borderColor: theme.colors.dark,
    alignContent: 'center',
    borderRadius: 12,
    padding: 22,
    gap: 18,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  bentoWideTextCol: {
    gap: 10,
  },
  bentoPillRow: {
    flexDirection: 'row',
  },
  bentoWideTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 26,
  },
  bentoWideSub: {
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    lineHeight: 20,
  },
  bentoProvasLinhaBox: {
    gap: 8,
    width: '100%',
  },
  bentoProvasPctTxt: {
    fontSize: 14,
    fontWeight: '900',
  },
  tabelaFaltasMiniBox: {
    gap: 6,
    marginTop: 2,
  },
  tabelaFaltasMiniTitulo: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  tabelaFaltasPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  tabelaFaltaPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tabelaFaltaPillAtiva: {
    backgroundColor: theme.colors.dark,
  },
  tabelaFaltaPillTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  tabelaFaltaPillTxtAtiva: {
    color: theme.colors.warning,
  },
  bentoProvasExtrasRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  bentoProvasBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  bentoProvasBadgeTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  bentoProvasDicaPill: {
    flex: 1,
    minWidth: 180,
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  bentoProvasDicaTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  simuladorSenhorWrap: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    backgroundColor: theme.colors.background,
  },
  simuladorSenhorImg: {
    width: '100%',
    height: '100%',
  },
  stepperWrapCentralizado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  simuladorPresetsPillsCentral: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  bentoMiniWindowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bentoMiniWindowTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  bentoWindowDots: {
    flexDirection: 'row',
    gap: 5,
  },
  bentoDot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  bentoMiniDashedBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#9CA3AF',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  bentoMiniPctBig: {
    fontSize: 20,
    fontWeight: '900',
  },
  bentoMiniLegenda: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.gray,
  },
  bentoCardIndigo: {
    backgroundColor: '#4F46E5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    padding: 20,
    justifyContent: 'space-between',
    gap: 18,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  bentoIndigoPatternRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  bentoIndigoCircleGhost: {
    width: 34,
    height: 34,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  bentoIndigoIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 99,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(2),
  },
  bentoIndigoFooter: {
    gap: 8,
  },
  bentoIndigoTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FEF08A',
    letterSpacing: 0.7,
  },
  bentoIndigoTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.white,
    lineHeight: 22,
  },
  bentoIndigoSub: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#E0E7FF',
  },
  bentoCardChamada: {
    backgroundColor: '#FF5B24',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    padding: 20,
    justifyContent: 'space-between',
    gap: 14,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  bentoChamadaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bentoChamadaBody: {
    gap: 10,
  },
  bentoCardMaterial: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    padding: 18,
    gap: 10,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  bentoThreeSquaresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  bentoSquareIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(2),
  },
  bentoCardSimuladorVerde: {
    flex: 1,
    backgroundColor: '#009A5E',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    padding: 20,
    justifyContent: 'space-between',
    gap: 14,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  simuladorVerdeTopo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  simuladorVerdeKpi: {
    fontSize: 38,
    fontWeight: '900',
    color: theme.colors.white,
    lineHeight: 42,
    letterSpacing: -1,
  },
  simuladorVerdeKpiSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D1FAE5',
  },
  bentoVerdeChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: 76,
    paddingTop: 6,
  },
  bentoVerdeBar: {
    flex: 1,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(17, 24, 39, 0.35)',
  },
  simuladorVerdeControlsBox: {
    backgroundColor: 'rgba(17, 24, 39, 0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  simuladorVerdeTitulo: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.white,
  },
  simuladorVerdeRegra: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ECFDF5',
    lineHeight: 17,
  },
  simuladorVerdeLabel: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  presetPillVerde: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1.5,
    borderColor: theme.colors.white,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  presetPillVerdeAtiva: {
    backgroundColor: theme.colors.warning,
    borderColor: theme.colors.dark,
  },
  presetPillVerdeTxt: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
  },
  presetPillVerdeTxtAtivo: {
    color: theme.colors.dark,
  },
  simuladorVerdeRodape: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FEF08A',
    lineHeight: 17,
  },
  simuladorCard: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 18,
    gap: 12,
    justifyContent: 'center',
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  simuladorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  simuladorHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  simuladorTitulo: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  statusFaltaPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  statusFaltaTxt: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  simuladorSub: {
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    lineHeight: 20,
  },
  simuladorDestaque: {
    fontWeight: '900',
    color: theme.colors.dark,
  },
  simuladorControlesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  simuladorLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(2),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  stepperInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stepperTextInput: {
    width: 34,
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    paddingVertical: 2,
    borderBottomWidth: 1.5,
    borderBottomColor: '#1349EB',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  stepperHorasTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.darkCharcoal,
  },
  simuladorPresetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  simuladorPresetsLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  simuladorPresetsPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  presetPillAtiva: {
    backgroundColor: '#1349EB',
  },
  presetPillTxt: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  presetPillTxtAtivo: {
    color: theme.colors.white,
  },
  simuladorBarraTrack: {
    height: 12,
    backgroundColor: '#E5E7EB',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
  },
  simuladorBarraFill: {
    height: '100%',
  },
  simuladorResumoRodape: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  tagMiniCard: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
    ...sombra(2),
  },
  tagMiniCardAmarelo: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
    ...sombra(2),
  },
  tagMiniCardAzul: {
    alignSelf: 'flex-start',
    backgroundColor: '#1349EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
    ...sombra(2),
  },
  tagMiniCardTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  tagMiniCardAzulTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.7,
  },
  analiseTexto: {
    fontSize: 14.5,
    lineHeight: 22,
    color: theme.colors.darkCharcoal,
  },
  analiseRodape: {
    fontSize: 11.5,
    color: theme.colors.gray,
  },
  linhaMetricaBarra: {
    position: 'relative',
    width: '100%',
    height: 12,
    backgroundColor: '#FECACA',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
  },
  linhaMetricaNegativaBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FCA5A5',
  },
  linhaMetricaFill: {
    height: '100%',
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.dark,
  },
});
