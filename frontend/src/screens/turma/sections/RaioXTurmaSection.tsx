import React, { useEffect, useState } from 'react';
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
  BookOpenCheck,
  CalendarCheck2,
  ClipboardCheck,
  Minus,
  Plus,
  Users,
} from 'lucide-react-native';
import { AnimatedEmoji } from '../../../components/AnimatedEmoji';
import { CartoonButton } from '../../../components/CartoonButton';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import { VIBES_TURMA } from '../../../components/VibeIcon';
import { theme } from '../../../constants/theme';
import { sombra } from '../../materia/estilos';
import { TituloSecao } from '../../materia/sections/TituloSecao';
import type { EstatisticasResultado, IndicadorMetodologia } from '../types';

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

function BarraRaioXAnimada({
  pctSim,
  corPositiva,
}: {
  pctSim: number;
  corPositiva: string;
}) {
  const [progresso] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(progresso, {
      toValue: Math.max(0, Math.min(100, pctSim)),
      duration: 850,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progresso, pctSim]);

  const widthAnim = progresso.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.linhaMetricaBarra}>
      <View style={styles.linhaMetricaNegativaBg} />
      <Animated.View
        style={[
          styles.linhaMetricaFill,
          { width: widthAnim, backgroundColor: corPositiva },
        ]}
      />
    </View>
  );
}

interface RaioXTurmaSectionProps {
  emojiPrincipal: string;
  totalAvaliacoes: number;
  emojiContagens: Record<string, number>;
  resultados: EstatisticasResultado;
  analiseTexto: string;
  onAbrirAvaliacao: () => void;
}

export function RaioXTurmaSection({
  emojiPrincipal,
  totalAvaliacoes,
  emojiContagens,
  resultados,
  analiseTexto,
  onAbrirAvaliacao,
}: RaioXTurmaSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;

  const [hoverEmojiCard, setHoverEmojiCard] = useState(false);
  const [hoverDesfecho, setHoverDesfecho] = useState(false);

  const itemPrincipal =
    VIBES_TURMA.find((item) => item.emoji === emojiPrincipal) ?? VIBES_TURMA[5];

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
              <View style={styles.vibeEmojiDestaqueWrap}>
                <AnimatedEmoji emoji={itemPrincipal.emoji} size={isMobile ? 76 : 92} />
              </View>
              <View style={styles.vibeHeroTextos}>
                <Text style={styles.vibeHeroBadge}>{itemPrincipal.badge}</Text>
                <Text style={styles.vibeHeroSub}>Expressão mais escolhida pelos alunos</Text>
              </View>
            </View>

            <View style={styles.barraSegmentadaVibesWrap}>
              {VIBES_TURMA.map((item) => {
                const qtd = emojiContagens[item.emoji] ?? 0;
                if (qtd <= 0) return null;
                const corBloco = CORES_BLOCOS_VIBE[item.emoji] ?? theme.colors.primary;
                const textoEscuro = item.emoji === '🥱';
                return (
                  <View
                    key={item.emoji}
                    style={[
                      styles.blocoSegmentadoVibe,
                      { flex: qtd, backgroundColor: corBloco },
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

            <View style={styles.barraSegmentadaWrap}>
              <View
                style={[
                  styles.blocoSegmentado,
                  { flex: Math.max(8, pctPassei), backgroundColor: '#10B981' },
                ]}
              />
              <View
                style={[
                  styles.blocoSegmentado,
                  { flex: Math.max(4, pctTranquei), backgroundColor: '#F59E0B' },
                ]}
              />
              <View
                style={[
                  styles.blocoSegmentado,
                  { flex: Math.max(4, pctReprovei), backgroundColor: '#EF4444' },
                ]}
              />
            </View>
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

const OPCOES_FALTAS_FIXAS = [0, 2, 4, 6, 8];

export function RaioXSalaDetalhadoSection({
  indicadores,
  cargaHoraria = 60,
}: RaioXSalaDetalhadoSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;

  const [hoverSimulador, setHoverSimulador] = useState(false);
  const [faltasSimuladas, setFaltasSimuladas] = useState(2);
  const [faltasInput, setFaltasInput] = useState('2');

  // Cálculo do simulador de faltas (regra UnB: mínimo 75% de presença => máx 25% de faltas)
  const cargaEfetiva = cargaHoraria > 0 ? cargaHoraria : 60;
  const maxHorasFalta = Math.floor(cargaEfetiva * 0.25);
  const maxAulasFalta = Math.max(1, Math.floor(maxHorasFalta / 2));
  const horasFaltadas = faltasSimuladas * 2;
  const pctFaltasUsadas = Math.min(100, Math.round((faltasSimuladas / maxAulasFalta) * 100));
  const aulasRestantes = Math.max(0, maxAulasFalta - faltasSimuladas);

  const atualizarFaltas = (novoValor: number) => {
    const limitado = Math.max(0, Math.min(maxAulasFalta + 8, novoValor));
    setFaltasSimuladas(limitado);
    setFaltasInput(String(limitado));
  };

  const aoDigitarFaltas = (texto: string) => {
    const somenteDigitos = texto.replace(/[^0-9]/g, '');
    setFaltasInput(somenteDigitos);
    if (somenteDigitos === '') {
      setFaltasSimuladas(0);
      return;
    }
    const parsed = parseInt(somenteDigitos, 10);
    if (!Number.isNaN(parsed)) {
      setFaltasSimuladas(Math.max(0, Math.min(maxAulasFalta + 8, parsed)));
    }
  };

  const statusFalta =
    faltasSimuladas > maxAulasFalta
      ? { label: 'REPROVADO POR FALTA', cor: '#991B1B', bg: '#FEE2E2' }
      : faltasSimuladas >= Math.max(1, maxAulasFalta - 1)
        ? { label: 'LIMITE CRÍTICO', cor: '#92400E', bg: '#FEF3C7' }
        : { label: 'FREQUÊNCIA SEGURA', cor: '#065F46', bg: '#D1FAE5' };

  const indicadorChamada = indicadores.find((i) => i.id === 'chamada');
  const outrosIndicadores = indicadores.filter((i) => i.id !== 'chamada');

  return (
    <ScrollRevealView style={styles.faixaExperiencia}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <TituloSecao
          tag="03 / RAIO-X DA SALA"
          corTag="#1349EB"
          corTextoTag={theme.colors.white}
          titulo="Critérios, rotina e simulador de faltas"
          subtitulo="Veja o ritmo das avaliações, cobrança de presença e simule quantas faltas você ainda pode ter."
        />

        {/* Cards individuais das perguntas (Provas, Material, Monitoria) */}
        <View
          style={[
            styles.perguntasCardsGrid,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: isDesktop
                    ? 'repeat(3, minmax(0, 1fr))'
                    : isMobile
                      ? '1fr'
                      : 'repeat(2, minmax(0, 1fr))',
                  gap: '16px',
                } as object)
              : null,
          ]}
        >
          {outrosIndicadores.map((ind) => {
            const desconsidera = ind.desconsidera ?? 0;
            const total = Math.max(0.1, ind.sim + ind.nao + desconsidera);
            const pctSim = Math.round((ind.sim / total) * 100);
            const pctNeg = Math.max(0, 100 - pctSim);
            const veredito = obterVereditoPorcentagem(ind.id, pctSim);

            return (
              <View
                key={ind.id}
                style={[styles.perguntaCard, { backgroundColor: veredito.bgCard }]}
              >
                <View style={styles.perguntaCardTopo}>
                  <View style={styles.perguntaIconBox}>
                    {obterIconeIndicador(ind.id)}
                  </View>
                  <View style={styles.perguntaTagPill}>
                    <Text style={[styles.perguntaTagTxt, { color: veredito.cor }]}>
                      {veredito.tag}
                    </Text>
                  </View>
                </View>

                <Text style={styles.perguntaCardTitulo}>{ind.pergunta}</Text>
                <Text style={[styles.perguntaCardVeredito, { color: veredito.cor }]}>
                  {veredito.texto} ({pctSim}% vs {pctNeg}%)
                </Text>

                <BarraRaioXAnimada
                  pctSim={pctSim}
                  corPositiva={veredito.corBarra}
                />
              </View>
            );
          })}
        </View>

        {/* Card de Chamada (Esquerda) ↔ Simulador Interativo de Faltas (Direita) */}
        <View
          style={[
            styles.zigZagRow,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: isDesktop ? '0.95fr 1.25fr' : '1fr',
                  gap: '20px',
                  alignItems: 'stretch',
                } as object)
              : null,
          ]}
        >
          {indicadorChamada ? (
            (() => {
              const desconsidera = indicadorChamada.desconsidera ?? 0;
              const total = Math.max(
                0.1,
                indicadorChamada.sim + indicadorChamada.nao + desconsidera,
              );
              const pctSim = Math.round((indicadorChamada.sim / total) * 100);
              const pctNeg = Math.max(0, 100 - pctSim);
              const veredito = obterVereditoPorcentagem('chamada', pctSim);

              return (
                <View
                  style={[
                    styles.perguntaCard,
                    styles.chamadaCardFull,
                    { backgroundColor: veredito.bgCard },
                  ]}
                >
                  <View style={styles.perguntaCardTopo}>
                    <View style={styles.perguntaIconBox}>
                      {obterIconeIndicador('chamada')}
                    </View>
                    <View style={styles.perguntaTagPill}>
                      <Text style={[styles.perguntaTagTxt, { color: veredito.cor }]}>
                        PRESENÇA • {veredito.tag}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.perguntaCardTitulo}>{indicadorChamada.pergunta}</Text>
                  <Text style={[styles.perguntaCardVeredito, { color: veredito.cor }]}>
                    {veredito.texto} ({pctSim}% vs {pctNeg}%)
                  </Text>

                  <BarraRaioXAnimada
                    pctSim={pctSim}
                    corPositiva={veredito.corBarra}
                  />

                  <Text style={styles.chamadaNotaTxt}>
                    Na UnB, é exigida frequência mínima de 75% das {cargaEfetiva}h da disciplina.
                  </Text>
                </View>
              );
            })()
          ) : null}

          {/* Simulador de Faltas baseado nas horas da matéria */}
          <View
            // @ts-expect-error - eventos de mouse no react-native-web
            onMouseEnter={() => setHoverSimulador(true)}
            onMouseLeave={() => setHoverSimulador(false)}
            style={[styles.simuladorCard, hoverSimulador && styles.hoverLift]}
          >
            <View style={styles.simuladorHeader}>
              <View style={styles.simuladorHeaderLeft}>
                <CalendarCheck2 size={20} color="#1349EB" strokeWidth={2.4} />
                <Text style={styles.simuladorTitulo}>
                  SIMULADOR DE FALTAS ({cargaEfetiva}h)
                </Text>
              </View>

              <View style={[styles.statusFaltaPill, { backgroundColor: statusFalta.bg }]}>
                <Text style={[styles.statusFaltaTxt, { color: statusFalta.cor }]}>
                  {statusFalta.label}
                </Text>
              </View>
            </View>

            <Text style={styles.simuladorSub}>
              Com {cargaEfetiva}h totais, você pode faltar até{' '}
              <Text style={styles.simuladorDestaque}>
                {maxHorasFalta}h ({maxAulasFalta} dias de 2h)
              </Text>{' '}
              sem reprovar por falta.
            </Text>

            <View style={styles.simuladorControlesRow}>
              <Text style={styles.simuladorLabel}>Aulas faltadas:</Text>

              <View style={styles.stepperWrap}>
                <Pressable
                  onPress={() => atualizarFaltas(faltasSimuladas - 1)}
                  style={styles.stepperBtn}
                  accessibilityLabel="Diminuir faltas"
                >
                  <Minus size={16} color={theme.colors.dark} strokeWidth={2.5} />
                </Pressable>

                <View style={styles.stepperInputBox}>
                  <TextInput
                    value={faltasInput}
                    onChangeText={aoDigitarFaltas}
                    keyboardType="numeric"
                    maxLength={2}
                    style={styles.stepperTextInput}
                    accessibilityLabel="Quantidade de aulas faltadas"
                  />
                  <Text style={styles.stepperHorasTxt}>
                    {faltasSimuladas === 1 ? 'dia' : 'dias'} ({horasFaltadas}h)
                  </Text>
                </View>

                <Pressable
                  onPress={() => atualizarFaltas(faltasSimuladas + 1)}
                  style={styles.stepperBtn}
                  accessibilityLabel="Aumentar faltas"
                >
                  <Plus size={16} color={theme.colors.dark} strokeWidth={2.5} />
                </Pressable>
              </View>
            </View>

            <View style={styles.simuladorPresetsRow}>
              <Text style={styles.simuladorPresetsLabel}>Valores rápidos:</Text>
              <View style={styles.simuladorPresetsPills}>
                {OPCOES_FALTAS_FIXAS.map((qtd) => {
                  const ativo = faltasSimuladas === qtd;
                  return (
                    <Pressable
                      key={qtd}
                      onPress={() => atualizarFaltas(qtd)}
                      style={[
                        styles.presetPill,
                        ativo && styles.presetPillAtiva,
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetPillTxt,
                          ativo && styles.presetPillTxtAtivo,
                        ]}
                      >
                        {qtd} {qtd === 1 ? 'falta' : 'faltas'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.simuladorBarraTrack}>
              <View
                style={[
                  styles.simuladorBarraFill,
                  {
                    width: `${pctFaltasUsadas}%`,
                    backgroundColor:
                      faltasSimuladas > maxAulasFalta
                        ? '#DC2626'
                        : faltasSimuladas >= maxAulasFalta - 1
                          ? '#D97706'
                          : '#009A5E',
                  },
                ]}
              />
            </View>

            <Text style={styles.simuladorResumoRodape}>
              {faltasSimuladas > maxAulasFalta
                ? `Você ultrapassou o limite em ${horasFaltadas - maxHorasFalta}h.`
                : `Ainda restam ${aulasRestantes} ${aulasRestantes === 1 ? 'dia livre' : 'dias livres'} (${Math.max(0, maxHorasFalta - horasFaltadas)}h) dentro dos 25% permitidos.`}
            </Text>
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
    backgroundColor: '#FAF9F5',
    borderRadius: 8,
    padding: 16,
    gap: 8,
  },
  btnAvaliarAuto: {
    alignSelf: 'flex-start',
  },
  cardVisual: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 20,
    gap: 14,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  hoverLift: {
    transform: [{ translateY: -4 }],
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
  vibeEmojiDestaqueWrap: {
    width: 108,
    height: 108,
    borderRadius: 14,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(3),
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
    gap: 6,
    width: '100%',
  },
  blocoSegmentadoVibe: {
    minWidth: 56,
    height: 44,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
    ...sombra(2),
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
