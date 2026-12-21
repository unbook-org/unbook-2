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
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { AnimatedEmoji } from '../../../components/AnimatedEmoji';
import { CircularRevealModal } from '../../../components/CircularRevealModal';
import { theme } from '../../../constants/theme';
import { semestreAtual } from '../../../utils/horario';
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

const SEMESTRES_SUGERIDOS = ['2026.2', '2026.1', '2025.2', '2025.1', '2024.2'];

const MOEDAS_VETORES = [
  { dx: -170, dy: -165, rot: '-220deg', delay: 0 },
  { dx: -115, dy: -200, rot: '180deg', delay: 50 },
  { dx: -55, dy: -215, rot: '-160deg', delay: 90 },
  { dx: 15, dy: -225, rot: '240deg', delay: 30 },
  { dx: 85, dy: -205, rot: '-190deg', delay: 70 },
  { dx: 145, dy: -175, rot: '210deg', delay: 110 },
  { dx: -195, dy: -90, rot: '150deg', delay: 60 },
  { dx: 185, dy: -95, rot: '-150deg', delay: 80 },
  { dx: -135, dy: 95, rot: '190deg', delay: 120 },
  { dx: 135, dy: 90, rot: '-210deg', delay: 100 },
];

function MoedaUnbookinIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      <Circle cx="22" cy="22" r="20" fill="#FAE100" stroke="#1F1F1F" strokeWidth="2.5" />
      <Circle cx="22" cy="22" r="14.5" fill="#FDE047" stroke="#1F1F1F" strokeWidth="1.5" />
      <SvgText
        x="22"
        y="27"
        textAnchor="middle"
        fontSize="16"
        fontWeight="900"
        fill="#1F1F1F"
      >
        U$
      </SvgText>
    </Svg>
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
  const useNative = Platform.OS !== 'web';

  const [etapa, setEtapa] = useState(1);
  const [maxEtapaVisitada, setMaxEtapaVisitada] = useState(1);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const [stepAnim] = useState(() => new Animated.Value(1));
  const [vibeBgAnim] = useState(() => new Animated.Value(0));
  const [coinAnims] = useState(() => MOEDAS_VETORES.map(() => new Animated.Value(0)));
  const [mostrarAjuda, setMostrarAjuda] = useState(false);
  const [pontosGanhos, setPontosGanhos] = useState(25);

  // Respostas comuns e por trilha
  const [resultado, setResultado] = useState<ResultadoCursado | null>(null);
  const [emojiIdx, setEmojiIdx] = useState<number | null>(null);
  const [provasCondizentes, setProvasCondizentes] = useState<boolean | 'nao_sei' | null>(null);
  const [materialOnline, setMaterialOnline] = useState<boolean | 'nao_sei' | null>(null);
  const [chamada, setChamada] = useState<ChamadaStatus | null>(null);
  const [monitoria, setMonitoria] = useState<boolean | 'nao_sei' | null>(null);

  // Perguntas específicas de Trancamento / Reprovação
  const [motivoTrancamento, setMotivoTrancamento] = useState<string | null>(null);
  const [tentariaNovamente, setTentariaNovamente] = useState<string | null>(null);
  const [obstaculoReprovacao, setObstaculoReprovacao] = useState<string | null>(null);

  // Campos de detalhamento (1 por etapa)
  const [palavraPercepcao, setPalavraPercepcao] = useState('');
  const [semestre, setSemestre] = useState('');
  const [nota, setNota] = useState<number | null>(null);
  const [comentario, setComentario] = useState('');

  useEffect(() => {
    if (!visible) return;
    stepAnim.setValue(0);
    Animated.timing(stepAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: useNative,
    }).start();
  }, [etapa, visible, stepAnim, useNative]);

  // Animação de moedas saindo na conclusão (etapa 12)
  useEffect(() => {
    if (!visible || etapa !== 12) return;
    coinAnims.forEach((a) => a.setValue(0));
    Animated.parallel(
      coinAnims.map((anim, idx) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 1150,
          delay: MOEDAS_VETORES[idx].delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
      ),
    ).start();
  }, [etapa, visible, coinAnims, useNative]);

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
      const escolhido =
        emojiIdx !== null ? OPCOES_EMOJI[emojiIdx] : OPCOES_EMOJI[4];
      const premio = comDetalhes ? 40 : 25;
      setPontosGanhos(premio);

      // Se trancou ou reprovou e não preencheu palavra-chave, aproveita o contexto da trilha
      const palavraFallback =
        resultado === 'tranquei'
          ? motivoTrancamento ?? undefined
          : resultado === 'reprovei'
            ? obstaculoReprovacao ?? undefined
            : undefined;

      onSubmit({
        resultado: resultado ?? 'passei',
        emoji: escolhido.emoji,
        vibeBadge: escolhido.badge,
        provasCondizentes: provasCondizentes === 'nao_sei' ? null : provasCondizentes,
        materialOnline: materialOnline === 'nao_sei' ? null : materialOnline,
        chamada: chamada ?? 'nao_sei',
        monitoria: monitoria === 'nao_sei' ? null : monitoria,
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

  // Validação por etapa considerando a trilha escolhida
  const podeProsseguir = (() => {
    if (etapa === 1) return resultado !== null && semestre.trim().length > 0;
    if (etapa >= 8 && etapa <= 11) return true;

    if (resultado === 'tranquei') {
      if (etapa === 2) return motivoTrancamento !== null;
      if (etapa === 3) return emojiIdx !== null;
      if (etapa === 4) return materialOnline !== null;
      if (etapa === 5) return chamada !== null;
      if (etapa === 6) return tentariaNovamente !== null;
      return false;
    }

    if (resultado === 'reprovei') {
      if (etapa === 2) return emojiIdx !== null;
      if (etapa === 3) return obstaculoReprovacao !== null;
      if (etapa === 4) return provasCondizentes !== null;
      if (etapa === 5) return monitoria !== null;
      if (etapa === 6) return materialOnline !== null;
      return false;
    }

    // Trilha padrão: PASSEI
    if (etapa === 2) return emojiIdx !== null;
    if (etapa === 3) return provasCondizentes !== null;
    if (etapa === 4) return materialOnline !== null;
    if (etapa === 5) return chamada !== null;
    if (etapa === 6) return monitoria !== null;
    return false;
  })();

  // Navegação pelo teclado: ←, →, Enter (fora de inputs) e Ctrl+Enter (dentro de inputs)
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
          } else if (etapa >= 8 && etapa < 11) {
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
        } else if (etapa < 7 || (etapa >= 8 && etapa < 11)) {
          irParaEtapa(etapa + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, etapa, podeProsseguir, irParaEtapa, finalizar, resetarEFechar]);

  const selecionarEmoji = (idx: number) => {
    setEmojiIdx(idx);
    vibeBgAnim.setValue(0);
    Animated.spring(vibeBgAnim, {
      toValue: 1,
      friction: 6,
      tension: 90,
      useNativeDriver: useNative,
    }).start();
  };

  // Número de etapas exibido somente após a Etapa 1 (quando a trilha é definida)
  const totalEtapasTrilha = etapa >= 8 && etapa <= 11 ? 11 : 7;
  const mostrarContadorTotal = etapa > 1 && etapa < 12 && resultado !== null;

  const ehEtapaEmoji =
    (resultado === 'tranquei' && etapa === 3) ||
    (resultado !== 'tranquei' && etapa === 2);
  const vibeEscolhida = emojiIdx !== null ? OPCOES_EMOJI[emojiIdx] : null;
  const fundoCorpoEtapa = ehEtapaEmoji && vibeEscolhida ? vibeEscolhida.bg : '#FAF9F5';

  return (
    <CircularRevealModal
      visible={visible}
      color={theme.colors.primary}
      patternColor="#08247A"
      contentMaxWidth={920}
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
        {/* Barra de título azul padrão */}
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

        {/* Barra de progresso clicável (aparece com número exato após escolher o resultado) */}
        <View style={styles.progressoHeader}>
          <View style={styles.segmentosRow}>
            {Array.from({ length: etapa === 1 ? 7 : totalEtapasTrilha }).map((_, idx) => {
              const etapaAlvo = idx + 1;
              const cor = CORES_SEGMENTOS[idx % CORES_SEGMENTOS.length];
              const visitada = etapaAlvo <= maxEtapaVisitada && etapa !== 12 && etapaAlvo <= 7;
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

        {/* Menu de Ajuda: atalhos de teclado + dicas de cada método */}
        {mostrarAjuda ? (
          <View style={styles.ajudaBanner}>
            <Text style={styles.ajudaTitulo}>Atalhos &amp; Dicas de Avaliação</Text>
            <Text style={styles.ajudaTxt}>
              • <Text style={styles.ajudaBold}>Teclado:</Text> ← Volta • → / Enter Avança • Ctrl +
              Enter avança nos campos de texto • Esc Fecha.
            </Text>
            <Text style={styles.ajudaTxt}>
              • <Text style={styles.ajudaBold}>Progresso:</Text> clique nos blocos coloridos acima
              para voltar rapidamente a etapas anteriores.
            </Text>
            <Text style={styles.ajudaTxt}>
              • <Text style={styles.ajudaBold}>Trilhas:</Text> suas perguntas se adaptam ao seu
              desfecho ({nomeProfessor ? `com ${nomeProfessor}` : 'na disciplina'}): Aprovação,
              Trancamento ou Reprovação.
            </Text>
          </View>
        ) : null}

        {/* Explosão animada do emoji escolhido preenchendo a section */}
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

        {/* Conteúdo animado com altura fixa */}
        <Animated.View
          style={[
            styles.corpo,
            {
              opacity: stepAnim,
              transform: [
                {
                  translateX: stepAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [direcao * 22, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {/* ETAPA 1: Desfecho */}
          {etapa === 1 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.tituloGrande}>Antes de tudo</Text>
                <Text style={styles.pergunta}>
                  VOCÊ <Text style={styles.perguntaDestaque}>PASSOU</Text> NESSA MATÉRIA?
                </Text>

                <View style={styles.opcoesLinha}>
                  <BotaoOpcao
                    label="REPROVEI"
                    bg="#F4AAAA"
                    selecionado={resultado === 'reprovei'}
                    onPress={() => setResultado('reprovei')}
                  />
                  <BotaoOpcao
                    label="TRANQUEI"
                    bg="#FDE047"
                    selecionado={resultado === 'tranquei'}
                    onPress={() => setResultado('tranquei')}
                  />
                  <BotaoOpcao
                    label="PASSEI"
                    bg="#6EE7B7"
                    selecionado={resultado === 'passei'}
                    onPress={() => setResultado('passei')}
                  />
                </View>

                <View style={{ marginTop: 18, alignItems: 'center', gap: 10, width: '100%' }}>
                  <Text style={styles.pergunta}>
                    EM QUAL <Text style={styles.perguntaDestaque}>SEMESTRE</Text> VOCÊ CURSOU?
                  </Text>
                  <View style={styles.semestresPills}>
                    {SEMESTRES_SUGERIDOS.map((s) => (
                      <BotaoOpcao
                        key={s}
                        label={s}
                        bg="#FEF08A"
                        selecionado={semestre === s}
                        compacto
                        onPress={() => setSemestre(s)}
                      />
                    ))}
                  </View>
                </View>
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

          {/* ================= TRILHA TRANQUEI ================= */}
          {resultado === 'tranquei' && etapa === 2 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.pergunta}>
                  O QUE MAIS <Text style={styles.perguntaDestaque}>MOTIVOU</Text> VOCÊ A TRANCAR?
                </Text>

                <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
                  <BotaoOpcao
                    label="DIDÁTICA CONFUSA"
                    bg="#FDE047"
                    selecionado={motivoTrancamento === 'didática'}
                    grid2x2={!isMobile}
                    onPress={() => setMotivoTrancamento('didática')}
                  />
                  <BotaoOpcao
                    label="CARGA DE PROVAS / TRABALHOS"
                    bg="#F4AAAA"
                    selecionado={motivoTrancamento === 'cargaPesada'}
                    grid2x2={!isMobile}
                    onPress={() => setMotivoTrancamento('cargaPesada')}
                  />
                  <BotaoOpcao
                    label="CHOQUE / ROTINA PESSOAL"
                    bg="#E5E7EB"
                    selecionado={motivoTrancamento === 'rotina'}
                    grid2x2={!isMobile}
                    onPress={() => setMotivoTrancamento('rotina')}
                  />
                  <BotaoOpcao
                    label="RISCO DE REPROVAÇÃO"
                    bg="#FDBA74"
                    selecionado={motivoTrancamento === 'riscoReprovar'}
                    grid2x2={!isMobile}
                    onPress={() => setMotivoTrancamento('riscoReprovar')}
                  />
                </View>
              </View>

              <RodapeDuplo
                podeProsseguir={podeProsseguir}
                onVoltar={() => irParaEtapa(1)}
                onProsseguir={() => irParaEtapa(3)}
              />
            </View>
          )}

          {resultado === 'tranquei' && etapa === 3 && (
            <BlocoEtapaEmoji
              emojiIdx={emojiIdx}
              vibeEscolhida={vibeEscolhida}
              onSelect={selecionarEmoji}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(2)}
              onProsseguir={() => irParaEtapa(4)}
            />
          )}

          {resultado === 'tranquei' && etapa === 4 && (
            <BlocoEtapaMaterial
              materialOnline={materialOnline}
              onSelect={setMaterialOnline}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(3)}
              onProsseguir={() => irParaEtapa(5)}
            />
          )}

          {resultado === 'tranquei' && etapa === 5 && (
            <BlocoEtapaChamada
              chamada={chamada}
              isMobile={isMobile}
              onSelect={setChamada}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(4)}
              onProsseguir={() => irParaEtapa(6)}
            />
          )}

          {resultado === 'tranquei' && etapa === 6 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.pergunta}>
                  VOCÊ <Text style={styles.perguntaDestaque}>TENTARIA CURSAR</Text> NOVAMENTE COM
                  ESTE DOCENTE?
                </Text>

                <View style={styles.opcoesLinha}>
                  <BotaoOpcao
                    label="NÃO TENTARIA"
                    bg="#F4AAAA"
                    selecionado={tentariaNovamente === 'nao'}
                    onPress={() => setTentariaNovamente('nao')}
                  />
                  <BotaoOpcao
                    label="TALVEZ EM OUTRA TURMA"
                    bg="#FDE047"
                    selecionado={tentariaNovamente === 'talvez'}
                    onPress={() => setTentariaNovamente('talvez')}
                  />
                  <BotaoOpcao
                    label="SIM, COM MAIS PREPARO"
                    bg="#6EE7B7"
                    selecionado={tentariaNovamente === 'sim'}
                    onPress={() => setTentariaNovamente('sim')}
                  />
                </View>
              </View>

              <RodapeDuplo
                podeProsseguir={podeProsseguir}
                onVoltar={() => irParaEtapa(5)}
                onProsseguir={() => irParaEtapa(7)}
              />
            </View>
          )}

          {/* ================= TRILHA REPROVEI ================= */}
          {resultado === 'reprovei' && etapa === 2 && (
            <BlocoEtapaEmoji
              emojiIdx={emojiIdx}
              vibeEscolhida={vibeEscolhida}
              onSelect={selecionarEmoji}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(1)}
              onProsseguir={() => irParaEtapa(3)}
            />
          )}

          {resultado === 'reprovei' && etapa === 3 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.pergunta}>
                  QUAL FOI O <Text style={styles.perguntaDestaque}>MAIOR OBSTÁCULO</Text> PARA A
                  APROVAÇÃO?
                </Text>

                <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
                  <BotaoOpcao
                    label="PROVAS MUITO DIFÍCEIS"
                    bg="#F4AAAA"
                    selecionado={obstaculoReprovacao === 'provasDificeis'}
                    grid2x2={!isMobile}
                    onPress={() => setObstaculoReprovacao('provasDificeis')}
                  />
                  <BotaoOpcao
                    label="CRITÉRIO DE CORREÇÃO"
                    bg="#FDBA74"
                    selecionado={obstaculoReprovacao === 'correcao'}
                    grid2x2={!isMobile}
                    onPress={() => setObstaculoReprovacao('correcao')}
                  />
                  <BotaoOpcao
                    label="POUCA BASE / PRÉ-REQUISITO"
                    bg="#FDE047"
                    selecionado={obstaculoReprovacao === 'base'}
                    grid2x2={!isMobile}
                    onPress={() => setObstaculoReprovacao('base')}
                  />
                  <BotaoOpcao
                    label="FALTAS / CHAMADA"
                    bg="#E5E7EB"
                    selecionado={obstaculoReprovacao === 'faltas'}
                    grid2x2={!isMobile}
                    onPress={() => setObstaculoReprovacao('faltas')}
                  />
                </View>
              </View>

              <RodapeDuplo
                podeProsseguir={podeProsseguir}
                onVoltar={() => irParaEtapa(2)}
                onProsseguir={() => irParaEtapa(4)}
              />
            </View>
          )}

          {resultado === 'reprovei' && etapa === 4 && (
            <BlocoEtapaProvas
              provasCondizentes={provasCondizentes}
              onSelect={setProvasCondizentes}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(3)}
              onProsseguir={() => irParaEtapa(5)}
            />
          )}

          {resultado === 'reprovei' && etapa === 5 && (
            <BlocoEtapaMonitoria
              monitoria={monitoria}
              onSelect={setMonitoria}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(4)}
              onProsseguir={() => irParaEtapa(6)}
            />
          )}

          {resultado === 'reprovei' && etapa === 6 && (
            <BlocoEtapaMaterial
              materialOnline={materialOnline}
              onSelect={setMaterialOnline}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(5)}
              onProsseguir={() => irParaEtapa(7)}
            />
          )}

          {/* ================= TRILHA PASSEI ================= */}
          {resultado === 'passei' && etapa === 2 && (
            <BlocoEtapaEmoji
              emojiIdx={emojiIdx}
              vibeEscolhida={vibeEscolhida}
              onSelect={selecionarEmoji}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(1)}
              onProsseguir={() => irParaEtapa(3)}
            />
          )}

          {resultado === 'passei' && etapa === 3 && (
            <BlocoEtapaProvas
              provasCondizentes={provasCondizentes}
              onSelect={setProvasCondizentes}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(2)}
              onProsseguir={() => irParaEtapa(4)}
            />
          )}

          {resultado === 'passei' && etapa === 4 && (
            <BlocoEtapaMaterial
              materialOnline={materialOnline}
              onSelect={setMaterialOnline}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(3)}
              onProsseguir={() => irParaEtapa(5)}
            />
          )}

          {resultado === 'passei' && etapa === 5 && (
            <BlocoEtapaChamada
              chamada={chamada}
              isMobile={isMobile}
              onSelect={setChamada}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(4)}
              onProsseguir={() => irParaEtapa(6)}
            />
          )}

          {resultado === 'passei' && etapa === 6 && (
            <BlocoEtapaMonitoria
              monitoria={monitoria}
              onSelect={setMonitoria}
              podeProsseguir={podeProsseguir}
              onVoltar={() => irParaEtapa(5)}
              onProsseguir={() => irParaEtapa(7)}
            />
          )}

          {/* ETAPA 7: Quase lá */}
          {etapa === 7 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.tituloGrande}>Quase lá!</Text>
                <Text style={styles.pergunta}>
                  GOSTARIA DE <Text style={styles.perguntaDestaque}>DETALHAR</Text> MAIS SUA
                  AVALIAÇÃO?
                </Text>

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
                    onPress={() => irParaEtapa(8)}
                    style={({ pressed }) => [
                      styles.escolhaCard,
                      styles.escolhaCardVerde,
                      pressed && styles.btnPress,
                    ]}
                  >
                    <Text style={styles.escolhaCardTituloBranco}>DETALHAR AVALIAÇÃO</Text>
                    <Text style={styles.escolhaCardSubBranco}>
                      1 palavra, semestre, nota e relato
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
                    onPress={() => irParaEtapa(6)}
                  />
                </View>
              </View>
            </View>
          )}

          {/* ETAPAS 8–11: 1 input por etapa com atalho Ctrl + Enter */}
          {etapa === 8 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.subetapaTag}>DETALHAMENTO 1 DE 4 • CTRL + ENTER AVANÇA</Text>
                <Text style={styles.pergunta}>
                  DEFINA EM <Text style={styles.perguntaDestaque}>UMA PALAVRA</Text> SUA PERCEPÇÃO
                </Text>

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
                onVoltar={() => irParaEtapa(7)}
                onProsseguir={() => irParaEtapa(9)}
              />
            </View>
          )}

          {etapa === 9 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <Text style={styles.subetapaTag}>DETALHAMENTO 2 DE 4 • CTRL + ENTER AVANÇA</Text>
                <Text style={styles.pergunta}>
                  EM QUAL <Text style={styles.perguntaDestaque}>SEMESTRE</Text> VOCÊ CURSOU?
                </Text>

                <View style={styles.semestresPills}>
                  {SEMESTRES_SUGERIDOS.map((sem) => (
                    <BotaoOpcao
                      key={sem}
                      label={sem}
                      bg="#FEF08A"
                      selecionado={semestre === sem}
                      compacto
                      onPress={() => setSemestre(sem)}
                    />
                  ))}
                </View>

                <TextInput
                  value={semestre}
                  onChangeText={setSemestre}
                  placeholder={`Ou digite outro (ex: ${semestreAtual()})`}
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
                <Text style={styles.subetapaTag}>DETALHAMENTO 3 DE 4</Text>
                <Text style={styles.pergunta}>
                  QUAL <Text style={styles.perguntaDestaque}>NOTA GERAL</Text> VOCÊ DÁ PARA ESSA
                  OFERTA?
                </Text>

                <View style={styles.opcoesLinha}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <BotaoOpcao
                      key={n}
                      label={`★ ${n}`}
                      bg="#FAE100"
                      selecionado={nota === n}
                      compacto
                      onPress={() => setNota(n)}
                    />
                  ))}
                </View>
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
                <Text style={styles.subetapaTag}>DETALHAMENTO 4 DE 4 • CTRL + ENTER ENVIA</Text>
                <Text style={styles.pergunta}>
                  CONTE COMO FOI SUA <Text style={styles.perguntaDestaque}>EXPERIÊNCIA</Text> EM
                  SALA
                </Text>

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

          {/* ETAPA 12: Agradecimento + Chuva de Moedas + Pílula elegante de UnBookins */}
          {etapa === 12 && (
            <View style={styles.etapaLayout}>
              <View style={styles.etapaCentro}>
                <View style={styles.rewardAnchor}>
                  {MOEDAS_VETORES.map((v, idx) => {
                    const a = coinAnims[idx];
                    return (
                      <Animated.View
                        key={idx}
                        pointerEvents="none"
                        style={[
                          styles.moedaBurst,
                          {
                            opacity: a.interpolate({
                              inputRange: [0, 0.2, 0.75, 1],
                              outputRange: [0, 1, 1, 0],
                            }),
                            transform: [
                              {
                                translateX: a.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [0, v.dx],
                                }),
                              },
                              {
                                translateY: a.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [0, v.dy],
                                }),
                              },
                              {
                                rotate: a.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: ['0deg', v.rot],
                                }),
                              },
                              {
                                scale: a.interpolate({
                                  inputRange: [0, 0.25, 1],
                                  outputRange: [0.4, 1.1, 0.75],
                                }),
                              },
                            ],
                          },
                        ]}
                      >
                        <MoedaUnbookinIcon size={32} />
                      </Animated.View>
                    );
                  })}

                  <View style={styles.unbookinRewardPill}>
                    <MoedaUnbookinIcon size={34} />
                    <Text style={styles.unbookinRewardPillTxt}>
                      +{pontosGanhos} UNBOOKINS GANHOS!
                    </Text>
                  </View>
                </View>

                <Text style={styles.agradecimentoTitulo}>Obrigado pela avaliação!</Text>
                <Text style={styles.agradecimentoSub}>
                  Seu relato já foi contabilizado e vai ajudar os próximos estudantes da UnB a
                  escolherem melhor suas turmas.
                </Text>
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
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  emojiIdx: number | null;
  vibeEscolhida: (typeof OPCOES_EMOJI)[number] | null;
  onSelect: (idx: number) => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <Text style={styles.pergunta}>
          ESCOLHA UM <Text style={styles.perguntaDestaque}>EMOJI</Text> PARA DEFINIR COMO FOI ESSA
          MATÉRIA
        </Text>

        <View style={styles.emojisGrid}>
          {OPCOES_EMOJI.map((item, idx) => (
            <BotaoEmoji
              key={item.badge}
              emoji={item.emoji}
              bg={item.bg}
              rot={item.rot}
              ativo={emojiIdx === idx}
              onPress={() => onSelect(idx)}
            />
          ))}
        </View>
        <Text style={styles.emojiLegenda}>
          {vibeEscolhida
            ? `Vibe selecionada: ${vibeEscolhida.badge}`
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
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  provasCondizentes: boolean | 'nao_sei' | null;
  onSelect: (v: boolean | 'nao_sei') => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <Text style={styles.pergunta}>
          A COBRANÇA NAS PROVAS FOI <Text style={styles.perguntaDestaque}>CONDIZENTE</Text> COM O
          ENSINADO EM AULA?
        </Text>

        <View style={styles.opcoesLinha}>
          <BotaoOpcao
            label="NÃO"
            bg="#F4AAAA"
            selecionado={provasCondizentes === false}
            onPress={() => onSelect(false)}
          />
          <BotaoOpcao
            label="NÃO SEI"
            bg="#E5E7EB"
            selecionado={provasCondizentes === 'nao_sei'}
            onPress={() => onSelect('nao_sei')}
          />
          <BotaoOpcao
            label="SIM"
            bg="#6EE7B7"
            selecionado={provasCondizentes === true}
            onPress={() => onSelect(true)}
          />
        </View>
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
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  materialOnline: boolean | 'nao_sei' | null;
  onSelect: (v: boolean | 'nao_sei') => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <Text style={styles.pergunta}>
          O PROFESSOR DISPONIBILIZA <Text style={styles.perguntaDestaque}>MATERIAL ONLINE</Text> NO
          APRENDER3 OU SIGAA?
        </Text>

        <View style={styles.opcoesLinha}>
          <BotaoOpcao
            label="NÃO DISPONIBILIZA"
            bg="#F4AAAA"
            selecionado={materialOnline === false}
            onPress={() => onSelect(false)}
          />
          <BotaoOpcao
            label="NÃO SEI"
            bg="#E5E7EB"
            selecionado={materialOnline === 'nao_sei'}
            onPress={() => onSelect('nao_sei')}
          />
          <BotaoOpcao
            label="SIM, DISPONIBILIZA"
            bg="#6EE7B7"
            selecionado={materialOnline === true}
            onPress={() => onSelect(true)}
          />
        </View>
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
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  chamada: ChamadaStatus | null;
  isMobile: boolean;
  onSelect: (v: ChamadaStatus) => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <Text style={styles.pergunta}>
          O PROFESSOR REALIZA <Text style={styles.perguntaDestaque}>CHAMADA OBRIGATÓRIA</Text> EM
          SALA?
        </Text>

        <View style={[styles.grid2x2, isMobile && styles.grid2x2Mobile]}>
          <BotaoOpcao
            label="NÃO PASSA"
            bg="#F4AAAA"
            selecionado={chamada === 'nao'}
            grid2x2={!isMobile}
            onPress={() => onSelect('nao')}
          />
          <BotaoOpcao
            label="DESCONSIDERA"
            bg="#FDE047"
            selecionado={chamada === 'desconsidera'}
            grid2x2={!isMobile}
            onPress={() => onSelect('desconsidera')}
          />
          <BotaoOpcao
            label="NÃO SEI"
            bg="#E5E7EB"
            selecionado={chamada === 'nao_sei'}
            grid2x2={!isMobile}
            onPress={() => onSelect('nao_sei')}
          />
          <BotaoOpcao
            label="SIM, PASSA"
            bg="#6EE7B7"
            selecionado={chamada === 'sim'}
            grid2x2={!isMobile}
            onPress={() => onSelect('sim')}
          />
        </View>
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
  onSelect,
  podeProsseguir,
  onVoltar,
  onProsseguir,
}: {
  monitoria: boolean | 'nao_sei' | null;
  onSelect: (v: boolean | 'nao_sei') => void;
  podeProsseguir: boolean;
  onVoltar: () => void;
  onProsseguir: () => void;
}) {
  return (
    <View style={styles.etapaLayout}>
      <View style={styles.etapaCentro}>
        <Text style={styles.pergunta}>
          TEM <Text style={styles.perguntaDestaque}>MONITORIA ATIVA</Text> PARA ESSA DISCIPLINA?
        </Text>

        <View style={styles.opcoesLinha}>
          <BotaoOpcao
            label="NÃO"
            bg="#F4AAAA"
            selecionado={monitoria === false}
            onPress={() => onSelect(false)}
          />
          <BotaoOpcao
            label="NÃO SEI"
            bg="#E5E7EB"
            selecionado={monitoria === 'nao_sei'}
            onPress={() => onSelect('nao_sei')}
          />
          <BotaoOpcao
            label="SIM"
            bg="#6EE7B7"
            selecionado={monitoria === true}
            onPress={() => onSelect(true)}
          />
        </View>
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
  selecionado,
  compacto = false,
  grid2x2 = false,
  onPress,
}: {
  label: string;
  bg: string;
  selecionado: boolean;
  compacto?: boolean;
  grid2x2?: boolean;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={({ pressed }) => [
        styles.btnOpcao,
        compacto && styles.btnOpcaoCompacto,
        grid2x2 && styles.btnOpcaoGrid2x2,
        { backgroundColor: bg },
        hover && styles.btnHover,
        selecionado && styles.btnSelecionado,
        pressed && styles.btnPress,
      ]}
    >
      <Text style={styles.btnOpcaoTxt}>{label}</Text>
    </Pressable>
  );
}

function BotaoEmoji({
  emoji,
  bg,
  rot,
  ativo,
  onPress,
}: {
  emoji: string;
  bg: string;
  rot: string;
  ativo: boolean;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={({ pressed }) => [
        styles.emojiSquare,
        { backgroundColor: bg },
        hover && styles.emojiSquareHover,
        ativo && styles.emojiSquareAtivo,
        pressed && styles.btnPress,
      ]}
    >
      <View
        style={[
          styles.emojiChar,
          hover &&
            ({
              transform: [{ translateY: -16 }, { scale: 1.45 }, { rotate: rot }],
            } as object),
          ativo &&
            !hover &&
            ({
              transform: [{ translateY: -8 }, { scale: 1.25 }],
            } as object),
        ]}
      >
        <AnimatedEmoji emoji={emoji} size={38} />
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

const transitionStyle =
  Platform.OS === 'web'
    ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease' } as object)
    : {};

const styles = StyleSheet.create({
  janela: {
    width: '100%',
    height: 640,
    alignSelf: 'center',
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
    ...sombra(8),
  },
  janelaMobile: {
    height: 'auto',
    minHeight: 540,
  },
  barraTitulo: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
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
    gap: 10,
  },
  barraTituloTexto: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.white,
  },
  codigoPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  codigoPillTxt: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.white,
  },
  barraBotoes: {
    flexDirection: 'row',
    gap: 8,
  },
  janelaBtn: {
    width: 30,
    height: 30,
    backgroundColor: '#E5E7EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  janelaBtnTxt: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  progressoHeader: {
    paddingHorizontal: 20,
    paddingTop: 14,
    zIndex: 4,
  },
  segmentosRow: {
    flexDirection: 'row',
    gap: 5,
  },
  segmentoItem: {
    flex: 1,
    height: 9,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  segmentoClicavel: {
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  ajudaBanner: {
    marginHorizontal: 20,
    marginTop: 10,
    backgroundColor: '#FEF9C3',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
    zIndex: 5,
  },
  ajudaTitulo: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  ajudaTxt: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    lineHeight: 16,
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
    paddingHorizontal: 32,
    paddingVertical: 20,
    zIndex: 3,
  },
  etapaLayout: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 16,
  },
  etapaCentro: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 18,
  },
  subetapaTag: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.primary,
    letterSpacing: 0.9,
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tituloGrande: {
    fontSize: 32,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  pergunta: {
    fontSize: 19.5,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
    lineHeight: 27,
    maxWidth: 600,
  },
  perguntaDestaque: {
    fontWeight: '900',
    textDecorationLine: 'underline',
  },
  opcoesLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  grid2x2: {
    width: '100%',
    maxWidth: 560,
    ...(Platform.OS === 'web'
      ? ({
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '12px',
        } as object)
      : {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 12,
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
    gap: 8,
    width: '100%',
  },
  btnOpcao: {
    minWidth: 132,
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.72,
    ...transitionStyle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  btnOpcaoCompacto: {
    minWidth: 88,
    flex: 0,
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  btnOpcaoGrid2x2: {
    flex: 0,
    width: '100%',
    minWidth: 0,
  },
  btnHover: {
    transform: [{ translateY: -3 }],
    ...sombra(4),
  },
  btnSelecionado: {
    opacity: 1,
    transform: [{ translateY: -3 }],
    ...sombra(4),
  },
  btnPress: {
    transform: [{ scale: 0.97 }],
  },
  btnOpcaoTxt: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  emojisGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  emojiSquare: {
    width: 70,
    height: 70,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    opacity: 0.78,
    ...transitionStyle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  emojiSquareHover: {
    opacity: 1,
    zIndex: 15,
    ...sombra(5),
  },
  emojiSquareAtivo: {
    opacity: 1,
    zIndex: 12,
    ...sombra(5),
  },
  emojiChar: {
    fontSize: 34,
    ...transitionStyle,
  },
  emojiLegenda: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  escolhaFinalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    width: '100%',
  },
  escolhaCard: {
    flex: 1,
    minWidth: 220,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 18,
    gap: 6,
    alignItems: 'center',
    ...sombra(4),
    ...transitionStyle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  escolhaCardAmarelo: {
    backgroundColor: '#FDE047',
  },
  escolhaCardVerde: {
    backgroundColor: theme.colors.secondary,
  },
  escolhaCardTitulo: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  escolhaCardTituloBranco: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.white,
  },
  escolhaCardSub: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
  },
  escolhaCardSubBranco: {
    fontSize: 12.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
  },
  escolhaPremioPill: {
    marginTop: 4,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  escolhaPremioTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  inputSolo: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 15,
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  inputRelatoSolo: {
    width: '100%',
    height: 150,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 15,
    fontSize: 16,
    lineHeight: 24,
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
    height: 48,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(3),
    ...transitionStyle,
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
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  navBtnTxtEscuro: {
    color: theme.colors.dark,
  },
  rewardAnchor: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moedaBurst: {
    position: 'absolute',
    zIndex: 10,
  },
  unbookinRewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAE100',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
    zIndex: 5,
    ...sombra(4),
  },
  unbookinRewardPillTxt: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  agradecimentoTitulo: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  agradecimentoSub: {
    fontSize: 14.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 480,
  },
});
