import React, { useMemo, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CheckCircle2, RotateCcw } from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { theme } from '../../../constants/theme';
import type { MateriaDetalhe } from '../../../types/materia';
import {
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
} from '../../../utils/formatadorTexto';
import { semestreAtual } from '../../../utils/horario';
import { estiloNivelEnsino } from '../../../utils/nivelEnsino';
import { coresMateria, sombra } from '../estilos';
import { IconeCapelo, IconeDocumento, IconeRelogio, IconeVoltar } from '../icones';
import type { SecaoMateria } from './TituloSecao';

const IMG_UNB = require('../../../../assets/unb-foto.png');
const IMG_CEILANDIA = IMG_UNB;
const IMG_MINHOCAO = IMG_UNB;

const DEPTOS_MINHOCAO = new Set([
  'CIC', 'MAT', 'EST', 'IFD', 'IQD', 'IB', 'ICH', 'IL', 'IPOL',
  'ICS', 'IGD', 'FAU', 'IDA', 'FD', 'FE', 'FCI', 'FS', 'FM',
  'FACE', 'FAC', 'FT', 'ICB', 'CEL', 'CEN', 'CIS', 'DAN', 'ECO',
  'ENF', 'FIL', 'GEA', 'HIS', 'LAT', 'LET', 'LIP', 'MUS', 'NUT',
  'PED', 'PSI', 'SER', 'SOL', 'TEO', 'VIS',
]);

function selecionarCapaDepartamento(
  codigoDepto?: string,
  nomeDepto?: string,
): { source: ImageSourcePropType; legenda: string } {
  const cod = (codigoDepto ?? '').toUpperCase().trim();
  const nome = (nomeDepto ?? '').toUpperCase();

  if (cod === 'FCE' || nome.includes('CEILÂNDIA') || nome.includes('CEILANDIA')) {
    return { source: IMG_CEILANDIA, legenda: 'CAMPUS CEILÂNDIA • FCE' };
  }
  if (DEPTOS_MINHOCAO.has(cod) || nome.includes('DARCY') || nome.includes('ICC')) {
    return { source: IMG_MINHOCAO, legenda: 'ICC / MINHOCÃO • DARCY RIBEIRO' };
  }
  return { source: IMG_UNB, legenda: 'UNIVERSIDADE DE BRASÍLIA • UNB' };
}

function extrairTopicos(materia: MateriaDetalhe): string[] {
  const chave = materia.resumo_ia?.topicos_chave;
  if (Array.isArray(chave) && chave.length > 0) {
    return chave.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 6);
  }
  if (!materia.ementa) return [];
  const limpo = materia.ementa.replace(/\r?\n/g, ' ').trim();
  return limpo
    .split(/[;.]\s+/)
    .map((p) => p.replace(/\.$/, '').trim())
    .filter((p) => p.length >= 4 && p.length <= 44)
    .slice(0, 6);
}

function paragrafos(texto: string): string[] {
  return texto
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean);
}

interface BlocoMetricasProps {
  valor: string;
  rotulo: string;
  subrotulo: string;
  cor: string;
  corTexto?: string;
  icone: React.ReactNode;
}

function BlocoMetricas({
  valor,
  rotulo,
  subrotulo,
  cor,
  corTexto = theme.colors.dark,
  icone,
}: BlocoMetricasProps) {
  return (
    <View style={[styles.metricaCard, { backgroundColor: cor }]}>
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
    </View>
  );
}

interface CabecalhoMateriaProps {
  materia: MateriaDetalhe;
  secaoAtiva?: SecaoMateria;
  mostrarTurmas?: boolean;
  statusMateriaAluno?: 'avaliada' | 'cursada' | 'nao_feita';
  onAbrirJaFiz?: () => void;
  onVoltar?: () => void;
  onRolarParaSecao?: (secao: SecaoMateria) => void;
}

export function CabecalhoMateria({
  materia,
  secaoAtiva = 'ementa',
  mostrarTurmas = true,
  statusMateriaAluno = 'nao_feita',
  onAbrirJaFiz,
  onVoltar,
  onRolarParaSecao,
}: CabecalhoMateriaProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isCompacto = width < 980;
  const semestres = [...new Set((materia.turmas ?? []).map((t) => t.semestre).filter(Boolean))].sort().reverse();
  const semestre = semestres[0] || semestreAtual();
  const totalTurmas = (materia.turmas ?? []).filter((t) => t.semestre === semestre).length;
  const nomeMateriaFormatado = formatarNomeProfessor(materia.nome);
  const nomeDeptoFormatado = formatarNomeDepartamentoLimpo(materia.departamento?.nome);
  const capa = selecionarCapaDepartamento(materia.departamento?.codigo, materia.departamento?.nome);
  const nivelVisual = estiloNivelEnsino(materia.nivel_de_ensino, materia.nome);

  const temResumoIA = Boolean(materia.resumo_ia?.resumo_claro);
  const [modoOriginal, setModoOriginal] = useState(false);
  const exibirIA = temResumoIA && !modoOriginal;

  const textoEmenta = exibirIA
    ? (materia.resumo_ia?.resumo_claro ?? '')
    : materia.ementa || 'Ementa não informada pelo departamento no SIGAA.';
  const blocosEmenta = useMemo(() => paragrafos(textoEmenta), [textoEmenta]);
  const topicos = useMemo(() => extrairTopicos(materia), [materia]);

  const linksAncora: { id: SecaoMateria; label: string }[] = [
    { id: 'ementa', label: 'Ementa' },
    { id: 'requisitos', label: 'Requisitos' },
    { id: 'feedbacks', label: 'Como é cursar' },
    { id: 'docentes', label: 'Docentes' },
    { id: 'perguntas', label: 'Perguntas frequentes' },
    ...(mostrarTurmas ? [{ id: 'turmas' as const, label: 'Turmas' }] : []),
  ];

  return (
    <View style={styles.wrapper}>
      {/* Capa fotográfica full-width por departamento */}
      <View style={[styles.capaContainer, isMobile && styles.capaContainerMobile]}>
        <Image
          source={capa.source}
          style={styles.capaImagem}
          resizeMode="cover"
          accessibilityLabel={`Foto ilustrativa do campus: ${capa.legenda}`}
        />
        <View style={styles.capaOverlay} />

        <View style={[styles.capaControles, isMobile && styles.capaControlesMobile]}>
          {onVoltar ? (
            <CartoonButton
              variant="white"
              size="sm"
              icon={<IconeVoltar />}
              onPress={onVoltar}
              accessibilityLabel="Voltar ao catálogo"
            >
              Voltar ao catálogo
            </CartoonButton>
          ) : (
            <View />
          )}
        </View>
      </View>

      {/* Bloco unificado: Cabeçalho + Navegação "Nesta página" + Ementa */}
      <View style={styles.faixaCabecalho}>
        <View style={[styles.container, isMobile && styles.containerMobile]}>
          {/* Linha superior: Título à esquerda + 3 métricas à direita */}
          <View style={[styles.topoGrid, isCompacto && styles.topoGridEmpilhado]}>
            <View style={[styles.colunaTitulo, isCompacto && styles.colunaTituloEmpilhada]}>
              <View style={styles.tagsTopoLinha}>
                <View style={styles.tagMateria}>
                  <Text style={styles.textoTagMateria}>MATÉRIAS</Text>
                </View>
                <View
                  style={[
                    styles.tagMateria,
                    {
                      backgroundColor: nivelVisual.bg,
                      borderColor: nivelVisual.borda,
                    },
                  ]}
                >
                  <Text style={[styles.textoTagMateria, { color: nivelVisual.corTexto }]}>
                    {nivelVisual.rotulo}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.titulo, isMobile && styles.tituloCompacto]}
                accessibilityRole="header"
              >
                [{materia.codigo_materia}] {nomeMateriaFormatado}
              </Text>

              <View style={styles.deptoLinha}>
                <IconeCapelo tamanho={16} cor={theme.colors.darkCharcoal} />
                <Text style={styles.subtituloDepartamento}>
                  {materia.departamento
                    ? `${materia.departamento.codigo} - ${nomeDeptoFormatado.toUpperCase()}`
                    : 'UNIVERSIDADE DE BRASÍLIA'}
                </Text>
              </View>

              {/* Barra "Nesta página" + Ementa abaixo do título, dentro da mesma coluna */}
              <View style={[styles.barraAncoras, isMobile && styles.barraAncorasMobile]}>
                <Text style={styles.rotuloAncoras}>Nesta página</Text>
                <View style={[styles.linksAncoras, isMobile && styles.linksAncorasMobile]}>
                  {linksAncora.map((item) => {
                    const ativa = secaoAtiva === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => onRolarParaSecao?.(item.id)}
                        style={({ pressed }) => [
                          styles.linkAncora,
                          ativa && styles.linkAncoraAtivo,
                          pressed && styles.linkAncoraPressed,
                        ]}
                        accessibilityRole="button"
                      >
                        <Text style={[styles.textoAncora, ativa && styles.textoAncoraAtivo]}>
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={[styles.colunaMetricas, isCompacto && styles.colunaMetricasLarga]}>
              <BlocoMetricas
                valor={String(materia.creditos).padStart(2, '0')}
                rotulo="CRÉDITOS"
                subrotulo="Créditos da disciplina"
                cor={theme.colors.warning}
                icone={<IconeDocumento tamanho={16} cor={theme.colors.dark} />}
              />
              <BlocoMetricas
                valor={`${materia.carga_horaria}h`}
                rotulo="CARGA HORÁRIA"
                subrotulo="Carga horária total"
                cor={coresMateria.horas}
                icone={<IconeRelogio tamanho={16} cor={theme.colors.dark} />}
              />
              <BlocoMetricas
                valor={String(totalTurmas).padStart(2, '0')}
                rotulo="REGISTROS DE TURMA"
                subrotulo={`Na listagem de ${semestre}`}
                cor={theme.colors.secondary}
                corTexto={theme.colors.white}
                icone={<IconeCapelo tamanho={16} cor={theme.colors.white} />}
              />

              {onAbrirJaFiz ? (
                statusMateriaAluno === 'avaliada' ? (
                  <CartoonButton
                    variant="primary"
                    size="md"
                    fullWidth
                    leftIcon={
                      <RotateCcw size={15} color={theme.colors.white} strokeWidth={2.6} />
                    }
                    onPress={onAbrirJaFiz}
                  >
                    REFAZER AVALIAÇÃO
                  </CartoonButton>
                ) : statusMateriaAluno === 'cursada' ? (
                  <CartoonButton
                    variant="primary"
                    size="md"
                    fullWidth
                    leftIcon={
                      <CheckCircle2 size={15} color={theme.colors.white} strokeWidth={2.5} />
                    }
                    showSlideArrow
                    onPress={onAbrirJaFiz}
                  >
                    JÁ CURSEI · AVALIAR
                  </CartoonButton>
                ) : (
                  <CartoonButton
                    variant="primary"
                    size="md"
                    fullWidth
                    showSlideArrow
                    onPress={onAbrirJaFiz}
                  >
                    JÁ FIZ ESTA MATÉRIA
                  </CartoonButton>
                )
              ) : null}
            </View>
          </View>

          {/* Ementa completa abaixo das colunas de título e métricas */}
          {blocosEmenta.length > 0 ? (
            <View nativeID="secao-ementa" style={styles.blocoEmenta}>
              {topicos.length > 0 ? (
                <View style={styles.topicosBloco}>
                  <Text style={styles.rotuloTopicos}>TÓPICOS PRINCIPAIS</Text>
                  <View style={styles.topicosLista}>
                    {topicos.map((topico, idx) => (
                      <View key={`${topico}-${idx}`} style={styles.chipTopico}>
                        <Text style={styles.textoChipTopico}>{topico}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.ementaContinuacao}>
                {blocosEmenta.map((p, i) => (
                  <Text key={i} style={styles.textoEmenta}>
                    {p}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}

            {temResumoIA ? (
              <View style={styles.rodapeEmenta}>
                <Pressable
                  onPress={() => setModoOriginal((prev) => !prev)}
                  style={styles.botaoAlternarIA}
                  accessibilityRole="button"
                >
                  <Text style={styles.textoAlternarIA}>
                    {modoOriginal ? '✦ VER RESUMO IA' : 'VER ORIGINAL SIGAA'}
                  </Text>
                </Pressable>
                {exibirIA ? (
                  <Text style={styles.notaIA}>
                    Ementa sintetizada por IA a partir do texto oficial do SIGAA.
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    backgroundColor: '#FAF9F5',
  },
  capaContainer: {
    width: '100%',
    height: 190,
    position: 'relative',
    backgroundColor: theme.colors.dark,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    overflow: 'hidden',
  },
  capaContainerMobile: {
    height: 145,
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
    backgroundColor: 'rgba(15, 23, 20, 0.25)',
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
  capaBadgesDireita: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  badgeCampusCapa: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...sombra(2),
  },
  textoBadgeCapa: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  faixaCabecalho: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 30,
    gap: 20,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 24,
  },
  topoGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 28,
  },
  topoGridEmpilhado: {
    flexDirection: 'column',
    gap: 20,
  },
  colunaTitulo: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 10,
  },
  colunaTituloEmpilhada: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
  },
  tagsTopoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagMateria: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 4,
    ...sombra(2),
  },
  textoTagMateria: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 1,
  },
  titulo: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 40,
    letterSpacing: -0.7,
  },
  tituloCompacto: {
    fontSize: 25,
    lineHeight: 31,
  },
  deptoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtituloDepartamento: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.text.secondary,
    letterSpacing: 0.4,
  },
  colunaMetricas: {
    width: 340,
    gap: 10,
  },
  colunaMetricasLarga: {
    width: '100%',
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
  barraAncoras: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 6,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: theme.colors.lightGray,
  },
  barraAncorasMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
  },
  rotuloAncoras: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
    marginRight: 4,
  },
  linksAncoras: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
  },
  linksAncorasMobile: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
    gap: 10,
  },
  linkAncora: {
    paddingVertical: 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  linkAncoraAtivo: {
    borderBottomColor: theme.colors.dark,
  },
  linkAncoraPressed: {
    opacity: 0.7,
  },
  textoAncora: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  textoAncoraAtivo: {
    fontWeight: '900',
    color: theme.colors.dark,
  },
  botaoAlternarIA: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...sombra(2),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  textoAlternarIA: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  blocoEmenta: {
    width: '100%',
    gap: 12,
  },
  topicosBloco: {
    gap: 8,
  },
  rotuloTopicos: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.8,
  },
  topicosLista: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipTopico: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textoChipTopico: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  ementaContinuacao: {
    width: '100%',
    gap: 10,
  },
  rodapeEmenta: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 4,
  },
  notaIA: {
    fontSize: 12,
    fontStyle: 'italic',
    color: theme.colors.text.secondary,
  },
  textoEmenta: {
    fontSize: 15,
    lineHeight: 24,
    color: theme.colors.text.primary,
  },
});
