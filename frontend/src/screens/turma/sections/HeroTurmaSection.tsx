import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { theme } from '../../../constants/theme';
import type { MateriaDetalhe, ProfessorResumo } from '../../../types/materia';
import type { ProfessorProfile } from '../../../types/professor';
import { formatarNomeDepartamentoLimpo, formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { coresMateria, sombra } from '../../materia/estilos';
import { IconeCapelo, IconeDocumento, IconeRelogio, IconeVoltar } from '../../materia/icones';
import { AvatarDocente } from '../../materia/sections/AvatarDocente';

const IMG_UNB = require('../../../../assets/unb-foto.png');

export type SecaoTurma = 'turmas-ofertadas' | 'vibe' | 'comentarios';

interface HeroTurmaSectionProps {
  materia: MateriaDetalhe;
  professores: ProfessorResumo[];
  perfilProfessor: ProfessorProfile | null;
  semestreBadge: string;
  turmasCount: number;
  palavrasChave: string[];
  onVoltar?: () => void;
  onAcessarProfessor?: (slug: string) => void;
  onAbrirAvaliacao: () => void;
}

const CORES_HASHTAG = [
  { bg: '#FFFFFF', text: theme.colors.dark },
  { bg: '#FAE100', text: theme.colors.dark },
  { bg: '#009E60', text: theme.colors.white },
  { bg: '#5B4E00', text: theme.colors.white },
  { bg: '#1F1F1F', text: theme.colors.white },
];

function BlocoMetricaTurma({
  valor,
  rotulo,
  subrotulo,
  cor,
  corTexto = theme.colors.dark,
  icone,
  rotacao = '0deg',
  deslocamentoX = 0,
  sobreposicaoTop = 0,
  zIndexBase = 1,
}: {
  valor: string;
  rotulo: string;
  subrotulo: string;
  cor: string;
  corTexto?: string;
  icone: React.ReactNode;
  rotacao?: string;
  deslocamentoX?: number;
  sobreposicaoTop?: number;
  zIndexBase?: number;
}) {
  const [hover, setHover] = useState(false);

  return (
    <Pressable
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={[
        styles.metricaCard,
        {
          backgroundColor: cor,
          marginTop: sobreposicaoTop,
          zIndex: hover ? 20 : zIndexBase,
          transform: hover
            ? [{ translateX: 0 }, { translateY: -5 }, { rotate: '0deg' }, { scale: 1.02 }]
            : [{ translateX: deslocamentoX }, { rotate: rotacao }],
        } as object,
        hover && styles.metricaCardHover,
      ]}
    >
      <View style={styles.metricaEsquerda}>
        <View style={styles.metricaIcone}>{icone}</View>
        <Text style={[styles.metricaValor, { color: corTexto }]}>{valor}</Text>
      </View>
      <View style={styles.metricaTextos}>
        <Text style={[styles.metricaRotulo, { color: corTexto }]}>{rotulo}</Text>
        <Text style={[styles.metricaSubrotulo, { color: corTexto }]} numberOfLines={1}>
          {subrotulo}
        </Text>
      </View>
    </Pressable>
  );
}

export function HeroTurmaSection({
  materia,
  professores,
  perfilProfessor,
  semestreBadge,
  turmasCount,
  onVoltar,
  onAcessarProfessor,
  onAbrirAvaliacao,
}: HeroTurmaSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;
  const [profCardHover, setProfCardHover] = useState(false);
  const [resumoHover, setResumoHover] = useState(false);

  const nomeMateria = formatarNomeProfessor(materia.nome);
  const deptoNome = formatarNomeDepartamentoLimpo(
    perfilProfessor?.departamento?.nome ?? materia.departamento?.nome,
  );
  const deptoCodigo =
    perfilProfessor?.departamento?.codigo ?? materia.departamento?.codigo ?? 'UNB';

  const profPrincipal = professores[0];

  return (
    <View style={styles.wrapper}>
      {/* Capa fotográfica full-width */}
      <View style={[styles.capaContainer, isMobile && styles.capaContainerMobile]}>
        <Image
          source={IMG_UNB}
          style={styles.capaImagem}
          resizeMode="cover"
          accessibilityLabel="Foto ilustrativa do campus UnB"
        />
        <View style={styles.capaOverlay} />

        <View style={[styles.capaControles, isMobile && styles.capaControlesMobile]}>
          {onVoltar ? (
            <CartoonButton
              variant="white"
              size="sm"
              icon={<IconeVoltar />}
              onPress={onVoltar}
              accessibilityLabel="Voltar para matéria"
            >
              Voltar para matéria
            </CartoonButton>
          ) : (
            <View />
          )}

          <View style={styles.badgeSemestreCapa}>
            <Text style={styles.badgeSemestreCapaTxt}>SEMESTRE {semestreBadge}</Text>
          </View>
        </View>
      </View>

      {/* Cabeçalho principal */}
      <View style={styles.faixaCabecalho}>
        <View style={[styles.container, isMobile && styles.containerMobile]}>
          <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
            {/* Coluna Esquerda */}
            <View style={[styles.colEsquerda, isDesktop && styles.colEsquerdaDesktop]}>
              <View style={styles.tagRow}>
                <View style={styles.tagMateria}>
                  <Text style={styles.textoTagMateria}>
                    AVALIAÇÕES • MATÉRIA COM DOCENTE ({turmasCount}{' '}
                    {turmasCount === 1 ? 'TURMA' : 'TURMAS'})
                  </Text>
                </View>
              </View>

              {onVoltar ? (
                <Pressable
                  onPress={onVoltar}
                  accessibilityRole="button"
                >
                  <Text
                    style={[styles.tituloMateria, isMobile && styles.tituloMateriaMobile]}
                    accessibilityRole="header"
                    >
                    [{materia.codigo_materia}] {nomeMateria}
                  </Text>
                </Pressable>) : null}

              <View style={styles.deptoLinha}>
                <IconeCapelo tamanho={16} cor={theme.colors.darkCharcoal} />
                <Text style={styles.textoDepto}>
                  {deptoCodigo} {deptoNome ? `- ${deptoNome.toUpperCase()}` : ''} • BRASÍLIA
                </Text>
              </View>
              {/* Card destacando que esta tela é a matéria ministrada por ESTE professor */}
              {professores.length > 0 ? (
                <View
                  // @ts-expect-error - eventos de mouse no react-native-web
                  onMouseEnter={() => setProfCardHover(true)}
                  onMouseLeave={() => setProfCardHover(false)}
                  style={[styles.profDestaqueCard, profCardHover && styles.cardHoverLift]}
                >
                  <View style={styles.profDestaqueInfo}>
                    <Text style={styles.profDestaqueKicker}>
                      MATÉRIA MINISTRADA POR
                    </Text>
                    <View style={styles.listaProfessores}>
                      {professores.map((prof, idx) => {
                        const nomeProf = formatarNomeProfessor(prof.nome_completo);
                        return (
                          <Pressable
                            key={prof.slug}
                            disabled={!onAcessarProfessor}
                            onPress={() => onAcessarProfessor?.(prof.slug)}
                            style={({ pressed }) => [
                              styles.profLinkWrap,
                              pressed && styles.profLinkHover,
                            ]}
                          >
                            <Text style={styles.subtituloProfessor}>
                              {idx > 0 ? '• ' : ''}
                              Prof. {nomeProf} →
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              ) : (
                <Text style={styles.subtituloProfessor}>Docente a definir</Text>
              )}

              {/* Sumário / Resumo padrão da matéria no lugar das palavras-chave */}
              <View
                // @ts-expect-error - eventos de mouse no react-native-web
                onMouseEnter={() => setResumoHover(true)}
                onMouseLeave={() => setResumoHover(false)}
                style={[styles.blocoResumoMateria, resumoHover && styles.resumoHoverLift]}
              >
                <View style={styles.resumoTopo}>
                  <View style={styles.resumoBadge}>
                    <Text style={styles.resumoBadgeTxt}>RESUMO DA MATÉRIA</Text>
                  </View>
                  <Text style={styles.resumoCodigo}>{materia.codigo_materia}</Text>
                </View>
                <Text style={styles.resumoParagrafo}>
                  Resumo padrão da disciplina: em breve este espaço trará uma síntese editorial dos
                  principais conteúdos da ementa, pré-requisitos práticos e dinâmica geral desta
                  matéria na UnB.
                </Text>
              </View>
            </View>

            {/* Coluna Direita: Título do semestre + Métricas da matéria + CTA Avaliar */}
            <View style={[styles.colDireita, isDesktop && styles.colDireitaDesktop]}>
              <View style={styles.colDireitaHeader}>
                <Text style={styles.colDireitaTitulo}>DADOS DA OFERTA</Text>
                <View style={styles.semestreTagInline}>
                  <Text style={styles.semestreTagInlineTxt}>SEMESTRE {semestreBadge}</Text>
                </View>
              </View>

              <BlocoMetricaTurma
                valor={String(materia.creditos).padStart(2, '0')}
                rotulo="CRÉDITOS"
                subrotulo="Créditos da disciplina"
                cor={theme.colors.warning}
                icone={<IconeDocumento tamanho={16} cor={theme.colors.dark} />}
                rotacao={isDesktop ? '-1.8deg' : '0deg'}
                deslocamentoX={isDesktop ? -6 : 0}
                sobreposicaoTop={0}
                zIndexBase={1}
              />
              <BlocoMetricaTurma
                valor={`${materia.carga_horaria}h`}
                rotulo="CARGA HORÁRIA"
                subrotulo="Carga horária total"
                cor={coresMateria.horas}
                icone={<IconeRelogio tamanho={16} cor={theme.colors.dark} />}
                rotacao={isDesktop ? '1.6deg' : '0deg'}
                deslocamentoX={isDesktop ? 8 : 0}
                sobreposicaoTop={isDesktop ? -6 : 0}
                zIndexBase={2}
              />
              <BlocoMetricaTurma
                valor={String(turmasCount).padStart(2, '0')}
                rotulo="TURMAS DO DOCENTE"
                subrotulo={`Ofertas em ${semestreBadge}`}
                cor={theme.colors.secondary}
                corTexto={theme.colors.white}
                icone={<IconeCapelo tamanho={16} cor={theme.colors.white} />}
                rotacao={isDesktop ? '-1.2deg' : '0deg'}
                deslocamentoX={isDesktop ? -4 : 0}
                sobreposicaoTop={isDesktop ? -6 : 0}
                zIndexBase={3}
              />

              <CartoonButton
                variant="primary"
                size="md"
                style={styles.botaoAvaliarTopo}
                onPress={onAbrirAvaliacao}
              >
                AVALIAR MATÉRIA →
              </CartoonButton>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  capaContainer: {
    width: '100%',
    height: 170,
    position: 'relative',
    backgroundColor: theme.colors.dark,
    overflow: 'hidden',
  },
  capaContainerMobile: {
    height: 135,
  },
  capaImagem: {
    width: '100%',
    height: '100%',
  },
  capaOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 20, 0.22)',
  },
  capaControles: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    maxWidth: 1400,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  capaControlesMobile: {
    paddingHorizontal: 16,
  },
  badgeSemestreCapa: {
    backgroundColor: theme.colors.danger,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...sombra(2),
  },
  badgeSemestreCapaTxt: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  faixaCabecalho: {
    width: '100%',
    backgroundColor: '#FAF9F5',
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingTop: 26,
    paddingBottom: 28,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 22,
  },
  grid: {
    gap: 24,
  },
  gridDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 36,
  },
  colEsquerda: {
    flex: 1,
    gap: 12,
  },
  colEsquerdaDesktop: {
    flex: 1.35,
  },
  colDireita: {
    width: '100%',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 20,
  },
  colDireitaDesktop: {
    width: 368,
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(31, 31, 31, 0.16)',
    paddingLeft: 28,
  },
  colDireitaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  colDireitaTitulo: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  semestreTagInline: {
    backgroundColor: theme.colors.danger,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  semestreTagInlineTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  tagMateria: {
    backgroundColor: '#1349EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...sombra(2),
  },
  textoTagMateria: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.7,
  },
  tagPorProfessor: {
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 3,
    ...sombra(2),
  },
  textoTagPorProfessor: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  tituloMateria: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 40,
    letterSpacing: -0.6,
  },
  tituloMateriaMobile: {
    fontSize: 26,
    lineHeight: 31,
  },
  profDestaqueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.secondary,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  cardHoverLift: {
    transform: [{ translateY: -3 }],
    ...sombra(4),
  },
  profAvataresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profDestaqueInfo: {
    flex: 1,
    gap: 2,
  },
  profDestaqueKicker: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  listaProfessores: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  profLinkWrap: {
    alignSelf: 'flex-start',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  profLinkHover: {
    opacity: 0.8,
  },
  subtituloProfessor: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.secondary,
    textDecorationLine: 'underline',
  },
  deptoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textoDepto: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  linkMateriaPropria: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  linkMateriaPropriaPressed: {
    transform: [{ translateY: 1 }],
  },
  linkMateriaPropriaTxt: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  hashtagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hashtagChip: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...sombra(2),
  },
  hashtagTexto: {
    fontSize: 12,
    fontWeight: '900',
  },
  metricaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...sombra(3),
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease',
        } as object)
      : {}),
  },
  metricaCardHover: {
    ...sombra(6),
  },
  metricaEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricaIcone: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricaValor: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  metricaTextos: {
    flex: 1,
    alignItems: 'flex-end',
  },
  metricaRotulo: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  metricaSubrotulo: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.88,
  },
  botaoAvaliarTopo: {
    width: '100%',
    marginTop: 4,
  },
  blocoResumoMateria: {
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(31, 31, 31, 0.16)',
    gap: 8,
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease' } as object)
      : {}),
  },
  resumoHoverLift: {
    transform: [{ translateY: -2 }],
  },
  resumoTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resumoBadge: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
    ...sombra(2),
  },
  resumoBadgeTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  resumoCodigo: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  resumoParagrafo: {
    fontSize: 14.5,
    lineHeight: 22,
    color: theme.colors.darkCharcoal,
  },
});
