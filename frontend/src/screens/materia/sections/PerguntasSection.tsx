import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { theme } from '../../../constants/theme';
import { useInView } from '../../../hooks/useInView';
import type { MateriaDetalhe } from '../../../types/materia';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { sombra } from '../estilos';
import { TituloSecao } from './TituloSecao';

interface PerguntasSectionProps {
  materia: MateriaDetalhe;
}

interface PerguntaItem {
  pergunta: string;
  resposta: string;
}

export function PerguntasSection({ materia }: PerguntasSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const empilhado = width < 940;
  const [indiceAberto, setIndiceAberto] = useState<number | null>(0);
  const [secaoRef, visivel] = useInView<View>({ threshold: 0.12 });

  const nomeMateria = formatarNomeProfessor(materia.nome);

  const perguntas: PerguntaItem[] = useMemo(() => {
    const totalPre = materia.pre_requisitos.length;
    const codigosPre = materia.pre_requisitos.map((r) => r.codigo).join(', ');

    return [
      {
        pergunta: `Qual é a carga horária de ${nomeMateria}?`,
        resposta: `${nomeMateria} tem ${materia.carga_horaria} horas de carga horária e vale ${materia.creditos} ${materia.creditos === 1 ? 'crédito' : 'créditos'}.`,
      },
      {
        pergunta: `${nomeMateria} tem pré-requisitos?`,
        resposta:
          totalPre > 0
            ? `Sim, constam ${totalPre} pré-requisito(s) no catálogo (${codigosPre}). Confira a árvore de condições na seção de Requisitos acima.`
            : `Não constam pré-requisitos obrigatórios listados para ${nomeMateria}. Ainda assim, vale confirmar no SIGAA no momento da matrícula.`,
      },
      {
        pergunta: 'O que vale a pena revisar antes de começar?',
        resposta:
          materia.resumo_ia?.dicas_preparo ||
          'Dê uma olhada nos tópicos principais da ementa e revise a base das disciplinas anteriores da mesma área.',
      },
      {
        pergunta: 'Onde confirmo horários, salas e vagas?',
        resposta:
          'Na seção Turmas logo abaixo você encontra os horários, salas e vagas sincronizados do SIGAA. Para reserva de vagas por curso, consulte também o portal oficial do SIGAA.',
      },
      {
        pergunta: 'Como compartilho minha experiência na matéria?',
        resposta:
          'As avaliações e comentários anônimos ficam vinculados à página de cada turma. Em breve você poderá enviar seu relato diretamente por lá.',
      },
    ];
  }, [materia, nomeMateria]);

  return (
    <View ref={secaoRef} style={[styles.faixaExterna, isMobile && styles.faixaExternaMobile]}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <View style={[styles.grid, empilhado && styles.gridEmpilhado]}>
          <View style={[styles.colunaEsquerda, empilhado && styles.colunaEmpilhada]}>
            <TituloSecao
              tag="06 / PERGUNTAS FREQUENTES"
              corTag={theme.colors.warning}
              titulo={`Dúvidas sobre ${nomeMateria}`}
              subtitulo="Respostas rápidas para planejar a matrícula e se preparar para a matéria."
            />
          </View>

          <View style={[styles.colunaDireita, empilhado && styles.colunaEmpilhada]}>
            {perguntas.map((item, idx) => {
              const aberto = indiceAberto === idx;
              return (
                <Pressable
                  key={item.pergunta}
                  onPress={() => setIndiceAberto(aberto ? null : idx)}
                  style={[
                    styles.item,
                    aberto && styles.itemAberto,
                    visivel && Platform.OS === 'web'
                      ? ({
                          animationName: 'cartoonPopIn',
                          animationDuration: '0.52s',
                          animationTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                          animationDelay: `${idx * 90}ms`,
                          animationFillMode: 'both',
                        } as object)
                      : null,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: aberto }}
                >
                  <View style={styles.linhaTopo}>
                    <Text style={styles.pergunta}>{item.pergunta}</Text>
                    <View style={[styles.botaoMais, aberto && styles.botaoMaisAberto]}>
                      <Text style={styles.textoBotaoMais}>{aberto ? '−' : '+'}</Text>
                    </View>
                  </View>
                  {aberto ? <Text style={styles.resposta}>{item.resposta}</Text> : null}
                </Pressable>
              );
            })}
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
    paddingVertical: 52,
  },
  faixaExternaMobile: {
    paddingTop: 32,
    paddingBottom: 44,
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
  grid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 40,
  },
  gridEmpilhado: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 20,
  },
  colunaEsquerda: {
    flex: 0.85,
  },
  colunaDireita: {
    flex: 1.25,
    width: '100%',
    gap: 10,
  },
  colunaEmpilhada: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
  },
  item: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 10,
    ...sombra(3),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  itemAberto: {
    backgroundColor: '#FAF9F5',
    ...sombra(4),
  },
  linhaTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pergunta: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  botaoMais: {
    width: 26,
    height: 26,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoMaisAberto: {
    backgroundColor: theme.colors.warning,
  },
  textoBotaoMais: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 17,
  },
  resposta: {
    fontSize: 13.5,
    lineHeight: 20,
    color: theme.colors.text.secondary,
  },
});
