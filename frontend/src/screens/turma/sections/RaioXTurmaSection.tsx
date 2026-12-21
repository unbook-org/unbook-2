import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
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
): { texto: string; cor: string; corBarra: string; tag: string } {
  if (id === 'provasCondizentes') {
    if (pctSim >= 75) return { texto: 'Sim, bem condizentes', cor: '#065F46', corBarra: '#009A5E', tag: 'ÓTIMO' };
    if (pctSim >= 45) return { texto: 'Parcialmente condizentes', cor: '#92400E', corBarra: '#D97706', tag: 'MÉDIO' };
    return { texto: 'Cobrança acima da aula', cor: '#991B1B', corBarra: '#DC2626', tag: 'ATENÇÃO' };
  }
  if (id === 'materialOnline') {
    if (pctSim >= 75) return { texto: 'Disponibiliza sempre', cor: '#065F46', corBarra: '#009A5E', tag: 'COMPLETO' };
    if (pctSim >= 45) return { texto: 'Disponibiliza às vezes', cor: '#92400E', corBarra: '#D97706', tag: 'PARCIAL' };
    return { texto: 'Quase não posta material', cor: '#991B1B', corBarra: '#DC2626', tag: 'POUCO' };
  }
  if (id === 'chamada') {
    if (pctSim >= 65) return { texto: 'Sim, cobra presença', cor: '#991B1B', corBarra: '#DC2626', tag: 'RIGOROSO' };
    if (pctSim >= 35) return { texto: 'Alterna / Flexível', cor: '#92400E', corBarra: '#D97706', tag: 'FLEXÍVEL' };
    return { texto: 'Não costuma cobrar', cor: '#065F46', corBarra: '#009A5E', tag: 'LIVRE' };
  }
  if (pctSim >= 65) return { texto: 'Sim, monitoria ativa', cor: '#1E40AF', corBarra: '#1349EB', tag: 'ATIVO' };
  if (pctSim >= 35) return { texto: 'Monitoria eventual', cor: '#92400E', corBarra: '#D97706', tag: 'EVENTUAL' };
  return { texto: 'Sem monitoria ativa', cor: '#991B1B', corBarra: '#DC2626', tag: 'AUSENTE' };
}

function obterInsightDesfecho(
  pctPassei: number,
  pctTranquei: number,
  pctReprovei: number,
): { titulo: string; descricao: string } {
  if (pctPassei >= 70) {
    return {
      titulo: 'Maior taxa de aprovações',
      descricao: `Muitas pessoas passam nessa matéria (${pctPassei}% de aprovação relatada).`,
    };
  }
  if (pctTranquei >= 30) {
    return {
      titulo: 'Índice relevante de trancamento',
      descricao: `${pctTranquei}% dos estudantes optaram por trancar; vale acompanhar as listas desde o início.`,
    };
  }
  if (pctReprovei >= 35) {
    return {
      titulo: 'Disciplina de cobrança rigorosa',
      descricao: `${pctReprovei}% relataram reprovação — dedique atenção extra às provas.`,
    };
  }
  return {
    titulo: 'Desfecho equilibrado na turma',
    descricao: `${pctPassei}% passaram, ${pctTranquei}% trancaram e ${pctReprovei}% reprovaram.`,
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
      {/* Lado vermelho negativo de fundo */}
      <View style={styles.linhaMetricaNegativaBg} />
      {/* Lado positivo crescendo da esquerda sobre o negativo */}
      <Animated.View
        style={[
          styles.linhaMetricaFill,
          { width: widthAnim, backgroundColor: corPositiva },
        ]}
      />
    </View>
  );
}

interface EmojiVibeSectionProps {
  emojiPrincipal: string;
  totalAvaliacoes: number;
  emojiContagens: Record<string, number>;
  onAbrirAvaliacao?: () => void;
}

export function EmojiVibeSection({
  emojiPrincipal,
  totalAvaliacoes,
  emojiContagens,
}: EmojiVibeSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [hoverEmoji, setHoverEmoji] = useState(false);
  const [hoverQuadro, setHoverQuadro] = useState(false);

  const itemPrincipal =
    VIBES_TURMA.find((item) => item.emoji === emojiPrincipal) ?? VIBES_TURMA[5];

  const totalVotosEmoji = Math.max(
    1,
    VIBES_TURMA.reduce((acc, item) => acc + (emojiContagens[item.emoji] ?? 0), 0),
  );

  return (
    <ScrollRevealView style={[styles.faixaEmoji, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.containerCompacto, isMobile && styles.containerCompactoMobile]}>
        {/* Card conectado à seção verde abaixo: emoji mais avaliado em cima e distribuição abaixo */}
        <View style={[styles.caixaConectada, isMobile && styles.caixaConectadaMobile]}>
          <TituloSecao
            tag="01 / FEEDBACKS DA MATÉRIA"
            corTag={theme.colors.secondary}
            corTextoTag={theme.colors.white}
            titulo="Qual é a vibe desta oferta?"
            subtitulo="Sensação predominante relatada pelos estudantes que já cursaram com este docente."
            centralizado
          />

          {/* Topo: Emoji animado em destaque sem fundo */}
          <View
            // @ts-expect-error - eventos de mouse no react-native-web
            onMouseEnter={() => setHoverEmoji(true)}
            onMouseLeave={() => setHoverEmoji(false)}
            style={[styles.vibeDestaqueSemFundo, hoverEmoji && styles.hoverLift]}
          >
            <AnimatedEmoji emoji={itemPrincipal.emoji} size={isMobile ? 72 : 86} />
            <View style={styles.destaqueBadge}>
              <Text style={styles.destaqueBadgeTxt}>
                {itemPrincipal.badge} • MAIS VOTADO
              </Text>
            </View>
            <Text style={styles.totalAvaliacoesTxt}>
              {totalAvaliacoes}{' '}
              {totalAvaliacoes === 1 ? 'avaliação' : 'avaliações'}
            </Text>
          </View>

          {/* Abaixo: Distribuição proporcional colorida */}
          <View
            // @ts-expect-error - eventos de mouse no react-native-web
            onMouseEnter={() => setHoverQuadro(true)}
            onMouseLeave={() => setHoverQuadro(false)}
            style={[styles.quadroSegmentado, hoverQuadro && styles.hoverLift]}
          >
            <View style={styles.segmentadoTopo}>
              <Text style={styles.quadroTitulo}>DISTRIBUIÇÃO DAS EXPRESSÕES</Text>
              <Text style={styles.segmentadoTotalTxt}>
                {totalVotosEmoji} votos totais
              </Text>
            </View>

            <View style={styles.barraSegmentadaWrap}>
              {VIBES_TURMA.map((item) => {
                const qtd = emojiContagens[item.emoji] ?? 0;
                if (qtd <= 0) return null;
                const corBloco = CORES_BLOCOS_VIBE[item.emoji] ?? theme.colors.primary;
                return (
                  <View
                    key={item.emoji}
                    style={[
                      styles.blocoSegmentado,
                      { flex: qtd, backgroundColor: corBloco },
                    ]}
                  />
                );
              })}
            </View>

            <View style={styles.legendaVibesGrid}>
              {VIBES_TURMA.map((item) => {
                const qtd = emojiContagens[item.emoji] ?? 0;
                const corBloco = CORES_BLOCOS_VIBE[item.emoji] ?? theme.colors.primary;
                const ativo = item.emoji === itemPrincipal.emoji;
                return (
                  <View
                    key={item.emoji}
                    style={[styles.legendaItem, ativo && styles.legendaItemAtivo]}
                  >
                    <View style={[styles.legendaDot, { backgroundColor: corBloco }]} />
                    <AnimatedEmoji emoji={item.emoji} size={18} />
                    <Text style={styles.legendaBadge}>{item.badge}</Text>
                    <Text style={styles.legendaCount}>{qtd}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </ScrollRevealView>
  );
}

interface ExperienciaSalaSectionProps {
  totalAvaliacoes: number;
  indicadores: IndicadorMetodologia[];
  resultados: EstatisticasResultado;
  analiseTexto: string;
  onAbrirAvaliacao: () => void;
}

export function ExperienciaSalaSection({
  totalAvaliacoes,
  indicadores,
  resultados,
  analiseTexto,
  onAbrirAvaliacao,
}: ExperienciaSalaSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;
  const [hoverDesfecho, setHoverDesfecho] = useState(false);
  const [hoverRelatorio, setHoverRelatorio] = useState(false);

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
        <View
          style={[
            styles.experienciaGrid,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: isDesktop ? '1fr 1.25fr' : '1fr',
                  gap: '24px',
                  alignItems: 'stretch',
                } as object)
              : null,
          ]}
        >
          {/* Coluna Esquerda centralizada verticalmente */}
          <View style={styles.colMetricas}>
            <TituloSecao
              tag="03 / AVALIAÇÕES"
              corTag={theme.colors.warning}
              corTextoTag={theme.colors.dark}
              titulo="Experiência em sala"
              subtitulo="Resumo consolidado do que acontece nas aulas com este docente."
            />

            <View style={styles.analiseBlocoSemBorda}>
              <View style={styles.tagMiniCard}>
                <Text style={styles.tagMiniCardTxt}>RESUMO DAS AVALIAÇÕES</Text>
              </View>
              <Text style={styles.analiseTitulo}>Panorama geral da turma</Text>
              <Text style={styles.analiseTexto}>{analiseTexto}</Text>
              <Text style={styles.analiseRodape}>
                Baseado nas {totalAvaliacoes}{' '}
                {totalAvaliacoes === 1 ? 'avaliação registrada' : 'avaliações registradas'} para esta oferta docente.
              </Text>
            </View>

            {/* Desfecho com frase explicativa + blocos proporcionais coloridos */}
            <View
              // @ts-expect-error - eventos de mouse no react-native-web
              onMouseEnter={() => setHoverDesfecho(true)}
              onMouseLeave={() => setHoverDesfecho(false)}
              style={[styles.desfechoCard, hoverDesfecho && styles.hoverLift]}
            >
              <View style={styles.desfechoTopoRow}>
                <View style={styles.tagMiniCardAmarelo}>
                  <Text style={styles.tagMiniCardTxt}>DESFECHO NA DISCIPLINA</Text>
                </View>
                <Text style={styles.desfechoPctDestaque}>+{pctPassei}% aprovação</Text>
              </View>

              <Text style={styles.desfechoInsightTitulo}>{insightDesfecho.titulo}</Text>
              <Text style={styles.desfechoInsightDesc}>{insightDesfecho.descricao}</Text>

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

              <View style={styles.desfechoLegenda}>
                <View style={styles.desfechoItem}>
                  <View style={[styles.pontoCor, { backgroundColor: '#10B981' }]} />
                  <Text style={styles.desfechoLabel}>Passei {pctPassei}%</Text>
                </View>
                <View style={styles.desfechoItem}>
                  <View style={[styles.pontoCor, { backgroundColor: '#F59E0B' }]} />
                  <Text style={styles.desfechoLabel}>Tranquei {pctTranquei}%</Text>
                </View>
                <View style={styles.desfechoItem}>
                  <View style={[styles.pontoCor, { backgroundColor: '#EF4444' }]} />
                  <Text style={styles.desfechoLabel}>Reprovei {pctReprovei}%</Text>
                </View>
              </View>
            </View>

            <CartoonButton
              variant="primary"
              size="md"
              style={styles.btnAvaliarFull}
              onPress={onAbrirAvaliacao}
            >
              AVALIAR MATÉRIA →
            </CartoonButton>
          </View>

          {/* Coluna Direita: Raio-X da sala ocupando 100% da altura com elementos centralizados */}
          <View
            // @ts-expect-error - eventos de mouse no react-native-web
            onMouseEnter={() => setHoverRelatorio(true)}
            onMouseLeave={() => setHoverRelatorio(false)}
            style={[
              styles.relatorioCard,
              isDesktop && styles.relatorioCardFullHeight,
              hoverRelatorio && styles.hoverLift,
            ]}
          >
            <View style={styles.relatorioTopo}>
              <View style={styles.tagMiniCardAzul}>
                <Text style={styles.tagMiniCardAzulTxt}>RAIO-X DA SALA</Text>
              </View>
              <Text style={styles.relatorioTitulo}>Relatório das avaliações</Text>
              <Text style={styles.relatorioSub}>
                Proporção positiva crescendo sobre a parcela contrária (em vermelho).
              </Text>
            </View>

            <View style={styles.perguntasListaVertical}>
              {indicadores.map((ind) => {
                const desconsidera = ind.desconsidera ?? 0;
                const total = Math.max(0.1, ind.sim + ind.nao + desconsidera);
                const pctSim = Math.round((ind.sim / total) * 100);
                const pctNeg = Math.max(0, 100 - pctSim);
                const veredito = obterVereditoPorcentagem(ind.id, pctSim);

                return (
                  <View key={ind.id} style={styles.linhaMetricaMinimal}>
                    <View style={styles.linhaMetricaTopo}>
                      <Text style={styles.linhaMetricaPergunta}>{ind.pergunta}</Text>
                      <Text style={[styles.linhaMetricaValor, { color: veredito.cor }]}>
                        {veredito.texto} ({pctSim}% vs {pctNeg}%)
                      </Text>
                    </View>

                    <BarraRaioXAnimada
                      pctSim={pctSim}
                      corPositiva={veredito.corBarra}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </ScrollRevealView>
  );
}

interface RaioXTurmaSectionProps {
  emojiPrincipal: string;
  totalAvaliacoes: number;
  emojiContagens: Record<string, number>;
  indicadores: IndicadorMetodologia[];
  resultados: EstatisticasResultado;
  analiseTexto: string;
  onAbrirAvaliacao: () => void;
}

export function RaioXTurmaSection(props: RaioXTurmaSectionProps) {
  return (
    <View style={styles.wrapper}>
      <EmojiVibeSection
        emojiPrincipal={props.emojiPrincipal}
        totalAvaliacoes={props.totalAvaliacoes}
        emojiContagens={props.emojiContagens}
      />
      <ExperienciaSalaSection
        totalAvaliacoes={props.totalAvaliacoes}
        indicadores={props.indicadores}
        resultados={props.resultados}
        analiseTexto={props.analiseTexto}
        onAbrirAvaliacao={props.onAbrirAvaliacao}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  faixaEmoji: {
    width: '100%',
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 34,
    gap: 20,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  containerCompacto: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingTop: 26,
    paddingBottom: 12,
  },
  containerCompactoMobile: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
  },
  caixaConectada: {
    width: '100%',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 22,
    gap: 16,
    ...sombra(4),
  },
  caixaConectadaMobile: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
  },
  vibeDestaqueSemFundo: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease' } as object)
      : {}),
  },
  hoverLift: {
    transform: [{ translateY: -4 }],
  },
  destaqueBadge: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    ...sombra(2),
  },
  destaqueBadgeTxt: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  totalAvaliacoesTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  quadroSegmentado: {
    width: '100%',
    maxWidth: 920,
    alignSelf: 'center',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 16,
    justifyContent: 'center',
    gap: 10,
    ...sombra(3),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  segmentadoTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  quadroTitulo: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  segmentadoTotalTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.secondary,
  },
  barraSegmentadaWrap: {
    flexDirection: 'row',
    height: 26,
    gap: 4,
    width: '100%',
  },
  blocoSegmentado: {
    height: '100%',
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  legendaVibesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  legendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    borderRadius: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  legendaItemAtivo: {
    borderColor: theme.colors.dark,
    backgroundColor: '#FEF9C3',
  },
  legendaDot: {
    width: 9,
    height: 9,
    borderRadius: 2,
  },
  legendaBadge: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  legendaCount: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  faixaExperiencia: {
    width: '100%',
    backgroundColor: theme.colors.white,
  },
  experienciaGrid: {
    gap: 20,
  },
  colMetricas: {
    gap: 16,
    justifyContent: 'center',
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
    alignSelf: 'center',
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
  analiseBlocoSemBorda: {
    backgroundColor: '#FAF9F5',
    borderRadius: 8,
    padding: 18,
    gap: 8,
  },
  analiseTitulo: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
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
  desfechoCard: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 16,
    gap: 10,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  desfechoTopoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  desfechoPctDestaque: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#065F46',
  },
  desfechoInsightTitulo: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  desfechoInsightDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    lineHeight: 18,
  },
  desfechoLegenda: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  desfechoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pontoCor: {
    width: 10,
    height: 10,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  desfechoLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  btnAvaliarFull: {
    width: '100%',
  },
  relatorioCard: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 24,
    gap: 22,
    justifyContent: 'center',
    ...sombra(5),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  relatorioCardFullHeight: {
    ...(Platform.OS === 'web'
      ? ({ height: '100%' } as object)
      : {}),
  },
  relatorioTopo: {
    alignItems: 'center',
    gap: 8,
  },
  relatorioTitulo: {
    fontSize: 21,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  relatorioSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: theme.colors.gray,
    textAlign: 'center',
  },
  perguntasListaVertical: {
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 20,
  },
  linhaMetricaMinimal: {
    gap: 8,
  },
  linhaMetricaTopo: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  linhaMetricaPergunta: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.dark,
    flexShrink: 1,
  },
  linhaMetricaValor: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  linhaMetricaBarra: {
    position: 'relative',
    width: '100%',
    height: 13,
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
