import React from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { theme } from '../../../constants/theme';
import type { MateriaDetalhe } from '../../../types/materia';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { sombra } from '../estilos';
import { TituloSecao } from './TituloSecao';

interface FeedbacksSectionProps {
  materia: MateriaDetalhe;
}

const ITENS_FALLBACK = [
  'Acompanhe a ementa desde as primeiras semanas para não acumular conteúdo antes da primeira prova.',
  'Resolva as listas recomendadas pelo docente e compare os estilos de cobrança entre as turmas.',
  'Confira os pré-requisitos e reserve horários compatíveis na grade para evitar choques.',
];

function quebrarItem(texto: string): { titulo: string; descricao: string | null } {
  const separador = texto.indexOf(':');
  if (separador > 4 && separador < 56) {
    return {
      titulo: texto.slice(0, separador).trim(),
      descricao: texto.slice(separador + 1).trim(),
    };
  }
  return { titulo: texto, descricao: null };
}

export function FeedbacksSection({ materia }: FeedbacksSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const empilhado = width < 960;

  const nomeMateria = formatarNomeProfessor(materia.nome);
  const brutoEsperar: unknown = materia.resumo_ia?.o_que_esperar;
  const listaEsperar = Array.isArray(brutoEsperar)
    ? brutoEsperar.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : typeof brutoEsperar === 'string'
      ? brutoEsperar
          .split(/\n+/)
          .map((item) => item.replace(/^[-•*\d.)\s]+/, '').trim())
          .filter(Boolean)
      : [];
  const itens = listaEsperar.length > 0 ? listaEsperar.slice(0, 3) : ITENS_FALLBACK;

  const dicaTexto =
    materia.resumo_ia?.dicas_preparo ||
    'Revise os conceitos básicos dos pré-requisitos antes da primeira aula e acompanhe o cronograma no SIGAA.';

  return (
    <View style={styles.faixaExterna}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <View
          style={[
            styles.caixaTracejada,
            isMobile && styles.caixaTracejadaMobile,
            Platform.OS === 'web' ? ({ borderStyle: 'dashed' } as object) : null,
          ]}
        >
          <TituloSecao
            tag="02 / FEEDBACKS DA MATÉRIA"
            corTag={theme.colors.secondary}
            corTextoTag={theme.colors.white}
            titulo={`Como é cursar ${nomeMateria}?`}
            subtitulo="Segundo as opiniões dos outros alunos sobre as turmas..."
            centralizado
          />

          <View style={[styles.grid, empilhado && styles.gridEmpilhado]}>
            {/* Coluna esquerda: O que você vai enfrentar */}
            <View style={[styles.colunaEsquerda, empilhado && styles.colunaEmpilhada]}>
              <Text style={styles.subtituloColuna}>O que você vai enfrentar</Text>
              <View style={styles.lista}>
                {itens.map((item, idx) => {
                  const { titulo, descricao } = quebrarItem(item);
                  return (
                    <View key={idx} style={styles.itemLinha}>
                      <View style={styles.numeroBadge}>
                        <Text style={styles.numeroTexto}>
                          {String(idx + 1).padStart(2, '0')}
                        </Text>
                      </View>
                      <View style={styles.itemTextos}>
                        <Text style={styles.itemTitulo}>{titulo}</Text>
                        {descricao ? (
                          <Text style={styles.itemDescricao}>{descricao}</Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Coluna direita: Cartão azul de dica + Panorama sobreposto */}
            <View style={[styles.colunaDireita, empilhado && styles.colunaDireitaEmpilhada]}>
              <View style={styles.cartaoDica}>
                <View style={styles.pilulaDica}>
                  <Text style={styles.textoPilulaDica}>DICA DE PREPARAÇÃO</Text>
                </View>
                <Text style={styles.tituloDica}>Antes da primeira aula</Text>
                <Text style={styles.textoDica}>{dicaTexto}</Text>
              </View>

              <View style={[styles.cartaoPanorama, empilhado && styles.cartaoPanoramaEmpilhado]}>
                <Text style={styles.rotuloPanorama}>PANORAMA</Text>
                {(() => {
                  const panorama = materia.panorama_avaliacoes;
                  const temDados = Boolean(panorama && panorama.total_avaliacoes > 0);
                  return (
                    <>
                      <View style={styles.metricasPanorama}>
                        <View style={styles.metricaPanoramaItem}>
                          <Text style={styles.metricaPanoramaValor}>
                            {temDados && panorama?.didatico_percentual !== null
                              ? `${panorama?.didatico_percentual}%`
                              : '—'}
                          </Text>
                          <Text style={styles.metricaPanoramaLabel}>Didático</Text>
                        </View>
                        <View style={styles.metricaPanoramaItem}>
                          <Text style={styles.metricaPanoramaValor}>
                            {temDados && panorama?.dificuldade_label
                              ? panorama.dificuldade_label
                              : '—'}
                          </Text>
                          <Text style={styles.metricaPanoramaLabel}>Dificuldade</Text>
                        </View>
                        <View style={styles.metricaPanoramaItem}>
                          <Text style={styles.metricaPanoramaValor}>
                            {temDados && panorama?.moleza_percentual !== null
                              ? `${panorama?.moleza_percentual}%`
                              : '—'}
                          </Text>
                          <Text style={styles.metricaPanoramaLabel}>Aprovação</Text>
                        </View>
                      </View>
                      <Text style={[styles.avisoPanorama, empilhado && styles.textoCentralizado]}>
                        {temDados
                          ? `Baseado em ${panorama!.total_avaliacoes} ${
                              panorama!.total_avaliacoes === 1
                                ? 'avaliação real'
                                : 'avaliações reais'
                            } das turmas.`
                          : 'Ainda sem avaliações nas turmas. Avalie uma turma e ganhe +10 U$!'}
                      </Text>
                    </>
                  );
                })()}
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  faixaExterna: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingVertical: 36,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
  },
  containerMobile: {
    paddingHorizontal: 16,
  },
  caixaTracejada: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 34,
  },
  caixaTracejadaMobile: {
    padding: 20,
  },
  grid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 32,
  },
  gridEmpilhado: {
    flexDirection: 'column',
    gap: 24,
  },
  colunaEsquerda: {
    flex: 1.15,
    gap: 16,
  },
  colunaEmpilhada: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
  },
  subtituloColuna: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  lista: {
    gap: 14,
  },
  itemLinha: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  numeroBadge: {
    width: 28,
    height: 28,
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  numeroTexto: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  itemTextos: {
    flex: 1,
    gap: 3,
  },
  itemTitulo: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.dark,
    lineHeight: 20,
  },
  itemDescricao: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.text.secondary,
  },
  colunaDireita: {
    flex: 1,
    width: '100%',
    alignItems: 'flex-end',
  },
  colunaDireitaEmpilhada: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
    alignItems: 'center',
  },
  textoCentralizado: {
    textAlign: 'center',
  },
  cartaoDica: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 22,
    paddingBottom: 38,
    gap: 10,
    ...sombra(5),
  },
  pilulaDica: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  textoPilulaDica: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  tituloDica: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.white,
  },
  textoDica: {
    fontSize: 13.5,
    lineHeight: 20,
    color: 'rgba(255, 255, 255, 0.92)',
  },
  cartaoPanorama: {
    width: '86%',
    marginTop: -22,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 16,
    gap: 10,
    ...sombra(4),
  },
  cartaoPanoramaEmpilhado: {
    width: '100%',
    marginTop: 14,
  },
  rotuloPanorama: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.9,
  },
  metricasPanorama: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  metricaPanoramaItem: {
    flex: 1,
    gap: 2,
  },
  metricaPanoramaValor: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  metricaPanoramaLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  avisoPanorama: {
    fontSize: 11,
    color: theme.colors.text.secondary,
  },
});
