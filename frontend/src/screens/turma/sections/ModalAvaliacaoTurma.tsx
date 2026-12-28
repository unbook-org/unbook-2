import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Ban,
  BookOpen,
  Brain,
  CalendarClock,
  CalendarX,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardMinus,
  ClipboardX,
  Clock,
  FileText,
  Flame,
  FolderCheck,
  FolderX,
  HelpCircle,
  Lock,
  RotateCcw,
  Scale,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  UserX,
  XCircle,
} from 'lucide-react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { AnimatedEmoji } from '../../../components/AnimatedEmoji';
import { CircularRevealModal } from '../../../components/CircularRevealModal';
import { curva, curvaCss } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { formatarEntradaSemestre, semestreAtual } from '../../../utils/horario';
import { sombra } from '../../materia/estilos';
import type {
  AvaliacaoCompletaPayload,
  ChamadaStatus,
  ResultadoCursado,
} from '../types';

interface ModalAvaliacaoTurmaProps {
  visible: boolean;
  codigoMateria: string;
  nomeProfessor?: string;
  onClose: () => void;
  onSubmit: (payload: AvaliacaoCompletaPayload) => void;
}

type ResultadoOpcao = ResultadoCursado | 'cursando';
type RespostaQuatroOpcoes = boolean | 'parcial' | 'nao_sei';

interface PartePergunta {
  texto: string;
  destaque?: boolean;
  cor?: string;
}

interface ParticulaSpec {
  dx: number;
  dy: number;
  rot: string;
  delay: number;
  simbolo: string;
}

const OPCOES_EMOJI = [
  { emoji: '😠', badge: 'TENSO', bg: '#FCA5A5', rot: '-8deg' },
  { emoji: '🫠', badge: 'DESAFIADOR', bg: '#FDBA74', rot: '6deg' },
  { emoji: '🥱', badge: 'SONO', bg: '#FEF08A', rot: '-6deg' },
  { emoji: '🤔', badge: 'COMPLEXO', bg: '#FDE68A', rot: '8deg' },
  { emoji: '🙂', badge: 'TRANQUILO', bg: '#A7F3D0', rot: '-5deg' },
  { emoji: '😎', badge: 'DIDÁTICA TOP', bg: '#93C5FD', rot: '7deg' },
];

const CORES_SEGMENTOS = [
  '#009A5E',
  '#FAE100',
  '#FF7A2F',
  '#A855F7',
  '#3B82F6',
  '#EC4899',
  '#10B981',
  '#F59E0B',
  '#06B6D4',
  '#84CC16',
  '#F43F5E',
];

const SEMESTRES_SUGERIDOS = ['2026.2', '2026.1', '2025.2', '2025.1'];

const PARTICULAS_RESULTADO: Record<ResultadoOpcao, ParticulaSpec[]> = {
  passei: [
    { dx: -195, dy: -110, rot: '-24deg', delay: 0, simbolo: '🎉' },
    { dx: -135, dy: -155, rot: '18deg', delay: 35, simbolo: '🏆' },
    { dx: -65, dy: -175, rot: '-16deg', delay: 65, simbolo: '✨' },
    { dx: 15, dy: -180, rot: '22deg', delay: 20, simbolo: '⭐' },
    { dx: 85, dy: -165, rot: '-20deg', delay: 50, simbolo: '💚' },
    { dx: 155, dy: -145, rot: '28deg', delay: 80, simbolo: '🎓' },
    { dx: 205, dy: -85, rot: '-15deg', delay: 40, simbolo: '🌟' },
    { dx: -180, dy: 30, rot: '20deg', delay: 70, simbolo: '🥳' },
    { dx: 175, dy: 40, rot: '-22deg', delay: 95, simbolo: '🎊' },
    { dx: 0, dy: -130, rot: '16deg', delay: 10, simbolo: '💫' },
  ],
  reprovei: [
    { dx: -185, dy: 65, rot: '-18deg', delay: 0, simbolo: '💔' },
    { dx: -125, dy: 120, rot: '14deg', delay: 40, simbolo: '😢' },
    { dx: -65, dy: 135, rot: '-10deg', delay: 75, simbolo: '🌧️' },
    { dx: 10, dy: 140, rot: '18deg', delay: 25, simbolo: '💀' },
    { dx: 85, dy: 125, rot: '-16deg', delay: 55, simbolo: '📉' },
    { dx: 150, dy: 105, rot: '22deg', delay: 85, simbolo: '🩹' },
    { dx: 195, dy: 50, rot: '-14deg', delay: 45, simbolo: '🥀' },
    { dx: -155, dy: -45, rot: '12deg', delay: 60, simbolo: '😔' },
    { dx: 155, dy: -50, rot: '-12deg', delay: 70, simbolo: '⛈️' },
    { dx: -15, dy: 95, rot: '8deg', delay: 15, simbolo: '💧' },
  ],
  tranquei: [
    { dx: -210, dy: -35, rot: '-22deg', delay: 0, simbolo: '🔒' },
    { dx: -175, dy: 35, rot: '16deg', delay: 30, simbolo: '⏸️' },
    { dx: -145, dy: -90, rot: '-18deg', delay: 55, simbolo: '💨' },
    { dx: 145, dy: -85, rot: '20deg', delay: 25, simbolo: '⏳' },
    { dx: 205, dy: -20, rot: '-16deg', delay: 50, simbolo: '✋' },
    { dx: 185, dy: 45, rot: '18deg', delay: 75, simbolo: '🏃' },
    { dx: -95, dy: -115, rot: '-14deg', delay: 40, simbolo: '🛑' },
    { dx: 95, dy: -110, rot: '16deg', delay: 65, simbolo: '🔑' },
    { dx: -225, dy: 5, rot: '-12deg', delay: 85, simbolo: '⚡' },
    { dx: 225, dy: 15, rot: '14deg', delay: 95, simbolo: '🌫️' },
  ],
  cursando: [
    { dx: -180, dy: -75, rot: '-14deg', delay: 0, simbolo: '📚' },
    { dx: -120, dy: -120, rot: '16deg', delay: 35, simbolo: '✏️' },
    { dx: -45, dy: -135, rot: '-10deg', delay: 65, simbolo: '📝' },
    { dx: 35, dy: -135, rot: '12deg', delay: 25, simbolo: '💭' },
    { dx: 115, dy: -115, rot: '-15deg', delay: 50, simbolo: '⏳' },
    { dx: 175, dy: -70, rot: '18deg', delay: 75, simbolo: '✨' },
    { dx: -165, dy: 55, rot: '10deg', delay: 60, simbolo: '📖' },
    { dx: 165, dy: 55, rot: '-12deg', delay: 80, simbolo: '🎓' },
    { dx: -80, dy: 105, rot: '-14deg', delay: 45, simbolo: '🔖' },
    { dx: 85, dy: 100, rot: '14deg', delay: 70, simbolo: '💡' },
  ],
};

const transitionOpcaoStyle =
  Platform.OS === 'web'
    ? ({
        transitionProperty: 'transform, box-shadow, opacity, border-color',
        transitionDuration: '180ms',
        transitionTimingFunction: curvaCss.saida,
      } as object)
    : {};

const activeRingShadowWeb =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 0 0 3px #1349EB, 6px 6px 0px #1F1F1F',
      } as object)
    : {};

function PerguntaDestacada({
  partes,
  isMobile,
}: {
  partes: PartePergunta[];
  isMobile: boolean;
}) {
  return (
    <View style={styles.perguntaWrap}>
      {partes.map((parte, idx) =>
        parte.destaque ? (
          <View
            key={idx}
            style={[
              styles.palavraMarcada,
              { backgroundColor: parte.cor ?? '#FAE100' },
            ]}
          >
            <Text style={[styles.palavraMarcadaTxt, isMobile && styles.perguntaTxtMobile]}>
              {parte.texto}
            </Text>
          </View>
        ) : (
          <Text key={idx} style={[styles.perguntaTxt, isMobile && styles.perguntaTxtMobile]}>
            {parte.texto}
          </Text>
        ),
      )}
    </View>
  );
}

function ParticulasEtapa1({
  tipo,
  anims,
}: {
  tipo: ResultadoOpcao | null;
  anims: Animated.Value[];
}) {
  if (!tipo) return null;
  const specs = PARTICULAS_RESULTADO[tipo];

  return (
    <View pointerEvents="none" style={styles.particulasOverlay}>
      {specs.map((spec, idx) => {
        const a = anims[idx];
        return (
          <Animated.View
            key={`${tipo}-${idx}`}
            style={[
              styles.particulaItem,
              {
                opacity: a.interpolate({
                  inputRange: [0, 0.16, 0.72, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  {
                    translateX: a.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, spec.dx],
                    }),
                  },
                  {
                    translateY: a.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, spec.dy],
                    }),
                  },
                  {
                    rotate: a.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', spec.rot],
                    }),
                  },
                  {
                    scale: a.interpolate({
                      inputRange: [0, 0.2, 0.75, 1],
                      outputRange: [0.3, 1.25, 1.05, 0.6],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.particulaEmoji}>{spec.simbolo}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

function IlustracaoAgradecimento({
  visible,
  reducedMotion,
}: {
  visible: boolean;
  reducedMotion: boolean;
}) {
  const [checkPop] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [confettiPop] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [floatAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      checkPop.setValue(1);
      confettiPop.setValue(1);
      floatAnim.setValue(0);
      return;
    }

    const useNative = Platform.OS !== 'web';
    checkPop.setValue(0);
    confettiPop.setValue(0);
    floatAnim.setValue(0);

    Animated.sequence([
      Animated.spring(checkPop, {
        toValue: 1,
        friction: 5,
        tension: 110,
        useNativeDriver: useNative,
      }),
    ]).start();

    Animated.timing(confettiPop, {
      toValue: 1,
      duration: 560,
      delay: 110,
      easing: curva.mola,
      useNativeDriver: useNative,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [checkPop, confettiPop, floatAnim, reducedMotion, visible]);

  const floatUp = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });
  const floatDown = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 5],
  });

  const orbitStyle = (dx: number, dy: number, floatY: Animated.AnimatedInterpolation<number>) => ({
    opacity: confettiPop.interpolate({
      inputRange: [0, 0.35, 1],
      outputRange: [0, 1, 1],
    }),
    transform: [
      {
        translateX: confettiPop.interpolate({
          inputRange: [0, 1],
          outputRange: [0, dx],
        }),
      },
      {
        translateY: confettiPop.interpolate({
          inputRange: [0, 1],
          outputRange: [0, dy],
        }),
      },
      { translateY: reducedMotion ? 0 : floatY },
      {
        scale: confettiPop.interpolate({
          inputRange: [0, 0.7, 1],
          outputRange: [0.3, 1.12, 1],
        }),
      },
    ],
  });

  return (
    <View style={styles.agradecimentoStage}>
      {/* Serpentina azul topo-centro */}
      <Animated.View style={[styles.orbitItem, orbitStyle(2, -92, floatUp)]}>
        <Svg width={38} height={42} viewBox="0 0 38 42" fill="none">
          <Path
            d="M24 4 C14 9, 14 14, 22 19 C28 23, 18 28, 13 38"
            stroke="#3B82F6"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Arco azul superior-esquerdo */}
      <Animated.View style={[styles.orbitItem, orbitStyle(-90, -52, floatDown)]}>
        <Svg width={56} height={36} viewBox="0 0 56 36" fill="none">
          <Path
            d="M8 26 C18 6, 40 8, 48 22"
            stroke="#3B82F6"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Losango laranja superior-esquerdo */}
      <Animated.View style={[styles.orbitItem, orbitStyle(-46, -84, floatDown)]}>
        <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
          <Rect
            x="4"
            y="4"
            width="12"
            height="12"
            rx="1.5"
            fill="#F97316"
            transform="rotate(28 10 10)"
          />
        </Svg>
      </Animated.View>

      {/* Losango salmão médio-esquerdo */}
      <Animated.View style={[styles.orbitItem, orbitStyle(-104, -14, floatUp)]}>
        <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
          <Rect
            x="4"
            y="4"
            width="10"
            height="10"
            rx="1"
            fill="#FDA4AF"
            transform="rotate(22 9 9)"
          />
        </Svg>
      </Animated.View>

      {/* Emoji rindo amarelo esquerdo */}
      <Animated.View style={[styles.orbitItem, orbitStyle(-126, 26, floatDown)]}>
        <Svg width={44} height={44} viewBox="0 0 44 44" fill="none">
          <Circle cx="22" cy="22" r="19" fill="#FCD34D" />
          <Path d="M12 17 Q16 12 20 17" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M24 17 Q28 12 32 17" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
          <Path
            d="M12 24 C14 34, 30 34, 32 24 Z"
            fill="#F43F8E"
          />
          <Path d="M14 24.5 H30" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </Svg>
      </Animated.View>

      {/* Balão/bombinha rosa inferior-esquerdo */}
      <Animated.View style={[styles.orbitItem, orbitStyle(-72, 82, floatUp)]}>
        <Svg width={46} height={46} viewBox="0 0 46 46" fill="none">
          <Circle cx="20" cy="26" r="13" fill="#F43F8E" />
          <Path d="M28 16 Q34 9 40 12" stroke="#FDA4AF" strokeWidth="2.5" strokeLinecap="round" />
          <Circle cx="15" cy="22" r="2.5" fill="#F9A8D4" />
        </Svg>
      </Animated.View>

      {/* Losango verde-limão inferior-centro */}
      <Animated.View style={[styles.orbitItem, orbitStyle(2, 82, floatDown)]}>
        <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
          <Rect
            x="4"
            y="4"
            width="12"
            height="12"
            rx="1.5"
            fill="#84CC16"
            transform="rotate(34 10 10)"
          />
        </Svg>
      </Animated.View>

      {/* Arco rosa inferior-direito */}
      <Animated.View style={[styles.orbitItem, orbitStyle(74, 80, floatUp)]}>
        <Svg width={56} height={48} viewBox="0 0 56 48" fill="none">
          <Path
            d="M10 10 C32 10, 48 24, 42 42"
            stroke="#F43F8E"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Losango salmão inferior-direito */}
      <Animated.View style={[styles.orbitItem, orbitStyle(106, 48, floatDown)]}>
        <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
          <Rect
            x="4"
            y="4"
            width="10"
            height="10"
            rx="1"
            fill="#FDA4AF"
            transform="rotate(28 9 9)"
          />
        </Svg>
      </Animated.View>

      {/* Emoji fofo corado direito */}
      <Animated.View style={[styles.orbitItem, orbitStyle(122, 8, floatUp)]}>
        <Svg width={44} height={44} viewBox="0 0 44 44" fill="none">
          <Circle cx="22" cy="22" r="19" fill="#FCD34D" />
          <Path d="M12 18 Q16 14 19 18" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
          <Path d="M25 18 Q28 14 32 18" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
          <Circle cx="12.5" cy="24.5" r="3.2" fill="#FB7185" opacity="0.7" />
          <Circle cx="31.5" cy="24.5" r="3.2" fill="#FB7185" opacity="0.7" />
          <Path
            d="M16 25 Q22 31 28 25"
            stroke="#78350F"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Losango verde-limão superior-direito */}
      <Animated.View style={[styles.orbitItem, orbitStyle(104, -34, floatDown)]}>
        <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
          <Rect
            x="4"
            y="4"
            width="12"
            height="12"
            rx="1.5"
            fill="#84CC16"
            transform="rotate(24 10 10)"
          />
        </Svg>
      </Animated.View>

      {/* Corações rosa duplos superior-direito */}
      <Animated.View style={[styles.orbitItem, orbitStyle(76, -68, floatUp)]}>
        <Svg width={52} height={38} viewBox="0 0 52 38" fill="none">
          <Path
            d="M18 33 C8 25, 4 19, 4 13 C4 7.5, 8.5 4, 13.5 4 C16.8 4, 19.5 5.8, 21 8.4 C22.5 5.8, 25.2 4, 28.5 4 C33.5 4, 38 7.5, 38 13 C38 19, 34 25, 24 33 C22.2 34.4, 19.8 34.4, 18 33 Z"
            fill="#F43F8E"
            transform="scale(0.82) translate(0 4)"
          />
          <Path
            d="M18 33 C8 25, 4 19, 4 13 C4 7.5, 8.5 4, 13.5 4 C16.8 4, 19.5 5.8, 21 8.4 C22.5 5.8, 25.2 4, 28.5 4 C33.5 4, 38 7.5, 38 13 C38 19, 34 25, 24 33 C22.2 34.4, 19.8 34.4, 18 33 Z"
            fill="#F43F8E"
            transform="scale(0.42) translate(72 28)"
          />
        </Svg>
      </Animated.View>

      {/* Círculo verde central com check branco */}
      <Animated.View
        style={[
          styles.checkCirculoVerde,
          {
            transform: [
              {
                scale: checkPop.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.25, 1],
                }),
              },
            ],
            opacity: checkPop.interpolate({
              inputRange: [0, 0.3, 1],
              outputRange: [0, 1, 1],
            }),
          },
        ]}
      >
        <Svg width={68} height={68} viewBox="0 0 100 100" fill="none">
          <Path
            d="M22 52 L42 72 L78 30"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function ModalAvaliacaoTurma({
  visible,
  codigoMateria,
  nomeProfessor,
  onClose,
  onSubmit,
}: ModalAvaliacaoTurmaProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const reducedMotion = useReducedMotion();
  const useNative = Platform.OS !== 'web';

  const [etapa, setEtapa] = useState(1);
  const [maxEtapaVisitada, setMaxEtapaVisitada] = useState(1);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const [stepAnim] = useState(() => new Animated.Value(1));
  const [vibeBgAnim] = useState(() => new Animated.Value(0));
  const [particulaTipo, setParticulaTipo] = useState<ResultadoOpcao | null>(null);
  const [particulaAnims] = useState(() =>
    Array.from({ length: 10 }, () => new Animated.Value(0)),
  );
  const [mostrarAjuda, setMostrarAjuda] = useState(false);
  const [pontosGanhos, setPontosGanhos] = useState(25);

  const [resultado, setResultado] = useState<ResultadoOpcao | null>(null);
  const [emojiIdx, setEmojiIdx] = useState<number | null>(null);
  const [provasCondizentes, setProvasCondizentes] = useState<RespostaQuatroOpcoes | null>(null);
  const [materialOnline, setMaterialOnline] = useState<RespostaQuatroOpcoes | null>(null);
  const [chamada, setChamada] = useState<ChamadaStatus | null>(null);
  const [monitoria, setMonitoria] = useState<RespostaQuatroOpcoes | null>(null);

  const [motivoTrancamento, setMotivoTrancamento] = useState<string | null>(null);
  const [tentariaNovamente, setTentariaNovamente] = useState<string | null>(null);
  const [obstaculoReprovacao, setObstaculoReprovacao] = useState<string | null>(null);

  const [palavraPercepcao, setPalavraPercepcao] = useState('');
  const [semestre, setSemestre] = useState('');
  const [nota, setNota] = useState<number | null>(null);
  const [comentario, setComentario] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      stepAnim.setValue(1);
      return;
    }
    stepAnim.setValue(0);
    Animated.timing(stepAnim, {
      toValue: 1,
      duration: 280,
      easing: curva.saida,
      useNativeDriver: useNative,
    }).start();
  }, [etapa, visible, stepAnim, useNative, reducedMotion]);

  const dispararParticulas = useCallback(
    (tipo: ResultadoOpcao) => {
      if (reducedMotion) return;
      setParticulaTipo(tipo);
      particulaAnims.forEach((a) => a.setValue(0));
      const specs = PARTICULAS_RESULTADO[tipo];
      Animated.parallel(
        particulaAnims.map((anim, idx) =>
          Animated.timing(anim, {
            toValue: 1,
            duration: 950,
            delay: specs[idx]?.delay ?? 0,
            easing: curva.saida,
            useNativeDriver: useNative,
          }),
        ),
      ).start();
    },
    [particulaAnims, reducedMotion, useNative],
  );

  const selecionarResultado = (opcao: ResultadoOpcao) => {
    if (resultado === opcao) {
      setResultado(null);
      setParticulaTipo(null);
      return;
    }
    setResultado(opcao);
    dispararParticulas(opcao);
  };

  const irParaEtapa = useCallback(
    (destino: number) => {
      setDirecao(destino >= etapa ? 1 : -1);
      setEtapa(destino);
      setMaxEtapaVisitada((prev) => Math.max(prev, destino));
    },
    [etapa],
  );

  const resetarEFechar = useCallback(() => {
    setEtapa(1);
    setMaxEtapaVisitada(1);
    setMostrarAjuda(false);
    setParticulaTipo(null);
    setResultado(null);
    setEmojiIdx(null);
    setProvasCondizentes(null);
    setMaterialOnline(null);
    setChamada(null);
    setMonitoria(null);
    setMotivoTrancamento(null);
    setTentariaNovamente(null);
    setObstaculoReprovacao(null);
    setPalavraPercepcao('');
    setSemestre('');
    setNota(null);
    setComentario('');
    onClose();
  }, [onClose]);

  const finalizar = useCallback(
    (comDetalhes: boolean) => {
      const escolhido = emojiIdx !== null ? OPCOES_EMOJI[emojiIdx] : OPCOES_EMOJI[4];
      const premio = comDetalhes ? 40 : 25;
      setPontosGanhos(premio);

      const palavraFallback =
        resultado === 'tranquei'
          ? motivoTrancamento ?? undefined
          : resultado === 'reprovei'
            ? obstaculoReprovacao ?? undefined
            : undefined;

      onSubmit({
        resultado:
          resultado === 'reprovei' || resultado === 'tranquei' ? resultado : 'passei',
        emoji: escolhido.emoji,
        vibeBadge: escolhido.badge,
        provasCondizentes:
          provasCondizentes === true ? true : provasCondizentes === false ? false : null,
        materialOnline:
          materialOnline === true ? true : materialOnline === false ? false : null,
        chamada: chamada ?? 'nao_sei',
        monitoria: monitoria === true ? true : monitoria === false ? false : null,
        palavraPercepcao: comDetalhes
          ? palavraPercepcao.trim() || palavraFallback
          : palavraFallback,
        comentario: comDetalhes ? comentario.trim() : undefined,
        semestre: semestre.trim() || semestreAtual(),
        nota: nota ?? 5,
      });
      irParaEtapa(12);
    },
    [
      emojiIdx,
      onSubmit,
      resultado,
      motivoTrancamento,
      obstaculoReprovacao,
      provasCondizentes,
      materialOnline,
      chamada,
      monitoria,
      palavraPercepcao,
      comentario,
      semestre,
      nota,
      irParaEtapa,
    ],
  );

  const podeProsseguir = (() => {
    if (etapa === 1) return resultado !== null;
    if (etapa === 2) return semestre.trim().length > 0;
    if (etapa >= 9 && etapa <= 11) return true;

    if (resultado === 'tranquei') {
      if (etapa === 3) return motivoTrancamento !== null;
      if (etapa === 4) return emojiIdx !== null;
      if (etapa === 5) return materialOnline !== null;
      if (etapa === 6) return chamada !== null;
      if (etapa === 7) return tentariaNovamente !== null;
      return false;
    }

    if (resultado === 'reprovei') {
      if (etapa === 3) return emojiIdx !== null;
      if (etapa === 4) return obstaculoReprovacao !== null;
      if (etapa === 5) return provasCondizentes !== null;
      if (etapa === 6) return monitoria !== null;
      if (etapa === 7) return materialOnline !== null;
      return false;
    }

    if (etapa === 3) return emojiIdx !== null;
    if (etapa === 4) return provasCondizentes !== null;
    if (etapa === 5) return materialOnline !== null;
    if (etapa === 6) return chamada !== null;
    if (etapa === 7) return monitoria !== null;
    return false;
  })();

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toUpperCase();
      const digitando = tag === 'INPUT' || tag === 'TEXTAREA';

      if (e.key === 'Escape') {
        resetarEFechar();
        return;
      }

      if (digitando) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && podeProsseguir) {
          e.preventDefault();
          if (etapa === 11) {
            finalizar(true);
          } else if (etapa === 2 || (etapa >= 9 && etapa < 11)) {
            irParaEtapa(etapa + 1);
          }
        }
        return;
      }

      if (e.key === 'ArrowLeft' && etapa > 1 && etapa < 12) {
        e.preventDefault();
        irParaEtapa(etapa - 1);
      } else if ((e.key === 'ArrowRight' || e.key === 'Enter') && podeProsseguir) {
        e.preventDefault();
        if (etapa === 11) {
          finalizar(true);
        } else if (etapa < 8 || (etapa >= 9 && etapa < 11)) {
          irParaEtapa(etapa + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, etapa, podeProsseguir, irParaEtapa, finalizar, resetarEFechar]);

  const selecionarEmoji = (idx: number) => {
    if (emojiIdx === idx) {
      setEmojiIdx(null);
      return;
    }
    setEmojiIdx(idx);
    if (reducedMotion) {
      vibeBgAnim.setValue(1);
      return;
    }
    vibeBgAnim.setValue(0);
    Animated.spring(vibeBgAnim, {
      toValue: 1,
      friction: 6,
      tension: 90,
      useNativeDriver: useNative,
    }).start();
  };

  const totalEtapasTrilha = etapa >= 9 && etapa <= 11 ? 11 : 8;
  const mostrarContadorTotal = etapa > 1 && etapa < 12 && resultado !== null;

  const ehEtapaEmoji =
    (resultado === 'tranquei' && etapa === 4) ||
    (resultado !== 'tranquei' && etapa === 3);
  const vibeEscolhida = emojiIdx !== null ? OPCOES_EMOJI[emojiIdx] : null;
  const fundoCorpoEtapa = ehEtapaEmoji && vibeEscolhida ? vibeEscolhida.bg : '#FAF9F5';
  const ehTrilhaPadrao = resultado === 'passei' || resultado === 'cursando';

  return (
    <CircularRevealModal
      visible={visible}
      color={theme.colors.primary}
      patternColor="#08247A"
      contentMaxWidth={980}
      headerLabel="AVALIAÇÃO DA OFERTA"
      onClose={resetarEFechar}
    >
      <View
        style={[
          styles.janela,
          isMobile && styles.janelaMobile,
          { backgroundColor: fundoCorpoEtapa },
        ]}
      >
        <View style={styles.barraTitulo}>
          <View style={styles.barraTituloEsq}>
            <Text style={styles.barraTituloTexto}>Avaliação</Text>
            <View style={styles.codigoPill}>
              <Text style={styles.codigoPillTxt}>
                {etapa === 12
                  ? 'CONCLUÍDO'
                  : mostrarContadorTotal
                    ? `ETAPA ${etapa} DE ${totalEtapasTrilha}`
                    : `ETAPA ${etapa}`}{' '}
                • {codigoMateria}
              </Text>
            </View>
          </View>

          <View style={styles.barraBotoes}>
            <Pressable
              onPress={() => setMostrarAjuda((v) => !v)}
              style={({ pressed }) => [styles.janelaBtn, pressed && styles.btnPress]}
              accessibilityLabel="Ajuda e atalhos da avaliação"
            >
              <Text style={styles.janelaBtnTxt}>?</Text>
            </Pressable>
            <Pressable
              onPress={resetarEFechar}
              style={({ pressed }) => [styles.janelaBtn, pressed && styles.btnPress]}
              accessibilityLabel="Fechar avaliação"
            >
              <Text style={styles.janelaBtnTxt}>✕</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.progressoHeader}>
          <View style={styles.segmentosRow}>
            {Array.from({ length: etapa === 1 ? 8 : totalEtapasTrilha }).map((_, idx) => {
              const etapaAlvo = idx + 1;
              const cor = CORES_SEGMENTOS[idx % CORES_SEGMENTOS.length];
              const visitada = etapaAlvo <= maxEtapaVisitada && etapa !== 12 && etapaAlvo <= 8;
              const concluida = etapa === 12 || etapa > etapaAlvo;
              const atual = etapa !== 12 && etapa === etapaAlvo;
              return (
                <Pressable
                  key={idx}
                  disabled={!visitada}
                  onPress={() => visitada && irParaEtapa(etapaAlvo)}
                  accessibilityLabel={`Ir para etapa ${etapaAlvo}`}
                  style={[
                    styles.segmentoItem,
                    {
                      backgroundColor: concluida || atual ? cor : '#E5E7EB',
                      opacity: atual ? 1 : concluida ? 0.9 : 0.45,
                    },
                    visitada && styles.segmentoClicavel,
                  ]}
                />
              );
            })}
          </View>
        </View>

        {mostrarAjuda ? (
          <View style={styles.ajudaBanner}>
            <Text style={styles.ajudaTitulo}>Atalhos &amp; Dicas de Avaliação</Text>
            <Text style={styles.ajudaTxt}>
              • <Text style={styles.ajudaBold}>Desmarcar:</Text> clique novamente na opção
              selecionada para limpar sua escolha.
            </Text>
            <Text style={styles.ajudaTxt}>
              • <Text style={styles.ajudaBold}>Teclado:</Text> ← Volta • → / Enter Avança • Ctrl +
              Enter avança nos campos de texto • Esc Fecha.
            </Text>
            <Text style={styles.ajudaTxt}>
              • <Text style={styles.ajudaBold}>Trilhas:</Text> suas perguntas se adaptam ao seu
              desfecho ({nomeProfessor ? `com ${nomeProfessor}` : 'na disciplina'}).
            </Text>
          </View>
        ) : null}

        {ehEtapaEmoji && vibeEscolhida ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.vibeBurstLayer,
              {
                opacity: vibeBgAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.22],
                }),
                transform: [
                  {
                    scale: vibeBgAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.35, 1.1],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.vibeBurstEmoji}>{vibeEscolhida.emoji}</Text>
          </Animated.View>
        ) : null}

        <Animated.View
          style={[
            styles.corpo,
            {
              opacity: stepAnim,
              transform: [
                {
                  translateX: stepAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [reducedMotion ? 0 : direcao * 28, 0],
                  }),
                },
                {
                  scale: stepAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [reducedMotion ? 1 : 0.97, 1],
                  }),
                },
              ],
            },
          ]}
        >
          {/* ETAPA 1: Desfecho com partículas contextuais */}
          {etapa === 1 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={[styles.tituloGrande, isMobile && styles.tituloGrandeMobile]}>
                  Antes de tudo
                </Text>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'VOCÊ' },
                    { texto: 'PASSOU', destaque: true, cor: '#6EE7B7' },
                    { texto: 'NESSA MATÉRIA?' },
                  ]}
                />

                <View style={styles.opcoesComParticulas}>
                  <ParticulasEtapa1 tipo={particulaTipo} anims={particulaAnims} />
                  <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
                    <BotaoOpcao
                      label="PASSEI"
                      bg="#6EE7B7"
                      icone={<Trophy size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                      selecionado={resultado === 'passei'}
                      esmaecido={resultado !== null && resultado !== 'passei'}
                      grid2x2={!isMobile}
                      animIndex={0}
                      reducedMotion={reducedMotion}
                      onPress={() => selecionarResultado('passei')}
                    />
                    <BotaoOpcao
                      label="TRANQUEI"
                      bg="#FDE047"
                      icone={<Lock size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                      selecionado={resultado === 'tranquei'}
                      esmaecido={resultado !== null && resultado !== 'tranquei'}
                      grid2x2={!isMobile}
                      animIndex={1}
                      reducedMotion={reducedMotion}
                      onPress={() => selecionarResultado('tranquei')}
                    />
                    <BotaoOpcao
                      label="REPROVEI"
                      bg="#F4AAAA"
                      icone={<XCircle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                      selecionado={resultado === 'reprovei'}
                      esmaecido={resultado !== null && resultado !== 'reprovei'}
                      grid2x2={!isMobile}
                      animIndex={2}
                      reducedMotion={reducedMotion}
                      onPress={() => selecionarResultado('reprovei')}
                    />
                    <BotaoOpcao
                      label="AINDA CURSANDO"
                      bg="#E5E7EB"
                      icone={<Clock size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                      selecionado={resultado === 'cursando'}
                      esmaecido={resultado !== null && resultado !== 'cursando'}
                      grid2x2={!isMobile}
                      animIndex={3}
                      reducedMotion={reducedMotion}
                      onPress={() => selecionarResultado('cursando')}
                    />
                  </View>
                </View>

                {resultado !== null ? (
                  <Text style={styles.dicaDesmarcar}>
                    Clique novamente na opção marcada para desmarcar
                  </Text>
                ) : null}
              </View>

              <View style={styles.rodapeFixo}>
                <View style={styles.divisor} />
                <View style={styles.rodapeUnico}>
                  <BotaoNavegacao
                    label="PROSSEGUIR ›"
                    variant="primary"
                    disabled={!podeProsseguir}
                    onPress={() => irParaEtapa(2)}
                  />
                </View>
              </View>
            </View>
          )}

          {/* ETAPA 2: Semestre cursado */}
          {etapa === 2 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.subetapaTag}>SEMESTRE CURSADO • CTRL + ENTER AVANÇA</Text>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'EM QUAL' },
                    { texto: 'SEMESTRE', destaque: true, cor: '#FAE100' },
                    { texto: 'VOCÊ CURSOU?' },
                  ]}
                />

                <View style={styles.semestresPills}>
                  {SEMESTRES_SUGERIDOS.map((s, idx) => (
                    <BotaoOpcao
                      key={s}
                      label={s}
                      bg="#FEF08A"
                      selecionado={semestre === s}
                      esmaecido={semestre !== '' && semestre !== s}
                      compacto
                      animIndex={idx}
                      reducedMotion={reducedMotion}
                      onPress={() => setSemestre((prev) => (prev === s ? '' : s))}
                    />
                  ))}
                </View>

                <TextInput
                  value={semestre}
                  onChangeText={(txt) => setSemestre(formatarEntradaSemestre(txt))}
                  placeholder={`Ou digite outro (ex: ${semestreAtual()})`}
                  placeholderTextColor={theme.colors.gray}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={styles.inputSolo}
                />

                {semestre !== '' ? (
                  <Text style={styles.dicaDesmarcar}>
                    Clique novamente na opção marcada para desmarcar
                  </Text>
                ) : null}
              </View>

              <RodapeDuplo
                podeProsseguir={podeProsseguir}
                onVoltar={() => irParaEtapa(1)}
                onProsseguir={() => irParaEtapa(3)}
              />
            </View>
          )}

          {/* ================= TRILHA TRANQUEI ================= */}
          {resultado === 'tranquei' && etapa === 3 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'O QUE MAIS' },
                    { texto: 'MOTIVOU', destaque: true, cor: '#FDE047' },
                    { texto: 'VOCÊ A TRANCAR?' },
                  ]}
                />

                <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
                  <BotaoOpcao
                    label="DIDÁTICA CONFUSA"
                    bg="#FDE047"
                    icone={<Brain size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={motivoTrancamento === 'didática'}
                    esmaecido={motivoTrancamento !== null && motivoTrancamento !== 'didática'}
                    grid2x2={!isMobile}
                    animIndex={0}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setMotivoTrancamento((prev) => (prev === 'didática' ? null : 'didática'))
                    }
                  />
                  <BotaoOpcao
                    label="CARGA DE PROVAS / TRABALHOS"
                    bg="#F4AAAA"
                    icone={<Flame size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={motivoTrancamento === 'cargaPesada'}
                    esmaecido={motivoTrancamento !== null && motivoTrancamento !== 'cargaPesada'}
                    grid2x2={!isMobile}
                    animIndex={1}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setMotivoTrancamento((prev) =>
                        prev === 'cargaPesada' ? null : 'cargaPesada',
                      )
                    }
                  />
                  <BotaoOpcao
                    label="RISCO DE REPROVAÇÃO"
                    bg="#FDBA74"
                    icone={<AlertTriangle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={motivoTrancamento === 'riscoReprovar'}
                    esmaecido={motivoTrancamento !== null && motivoTrancamento !== 'riscoReprovar'}
                    grid2x2={!isMobile}
                    animIndex={2}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setMotivoTrancamento((prev) =>
                        prev === 'riscoReprovar' ? null : 'riscoReprovar',
                      )
                    }
                  />
                  <BotaoOpcao
                    label="CHOQUE / ROTINA PESSOAL"
                    bg="#E5E7EB"
                    icone={<CalendarClock size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={motivoTrancamento === 'rotina'}
                    esmaecido={motivoTrancamento !== null && motivoTrancamento !== 'rotina'}
                    grid2x2={!isMobile}
                    animIndex={3}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setMotivoTrancamento((prev) => (prev === 'rotina' ? null : 'rotina'))
                    }
                  />
                </View>

                {motivoTrancamento !== null ? (
                  <Text style={styles.dicaDesmarcar}>
                    Clique novamente na opção marcada para desmarcar
                  </Text>
                ) : null}
              </View>

              <RodapeDuplo
                podeProsseguir={podeProsseguir}
                onVoltar={() => irParaEtapa(2)}
                onProsseguir={() => irParaEtapa(4)}
              />
            </View>
          )}

          {resultado === 'tranquei' && etapa === 4 && (
            <BlocoEtapaEmoji
              emojiIdx={emojiIdx}
              vibeEscolhida={vibeEscolhida}
              isMobile={isMobile}
              onSelect={selecionarEmoji}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(3)}
              onProsseguir={() => irParaEtapa(5)}
            />
          )}

          {resultado === 'tranquei' && etapa === 5 && (
            <BlocoEtapaMaterial
              materialOnline={materialOnline}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setMaterialOnline((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(4)}
              onProsseguir={() => irParaEtapa(6)}
            />
          )}

          {resultado === 'tranquei' && etapa === 6 && (
            <BlocoEtapaChamada
              chamada={chamada}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setChamada((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(5)}
              onProsseguir={() => irParaEtapa(7)}
            />
          )}

          {resultado === 'tranquei' && etapa === 7 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'VOCÊ' },
                    { texto: 'TENTARIA CURSAR', destaque: true, cor: '#BFDBFE' },
                    { texto: 'NOVAMENTE COM ESTE DOCENTE?' },
                  ]}
                />

                <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
                  <BotaoOpcao
                    label="SIM, COM MAIS PREPARO"
                    bg="#6EE7B7"
                    icone={<RotateCcw size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={tentariaNovamente === 'sim'}
                    esmaecido={tentariaNovamente !== null && tentariaNovamente !== 'sim'}
                    grid2x2={!isMobile}
                    animIndex={0}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setTentariaNovamente((prev) => (prev === 'sim' ? null : 'sim'))
                    }
                  />
                  <BotaoOpcao
                    label="TALVEZ EM OUTRA TURMA"
                    bg="#FDE047"
                    icone={<Shuffle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={tentariaNovamente === 'talvez'}
                    esmaecido={tentariaNovamente !== null && tentariaNovamente !== 'talvez'}
                    grid2x2={!isMobile}
                    animIndex={1}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setTentariaNovamente((prev) => (prev === 'talvez' ? null : 'talvez'))
                    }
                  />
                  <BotaoOpcao
                    label="NÃO TENTARIA"
                    bg="#F4AAAA"
                    icone={<Ban size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={tentariaNovamente === 'nao'}
                    esmaecido={tentariaNovamente !== null && tentariaNovamente !== 'nao'}
                    grid2x2={!isMobile}
                    animIndex={2}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setTentariaNovamente((prev) => (prev === 'nao' ? null : 'nao'))
                    }
                  />
                  <BotaoOpcao
                    label="NÃO TENHO OPINIÃO"
                    bg="#E5E7EB"
                    icone={<HelpCircle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={tentariaNovamente === 'neutro'}
                    esmaecido={tentariaNovamente !== null && tentariaNovamente !== 'neutro'}
                    grid2x2={!isMobile}
                    animIndex={3}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setTentariaNovamente((prev) => (prev === 'neutro' ? null : 'neutro'))
                    }
                  />
                </View>

                {tentariaNovamente !== null ? (
                  <Text style={styles.dicaDesmarcar}>
                    Clique novamente na opção marcada para desmarcar
                  </Text>
                ) : null}
              </View>

              <RodapeDuplo
                podeProsseguir={podeProsseguir}
                onVoltar={() => irParaEtapa(6)}
                onProsseguir={() => irParaEtapa(8)}
              />
            </View>
          )}

          {/* ================= TRILHA REPROVEI ================= */}
          {resultado === 'reprovei' && etapa === 3 && (
            <BlocoEtapaEmoji
              emojiIdx={emojiIdx}
              vibeEscolhida={vibeEscolhida}
              isMobile={isMobile}
              onSelect={selecionarEmoji}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(2)}
              onProsseguir={() => irParaEtapa(4)}
            />
          )}

          {resultado === 'reprovei' && etapa === 4 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'QUAL FOI O' },
                    { texto: 'MAIOR OBSTÁCULO', destaque: true, cor: '#FCA5A5' },
                    { texto: 'PARA A APROVAÇÃO?' },
                  ]}
                />

                <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
                  <BotaoOpcao
                    label="PROVAS MUITO DIFÍCEIS"
                    bg="#F4AAAA"
                    icone={<Flame size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={obstaculoReprovacao === 'provasDificeis'}
                    esmaecido={
                      obstaculoReprovacao !== null && obstaculoReprovacao !== 'provasDificeis'
                    }
                    grid2x2={!isMobile}
                    animIndex={0}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setObstaculoReprovacao((prev) =>
                        prev === 'provasDificeis' ? null : 'provasDificeis',
                      )
                    }
                  />
                  <BotaoOpcao
                    label="CRITÉRIO DE CORREÇÃO"
                    bg="#FDBA74"
                    icone={
                      <SlidersHorizontal size={20} color={theme.colors.dark} strokeWidth={2.4} />
                    }
                    selecionado={obstaculoReprovacao === 'correcao'}
                    esmaecido={
                      obstaculoReprovacao !== null && obstaculoReprovacao !== 'correcao'
                    }
                    grid2x2={!isMobile}
                    animIndex={1}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setObstaculoReprovacao((prev) => (prev === 'correcao' ? null : 'correcao'))
                    }
                  />
                  <BotaoOpcao
                    label="POUCA BASE / PRÉ-REQUISITO"
                    bg="#FDE047"
                    icone={<BookOpen size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={obstaculoReprovacao === 'base'}
                    esmaecido={obstaculoReprovacao !== null && obstaculoReprovacao !== 'base'}
                    grid2x2={!isMobile}
                    animIndex={2}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setObstaculoReprovacao((prev) => (prev === 'base' ? null : 'base'))
                    }
                  />
                  <BotaoOpcao
                    label="FALTAS / OUTRO MOTIVO"
                    bg="#E5E7EB"
                    icone={<CalendarX size={20} color={theme.colors.dark} strokeWidth={2.4} />}
                    selecionado={obstaculoReprovacao === 'faltas'}
                    esmaecido={obstaculoReprovacao !== null && obstaculoReprovacao !== 'faltas'}
                    grid2x2={!isMobile}
                    animIndex={3}
                    reducedMotion={reducedMotion}
                    onPress={() =>
                      setObstaculoReprovacao((prev) => (prev === 'faltas' ? null : 'faltas'))
                    }
                  />
                </View>

                {obstaculoReprovacao !== null ? (
                  <Text style={styles.dicaDesmarcar}>
                    Clique novamente na opção marcada para desmarcar
                  </Text>
                ) : null}
              </View>

              <RodapeDuplo
                podeProsseguir={podeProsseguir}
                onVoltar={() => irParaEtapa(3)}
                onProsseguir={() => irParaEtapa(5)}
              />
            </View>
          )}

          {resultado === 'reprovei' && etapa === 5 && (
            <BlocoEtapaProvas
              provasCondizentes={provasCondizentes}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setProvasCondizentes((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(4)}
              onProsseguir={() => irParaEtapa(6)}
            />
          )}

          {resultado === 'reprovei' && etapa === 6 && (
            <BlocoEtapaMonitoria
              monitoria={monitoria}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setMonitoria((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(5)}
              onProsseguir={() => irParaEtapa(7)}
            />
          )}

          {resultado === 'reprovei' && etapa === 7 && (
            <BlocoEtapaMaterial
              materialOnline={materialOnline}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setMaterialOnline((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(6)}
              onProsseguir={() => irParaEtapa(8)}
            />
          )}

          {/* ================= TRILHA PASSEI / CURSANDO ================= */}
          {ehTrilhaPadrao && etapa === 3 && (
            <BlocoEtapaEmoji
              emojiIdx={emojiIdx}
              vibeEscolhida={vibeEscolhida}
              isMobile={isMobile}
              onSelect={selecionarEmoji}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(2)}
              onProsseguir={() => irParaEtapa(4)}
            />
          )}

          {ehTrilhaPadrao && etapa === 4 && (
            <BlocoEtapaProvas
              provasCondizentes={provasCondizentes}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setProvasCondizentes((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(3)}
              onProsseguir={() => irParaEtapa(5)}
            />
          )}

          {ehTrilhaPadrao && etapa === 5 && (
            <BlocoEtapaMaterial
              materialOnline={materialOnline}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setMaterialOnline((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(4)}
              onProsseguir={() => irParaEtapa(6)}
            />
          )}

          {ehTrilhaPadrao && etapa === 6 && (
            <BlocoEtapaChamada
              chamada={chamada}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setChamada((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(5)}
              onProsseguir={() => irParaEtapa(7)}
            />
          )}

          {ehTrilhaPadrao && etapa === 7 && (
            <BlocoEtapaMonitoria
              monitoria={monitoria}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onSelect={(v) => setMonitoria((prev) => (prev === v ? null : v))}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(6)}
              onProsseguir={() => irParaEtapa(8)}
            />
          )}

          {/* ETAPA 8: Quase lá */}
          {etapa === 8 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={[styles.tituloGrande, isMobile && styles.tituloGrandeMobile]}>
                  Quase lá!
                </Text>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'GOSTARIA DE' },
                    { texto: 'DETALHAR', destaque: true, cor: '#DDD6FE' },
                    { texto: 'MAIS SUA AVALIAÇÃO?' },
                  ]}
                />

                <View style={styles.escolhaFinalGrid}>
                  <Pressable
                    onPress={() => finalizar(false)}
                    style={({ pressed }) => [
                      styles.escolhaCard,
                      styles.escolhaCardAmarelo,
                      pressed && styles.btnPress,
                    ]}
                  >
                    <Text style={styles.escolhaCardTitulo}>FINALIZAR AGORA</Text>
                    <Text style={styles.escolhaCardSub}>Enviar respostas rápidas</Text>
                    <View style={styles.escolhaPremioPill}>
                      <Text style={styles.escolhaPremioTxt}>+25 UNBOOKINS</Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => irParaEtapa(9)}
                    style={({ pressed }) => [
                      styles.escolhaCard,
                      styles.escolhaCardVerde,
                      pressed && styles.btnPress,
                    ]}
                  >
                    <Text style={styles.escolhaCardTituloBranco}>DETALHAR AVALIAÇÃO</Text>
                    <Text style={styles.escolhaCardSubBranco}>
                      1 palavra, nota e relato
                    </Text>
                    <View style={styles.escolhaPremioPill}>
                      <Text style={styles.escolhaPremioTxt}>+40 UNBOOKINS</Text>
                    </View>
                  </Pressable>
                </View>
              </View>

              <View style={styles.rodapeFixo}>
                <View style={styles.divisor} />
                <View style={styles.rodapeUnico}>
                  <BotaoNavegacao
                    label="‹ VOLTAR"
                    variant="neutral"
                    onPress={() => irParaEtapa(7)}
                  />
                </View>
              </View>
            </View>
          )}

          {/* ETAPAS 9–11: Detalhamento */}
          {etapa === 9 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.subetapaTag}>DETALHAMENTO 1 DE 3 • CTRL + ENTER AVANÇA</Text>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'DEFINA EM' },
                    { texto: 'UMA PALAVRA', destaque: true, cor: '#FAE100' },
                    { texto: 'SUA PERCEPÇÃO' },
                  ]}
                />

                <TextInput
                  value={palavraPercepcao}
                  onChangeText={setPalavraPercepcao}
                  placeholder="Ex.: justa, didática, puxada, tranquila"
                  placeholderTextColor={theme.colors.gray}
                  style={styles.inputSolo}
                />
              </View>

              <RodapeDuplo
                podeProsseguir
                onVoltar={() => irParaEtapa(8)}
                onProsseguir={() => irParaEtapa(10)}
              />
            </View>
          )}

          {etapa === 10 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.subetapaTag}>DETALHAMENTO 2 DE 3</Text>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'QUAL' },
                    { texto: 'NOTA GERAL', destaque: true, cor: '#FAE100' },
                    { texto: 'VOCÊ DÁ PARA ESSA OFERTA?' },
                  ]}
                />

                <View style={styles.opcoesLinha}>
                  {[1, 2, 3, 4, 5].map((n, idx) => (
                    <BotaoOpcao
                      key={n}
                      label={`★ ${n}`}
                      bg="#FAE100"
                      selecionado={nota === n}
                      esmaecido={nota !== null && nota !== n}
                      compacto
                      animIndex={idx}
                      reducedMotion={reducedMotion}
                      onPress={() => setNota((prev) => (prev === n ? null : n))}
                    />
                  ))}
                </View>

                {nota !== null ? (
                  <Text style={styles.dicaDesmarcar}>
                    Clique novamente na opção marcada para desmarcar
                  </Text>
                ) : null}
              </View>

              <RodapeDuplo
                podeProsseguir
                onVoltar={() => irParaEtapa(9)}
                onProsseguir={() => irParaEtapa(11)}
              />
            </View>
          )}

          {etapa === 11 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.subetapaTag}>DETALHAMENTO 3 DE 3 • CTRL + ENTER ENVIA</Text>
                <PerguntaDestacada
                  isMobile={isMobile}
                  partes={[
                    { texto: 'CONTE COMO FOI SUA' },
                    { texto: 'EXPERIÊNCIA', destaque: true, cor: '#6EE7B7' },
                    { texto: 'EM SALA' },
                  ]}
                />

                <TextInput
                  value={comentario}
                  onChangeText={setComentario}
                  placeholder="Dicas de provas, listas, cobrança do professor..."
                  placeholderTextColor={theme.colors.gray}
                  multiline
                  style={styles.inputRelatoSolo}
                />
              </View>

              <RodapeDuplo
                podeProsseguir
                prosseguirLabel="ENVIAR AVALIAÇÃO ›"
                onVoltar={() => irParaEtapa(10)}
                onProsseguir={() => finalizar(true)}
              />
            </View>
          )}

          {/* ETAPA 12: Tela de agradecimento fiel à imagem de referência */}
          {etapa === 12 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <IlustracaoAgradecimento
                  visible={visible && etapa === 12}
                  reducedMotion={reducedMotion}
                />

                <Text style={styles.agradecimentoTitulo}>Obrigado pela avaliação!</Text>
                <Text style={styles.agradecimentoSub}>
                  Seu relato já foi contabilizado e vai ajudar os próximos estudantes da UnB a
                  escolherem melhor suas turmas.
                </Text>

                <View style={styles.recompensaSutilBadge}>
                  <Sparkles size={15} color="#065F46" strokeWidth={2.5} />
                  <Text style={styles.recompensaSutilTxt}>+{pontosGanhos} UnBookins</Text>
                </View>
              </View>

              <View style={styles.rodapeFixo}>
                <View style={styles.rodapeUnico}>
                  <BotaoNavegacao
                    label="CONCLUIR E VER RESULTADO →"
                    variant="secondary"
                    onPress={resetarEFechar}
                  />
                </View>
              </View>
            </View>
          )}
        </Animated.View>
      </View>
    </CircularRevealModal>
  );
}

function BlocoEtapaEmoji({
  emojiIdx,
  vibeEscolhida,
  isMobile,
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  emojiIdx: number | null;
  vibeEscolhida: (typeof OPCOES_EMOJI)[number] | null;
  isMobile: boolean;
  onSelect: (idx: number) => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <PerguntaDestacada
          isMobile={isMobile}
          partes={[
            { texto: 'ESCOLHA UM' },
            { texto: 'EMOJI', destaque: true, cor: '#DDD6FE' },
            { texto: 'PARA DEFINIR ESSA MATÉRIA' },
          ]}
        />

        <View style={styles.emojisGrid}>
          {OPCOES_EMOJI.map((item, idx) => (
            <BotaoEmoji
              key={item.badge}
              emoji={item.emoji}
              bg={item.bg}
              rot={item.rot}
              ativo={emojiIdx === idx}
              esmaecido={emojiIdx !== null && emojiIdx !== idx}
              onPress={() => onSelect(idx)}
            />
          ))}
        </View>
        <Text style={styles.emojiLegenda}>
          {vibeEscolhida
            ? `Vibe selecionada: ${vibeEscolhida.badge} (clique de novo para desmarcar)`
            : 'Passe o mouse e clique no emoji que melhor resume a disciplina'}
        </Text>
      </View>

      <RodapeDuplo
        podeProsseguir={podeProsseguir}
        onVoltar={onVoltar}
        onProsseguir={onProsseguir}
      />
    </View>
  );
}

function BlocoEtapaProvas({
  provasCondizentes,
  isMobile,
  reducedMotion,
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  provasCondizentes: RespostaQuatroOpcoes | null;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelect: (v: RespostaQuatroOpcoes) => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <PerguntaDestacada
          isMobile={isMobile}
          partes={[
            { texto: 'A COBRANÇA NAS PROVAS FOI' },
            { texto: 'CONDIZENTE', destaque: true, cor: '#6EE7B7' },
            { texto: 'COM O ENSINADO EM AULA?' },
          ]}
        />

        <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
          <BotaoOpcao
            label="SIM, CONDIZENTE"
            bg="#6EE7B7"
            icone={<CheckCircle2 size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={provasCondizentes === true}
            esmaecido={provasCondizentes !== null && provasCondizentes !== true}
            grid2x2={!isMobile}
            animIndex={0}
            reducedMotion={reducedMotion}
            onPress={() => onSelect(true)}
          />
          <BotaoOpcao
            label="PARCIALMENTE"
            bg="#FDE047"
            icone={<Scale size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={provasCondizentes === 'parcial'}
            esmaecido={provasCondizentes !== null && provasCondizentes !== 'parcial'}
            grid2x2={!isMobile}
            animIndex={1}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('parcial')}
          />
          <BotaoOpcao
            label="NÃO FOI CONDIZENTE"
            bg="#F4AAAA"
            icone={<XCircle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={provasCondizentes === false}
            esmaecido={provasCondizentes !== null && provasCondizentes !== false}
            grid2x2={!isMobile}
            animIndex={2}
            reducedMotion={reducedMotion}
            onPress={() => onSelect(false)}
          />
          <BotaoOpcao
            label="NÃO SEI / SEM PROVA"
            bg="#E5E7EB"
            icone={<HelpCircle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={provasCondizentes === 'nao_sei'}
            esmaecido={provasCondizentes !== null && provasCondizentes !== 'nao_sei'}
            grid2x2={!isMobile}
            animIndex={3}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('nao_sei')}
          />
        </View>

        {provasCondizentes !== null ? (
          <Text style={styles.dicaDesmarcar}>
            Clique novamente na opção marcada para desmarcar
          </Text>
        ) : null}
      </View>

      <RodapeDuplo
        podeProsseguir={podeProsseguir}
        onVoltar={onVoltar}
        onProsseguir={onProsseguir}
      />
    </View>
  );
}

function BlocoEtapaMaterial({
  materialOnline,
  isMobile,
  reducedMotion,
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  materialOnline: RespostaQuatroOpcoes | null;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelect: (v: RespostaQuatroOpcoes) => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <PerguntaDestacada
          isMobile={isMobile}
          partes={[
            { texto: 'O DOCENTE DISPONIBILIZA' },
            { texto: 'MATERIAL ONLINE', destaque: true, cor: '#BFDBFE' },
            { texto: 'NO APRENDER3 OU SIGAA?' },
          ]}
        />

        <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
          <BotaoOpcao
            label="SIM, COMPLETO"
            bg="#6EE7B7"
            icone={<FolderCheck size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={materialOnline === true}
            esmaecido={materialOnline !== null && materialOnline !== true}
            grid2x2={!isMobile}
            animIndex={0}
            reducedMotion={reducedMotion}
            onPress={() => onSelect(true)}
          />
          <BotaoOpcao
            label="APENAS PARCIAL"
            bg="#FDE047"
            icone={<FileText size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={materialOnline === 'parcial'}
            esmaecido={materialOnline !== null && materialOnline !== 'parcial'}
            grid2x2={!isMobile}
            animIndex={1}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('parcial')}
          />
          <BotaoOpcao
            label="NÃO DISPONIBILIZA"
            bg="#F4AAAA"
            icone={<FolderX size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={materialOnline === false}
            esmaecido={materialOnline !== null && materialOnline !== false}
            grid2x2={!isMobile}
            animIndex={2}
            reducedMotion={reducedMotion}
            onPress={() => onSelect(false)}
          />
          <BotaoOpcao
            label="NÃO SEI / NÃO USEI"
            bg="#E5E7EB"
            icone={<HelpCircle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={materialOnline === 'nao_sei'}
            esmaecido={materialOnline !== null && materialOnline !== 'nao_sei'}
            grid2x2={!isMobile}
            animIndex={3}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('nao_sei')}
          />
        </View>

        {materialOnline !== null ? (
          <Text style={styles.dicaDesmarcar}>
            Clique novamente na opção marcada para desmarcar
          </Text>
        ) : null}
      </View>

      <RodapeDuplo
        podeProsseguir={podeProsseguir}
        onVoltar={onVoltar}
        onProsseguir={onProsseguir}
      />
    </View>
  );
}

function BlocoEtapaChamada({
  chamada,
  isMobile,
  reducedMotion,
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  chamada: ChamadaStatus | null;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelect: (v: ChamadaStatus) => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <PerguntaDestacada
          isMobile={isMobile}
          partes={[
            { texto: 'O PROFESSOR REALIZA' },
            { texto: 'CHAMADA OBRIGATÓRIA', destaque: true, cor: '#FCA5A5' },
            { texto: 'EM SALA?' },
          ]}
        />

        <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
          <BotaoOpcao
            label="SIM, PASSA"
            bg="#6EE7B7"
            icone={<ClipboardCheck size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={chamada === 'sim'}
            esmaecido={chamada !== null && chamada !== 'sim'}
            grid2x2={!isMobile}
            animIndex={0}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('sim')}
          />
          <BotaoOpcao
            label="DESCONSIDERA"
            bg="#FDE047"
            icone={<ClipboardMinus size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={chamada === 'desconsidera'}
            esmaecido={chamada !== null && chamada !== 'desconsidera'}
            grid2x2={!isMobile}
            animIndex={1}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('desconsidera')}
          />
          <BotaoOpcao
            label="NÃO PASSA"
            bg="#F4AAAA"
            icone={<ClipboardX size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={chamada === 'nao'}
            esmaecido={chamada !== null && chamada !== 'nao'}
            grid2x2={!isMobile}
            animIndex={2}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('nao')}
          />
          <BotaoOpcao
            label="NÃO SEI"
            bg="#E5E7EB"
            icone={<HelpCircle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={chamada === 'nao_sei'}
            esmaecido={chamada !== null && chamada !== 'nao_sei'}
            grid2x2={!isMobile}
            animIndex={3}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('nao_sei')}
          />
        </View>

        {chamada !== null ? (
          <Text style={styles.dicaDesmarcar}>
            Clique novamente na opção marcada para desmarcar
          </Text>
        ) : null}
      </View>

      <RodapeDuplo
        podeProsseguir={podeProsseguir}
        onVoltar={onVoltar}
        onProsseguir={onProsseguir}
      />
    </View>
  );
}

function BlocoEtapaMonitoria({
  monitoria,
  isMobile,
  reducedMotion,
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  monitoria: RespostaQuatroOpcoes | null;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelect: (v: RespostaQuatroOpcoes) => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <PerguntaDestacada
          isMobile={isMobile}
          partes={[
            { texto: 'TEM' },
            { texto: 'MONITORIA ATIVA', destaque: true, cor: '#FDE047' },
            { texto: 'PARA ESSA DISCIPLINA?' },
          ]}
        />

        <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
          <BotaoOpcao
            label="SIM, MUITO ATIVA"
            bg="#6EE7B7"
            icone={<Users size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={monitoria === true}
            esmaecido={monitoria !== null && monitoria !== true}
            grid2x2={!isMobile}
            animIndex={0}
            reducedMotion={reducedMotion}
            onPress={() => onSelect(true)}
          />
          <BotaoOpcao
            label="EVENTUAL / POUCA"
            bg="#FDE047"
            icone={<UserCheck size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={monitoria === 'parcial'}
            esmaecido={monitoria !== null && monitoria !== 'parcial'}
            grid2x2={!isMobile}
            animIndex={1}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('parcial')}
          />
          <BotaoOpcao
            label="NÃO TEM MONITORIA"
            bg="#F4AAAA"
            icone={<UserX size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={monitoria === false}
            esmaecido={monitoria !== null && monitoria !== false}
            grid2x2={!isMobile}
            animIndex={2}
            reducedMotion={reducedMotion}
            onPress={() => onSelect(false)}
          />
          <BotaoOpcao
            label="NÃO SEI / NÃO PRECISEI"
            bg="#E5E7EB"
            icone={<HelpCircle size={20} color={theme.colors.dark} strokeWidth={2.4} />}
            selecionado={monitoria === 'nao_sei'}
            esmaecido={monitoria !== null && monitoria !== 'nao_sei'}
            grid2x2={!isMobile}
            animIndex={3}
            reducedMotion={reducedMotion}
            onPress={() => onSelect('nao_sei')}
          />
        </View>

        {monitoria !== null ? (
          <Text style={styles.dicaDesmarcar}>
            Clique novamente na opção marcada para desmarcar
          </Text>
        ) : null}
      </View>

      <RodapeDuplo
        podeProsseguir={podeProsseguir}
        onVoltar={onVoltar}
        onProsseguir={onProsseguir}
      />
    </View>
  );
}

function BotaoOpcao({
  label,
  bg,
  icone,
  selecionado,
  esmaecido = false,
  compacto = false,
  grid2x2 = false,
  animIndex = 0,
  reducedMotion = false,
  onPress,
}: {
  label: string;
  bg: string;
  icone?: React.ReactNode;
  selecionado: boolean;
  esmaecido?: boolean;
  compacto?: boolean;
  grid2x2?: boolean;
  animIndex?: number;
  reducedMotion?: boolean;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);
  const [entrada] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      entrada.setValue(1);
      return;
    }
    Animated.timing(entrada, {
      toValue: 1,
      duration: 260,
      delay: animIndex * 55,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [animIndex, entrada, reducedMotion]);

  return (
    <Animated.View
      style={[
        grid2x2 ? styles.btnOpcaoWrapGrid : compacto ? styles.btnOpcaoWrapCompacto : styles.btnOpcaoWrapFlex,
        {
          opacity: entrada,
          transform: [
            {
              translateY: entrada.interpolate({
                inputRange: [0, 1],
                outputRange: [reducedMotion ? 0 : 14, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        onPress={onPress}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        accessibilityRole="button"
        accessibilityState={{ selected: selecionado }}
        style={({ pressed }) => [
          styles.btnOpcao,
          compacto && styles.btnOpcaoCompacto,
          grid2x2 && styles.btnOpcaoGrid2x2,
          { backgroundColor: bg },
          esmaecido && !hover && styles.btnEsmaecido,
          hover && !selecionado && styles.btnHover,
          selecionado && styles.btnSelecionado,
          selecionado && activeRingShadowWeb,
          pressed && styles.btnPress,
        ]}
      >
        {selecionado ? (
          <View style={styles.checkBadgeCanto}>
            <Check size={14} color={theme.colors.white} strokeWidth={3.2} />
          </View>
        ) : null}

        {icone ? <View style={styles.opcaoIconBadge}>{icone}</View> : null}
        <Text style={[styles.btnOpcaoTxt, icone ? styles.btnOpcaoTxtComIcone : null]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function BotaoEmoji({
  emoji,
  bg,
  rot,
  ativo,
  esmaecido = false,
  onPress,
}: {
  emoji: string;
  bg: string;
  rot: string;
  ativo: boolean;
  esmaecido?: boolean;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      style={({ pressed }) => [
        styles.emojiSquare,
        { backgroundColor: bg },
        esmaecido && !hover && styles.btnEsmaecido,
        hover && styles.emojiSquareHover,
        ativo && styles.emojiSquareAtivo,
        ativo && activeRingShadowWeb,
        pressed && styles.btnPress,
      ]}
    >
      {ativo ? (
        <View style={styles.checkBadgeCanto}>
          <Check size={13} color={theme.colors.white} strokeWidth={3.2} />
        </View>
      ) : null}
      <View
        style={[
          styles.emojiChar,
          hover &&
            ({
              transform: [{ translateY: -16 }, { scale: 1.42 }, { rotate: rot }],
            } as object),
          ativo &&
            !hover &&
            ({
              transform: [{ translateY: -8 }, { scale: 1.2 }],
            } as object),
        ]}
      >
        <AnimatedEmoji emoji={emoji} size={46} />
      </View>
    </Pressable>
  );
}

function BotaoNavegacao({
  label,
  variant,
  disabled = false,
  onPress,
}: {
  label: string;
  variant: 'primary' | 'secondary' | 'neutral';
  disabled?: boolean;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);

  const bgStyle =
    variant === 'primary'
      ? styles.navPrimary
      : variant === 'secondary'
        ? styles.navSecondary
        : styles.navNeutral;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={({ pressed }) => [
        styles.navBtnBase,
        bgStyle,
        disabled && styles.navDisabled,
        !disabled && hover && styles.btnHover,
        !disabled && pressed && styles.btnPress,
      ]}
    >
      <Text style={[styles.navBtnTxt, variant === 'neutral' && styles.navBtnTxtEscuro]}>
        {label}
      </Text>
    </Pressable>
  );
}

function RodapeDuplo({
  podeProsseguir,
  prosseguirLabel = 'PROSSEGUIR ›',
  onVoltar,
  onProsseguir,
}: {
  podeProsseguir: boolean;
  prosseguirLabel?: string;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.rodapeFixo}>
      <View style={styles.divisor} />
      <View style={styles.rodapeDuplo}>
        <BotaoNavegacao label="‹ VOLTAR" variant="neutral" onPress={onVoltar} />
        <BotaoNavegacao
          label={prosseguirLabel}
          variant="primary"
          disabled={!podeProsseguir}
          onPress={onProsseguir}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  janela: {
    width: '100%',
    height: 700,
    alignSelf: 'center',
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    ...sombra(8),
  },
  janelaMobile: {
    height: 'auto',
    minHeight: 580,
  },
  barraTitulo: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  barraTituloEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  barraTituloTexto: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.white,
  },
  codigoPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  codigoPillTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.white,
  },
  barraBotoes: {
    flexDirection: 'row',
    gap: 8,
  },
  janelaBtn: {
    width: 34,
    height: 34,
    backgroundColor: '#E5E7EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  janelaBtnTxt: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  progressoHeader: {
    paddingHorizontal: 24,
    paddingTop: 14,
    zIndex: 4,
  },
  segmentosRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segmentoItem: {
    flex: 1,
    height: 10,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  segmentoClicavel: {
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  ajudaBanner: {
    marginHorizontal: 24,
    marginTop: 10,
    backgroundColor: '#FEF9C3',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 5,
    zIndex: 5,
  },
  ajudaTitulo: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  ajudaTxt: {
    fontSize: 12.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    lineHeight: 18,
  },
  ajudaBold: {
    fontWeight: '900',
    color: theme.colors.dark,
  },
  vibeBurstLayer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  vibeBurstEmoji: {
    fontSize: 220,
  },
  corpo: {
    flex: 1,
    paddingHorizontal: 36,
    paddingVertical: 22,
    zIndex: 3,
  },
  etapaLayout: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 18,
  },
  etapaCentro: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  subetapaTag: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.primary,
    letterSpacing: 0.9,
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  tituloGrande: {
    fontSize: 38,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  tituloGrandeMobile: {
    fontSize: 30,
  },
  perguntaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    maxWidth: 680,
  },
  perguntaTxt: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
    lineHeight: 33,
  },
  perguntaTxtMobile: {
    fontSize: 20,
    lineHeight: 28,
  },
  palavraMarcada: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 2,
    transform: [{ rotate: '-1deg' }],
    ...sombra(2),
  },
  palavraMarcadaTxt: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 30,
  },
  opcoesComParticulas: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  particulasOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  particulaItem: {
    position: 'absolute',
  },
  particulaEmoji: {
    fontSize: 28,
  },
  opcoesLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    width: '100%',
  },
  grid2x2: {
    width: '100%',
    maxWidth: 680,
    ...(Platform.OS === 'web'
      ? ({
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '16px',
        } as object)
      : {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 14,
        }),
  },
  grid2x2Mobile: {
    ...(Platform.OS === 'web'
      ? ({
          gridTemplateColumns: '1fr',
        } as object)
      : {}),
  },
  semestresPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  btnOpcaoWrapGrid: {
    width: '100%',
  },
  btnOpcaoWrapCompacto: {
    flexGrow: 0,
  },
  btnOpcaoWrapFlex: {
    flex: 1,
    minWidth: 140,
  },
  btnOpcao: {
    minWidth: 140,
    minHeight: 68,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    position: 'relative',
    opacity: 0.88,
    ...sombra(3),
    ...transitionOpcaoStyle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  btnOpcaoCompacto: {
    minWidth: 104,
    minHeight: 54,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  btnOpcaoGrid2x2: {
    width: '100%',
    minWidth: 0,
    justifyContent: 'flex-start',
  },
  btnEsmaecido: {
    opacity: 0.56,
  },
  btnHover: {
    opacity: 1,
    transform: [{ translateY: -3 }],
    ...sombra(5),
  },
  btnSelecionado: {
    opacity: 1,
    borderWidth: 3.5,
    borderColor: theme.colors.dark,
    transform: [{ translateY: -4 }, { scale: 1.02 }],
    zIndex: 8,
    ...sombra(6),
  },
  btnPress: {
    transform: [{ scale: 0.97 }],
  },
  opcaoIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadgeCanto: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#1349EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 12,
  },
  btnOpcaoTxt: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  btnOpcaoTxtComIcone: {
    flex: 1,
    textAlign: 'left',
  },
  dicaDesmarcar: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.gray,
    textAlign: 'center',
  },
  emojisGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 12,
  },
  emojiSquare: {
    width: 84,
    height: 84,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    position: 'relative',
    opacity: 0.85,
    ...sombra(3),
    ...transitionOpcaoStyle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  emojiSquareHover: {
    opacity: 1,
    zIndex: 15,
    ...sombra(5),
  },
  emojiSquareAtivo: {
    opacity: 1,
    borderWidth: 3.5,
    zIndex: 12,
    transform: [{ translateY: -4 }, { scale: 1.04 }],
    ...sombra(6),
  },
  emojiChar: {
    fontSize: 40,
    ...transitionOpcaoStyle,
  },
  emojiLegenda: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  escolhaFinalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    width: '100%',
    maxWidth: 680,
  },
  escolhaCard: {
    flex: 1,
    minWidth: 240,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 22,
    gap: 8,
    alignItems: 'center',
    ...sombra(4),
    ...transitionOpcaoStyle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  escolhaCardAmarelo: {
    backgroundColor: '#FDE047',
  },
  escolhaCardVerde: {
    backgroundColor: theme.colors.secondary,
  },
  escolhaCardTitulo: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  escolhaCardTituloBranco: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.white,
  },
  escolhaCardSub: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
  },
  escolhaCardSubBranco: {
    fontSize: 13.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
  },
  escolhaPremioPill: {
    marginTop: 4,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  escolhaPremioTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  inputSolo: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  inputRelatoSolo: {
    width: '100%',
    maxWidth: 680,
    height: 170,
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 17,
    lineHeight: 26,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  rodapeFixo: {
    width: '100%',
    gap: 14,
  },
  divisor: {
    width: '100%',
    height: 1.5,
    backgroundColor: 'rgba(31, 31, 31, 0.16)',
  },
  rodapeUnico: {
    flexDirection: 'row',
    width: '100%',
  },
  rodapeDuplo: {
    flexDirection: 'row',
    gap: 14,
    width: '100%',
  },
  navBtnBase: {
    flex: 1,
    height: 54,
    paddingHorizontal: 22,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(3),
    ...transitionOpcaoStyle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  navPrimary: {
    backgroundColor: theme.colors.primary,
  },
  navSecondary: {
    backgroundColor: theme.colors.secondary,
  },
  navNeutral: {
    backgroundColor: '#D1D5DB',
  },
  navDisabled: {
    opacity: 0.4,
    ...(Platform.OS === 'web' ? ({ cursor: 'not-allowed' } as object) : {}),
  },
  navBtnTxt: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.white,
  },
  navBtnTxtEscuro: {
    color: theme.colors.dark,
  },
  agradecimentoStage: {
    width: 320,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  orbitItem: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCirculoVerde: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: '#00BA7C',
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(4),
  },
  agradecimentoTitulo: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  agradecimentoSub: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 500,
  },
  recompensaSutilBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: '#059669',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  recompensaSutilTxt: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#065F46',
  },
});
