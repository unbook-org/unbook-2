import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  BarChart3,
  Check,
  Flag,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trophy,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import { theme } from '../../../constants/theme';
import { semestreAtual } from '../../../utils/horario';
import { sombra } from '../../materia/estilos';
import { TituloSecao } from '../../materia/sections/TituloSecao';
import type { AvaliacaoTurmaComentario } from '../types';

interface ComentariosTurmaSectionProps {
  comentarios: AvaliacaoTurmaComentario[];
  onAdicionarComentario: (novo: { texto: string; nota: number; semestre: string }) => void;
  onReagirComentario: (id: string, tipo: 'like' | 'dislike') => void;
}

type Ordenacao = 'recentes' | 'melhores' | 'uteis';

function CartaoComentarioCascata({
  indice,
  children,
}: {
  indice: number;
  children: React.ReactNode;
}) {
  const [hover, setHover] = useState(false);

  return (
    <ScrollRevealView delayMs={Math.min(indice, 8) * 85} offsetY={18}>
      <View
        // @ts-expect-error - eventos de mouse no react-native-web
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={[
          styles.comentarioCard,
          hover && styles.comentarioCardHover,
          hover && ({ transform: [{ translateY: -3 }] } as object),
        ]}
      >
        {children}
      </View>
    </ScrollRevealView>
  );
}

function obterIniciaisAutor(autor: string): string {
  const limpo = autor.replace(/#\d+/g, '').trim();
  const partes = limpo.split(/\s+/).filter(Boolean);
  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  }
  if (partes.length === 1 && partes[0].length >= 2) {
    return partes[0].slice(0, 2).toUpperCase();
  }
  return 'UN';
}

export function ComentariosTurmaSection({
  comentarios,
  onAdicionarComentario,
  onReagirComentario,
}: ComentariosTurmaSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('recentes');
  const [mostrarMetricas, setMostrarMetricas] = useState(false);
  const [semestreFiltro, setSemestreFiltro] = useState<string>('todos');
  const [textoInput, setTextoInput] = useState('');
  const [notaRapida, setNotaRapida] = useState(5);
  const [semestreRapido, setSemestreRapido] = useState(semestreAtual());
  const [visiveis, setVisiveis] = useState(4);
  const [denunciados, setDenunciados] = useState<string[]>([]);

  const {
    mediaNotas,
    distribuicaoNotas,
  } = useMemo(() => {
    const total = comentarios.length;
    if (total === 0) {
      return {
        mediaNotas: 0,
        distribuicaoNotas: [5, 4, 3, 2, 1].map((estrela) => ({
          estrela,
          qtd: 0,
          pct: 0,
        })),
      };
    }
    const soma = comentarios.reduce((acc, c) => acc + c.nota, 0);
    const dist = [5, 4, 3, 2, 1].map((estrela) => {
      const qtd = comentarios.filter((c) => Math.round(c.nota) === estrela).length;
      return {
        estrela,
        qtd,
        pct: Math.round((qtd / total) * 100),
      };
    });
    return {
      mediaNotas: soma / total,
      distribuicaoNotas: dist,
    };
  }, [comentarios]);

  const semestresDisponiveis = useMemo(() => {
    const set = new Set(comentarios.map((c) => c.semestre));
    return ['todos', ...[...set].sort().reverse()];
  }, [comentarios]);

  const comentariosFiltrados = useMemo(() => {
    const base =
      semestreFiltro === 'todos'
        ? comentarios
        : comentarios.filter((c) => c.semestre === semestreFiltro);

    return [...base].sort((a, b) => {
      if (ordenacao === 'melhores') return b.nota - a.nota || b.timestamp - a.timestamp;
      if (ordenacao === 'uteis') return b.likes - a.likes || b.timestamp - a.timestamp;
      return b.timestamp - a.timestamp;
    });
  }, [comentarios, semestreFiltro, ordenacao]);

  const listaExibida = comentariosFiltrados.slice(0, visiveis);

  const comentarioDestaque = useMemo(() => {
    if (comentarios.length === 0) return null;
    return [...comentarios].sort((a, b) => b.likes - a.likes)[0];
  }, [comentarios]);

  const enviar = () => {
    const limpo = textoInput.trim();
    if (!limpo) return;
    onAdicionarComentario({
      texto: limpo,
      nota: notaRapida,
      semestre: semestreRapido.trim() || semestreAtual(),
    });
    setTextoInput('');
  };

  return (
    <View style={[styles.container, isMobile && styles.containerMobile]}>
      {/* Cabeçalho + Ordenação */}
      <TituloSecao
        tag="04 / COMENTÁRIOS"
        corTag={theme.colors.warning}
        corTextoTag={theme.colors.dark}
        titulo="Relatos reais sobre a experiência em sala"
        subtitulo="Leia opiniões de estudantes que já cursaram esta matéria com o docente ou publique a sua."
        temaEscuro={true}
        acessorio={
          <View style={[styles.controlesDireita, isMobile && styles.controlesDireitaMobile]}>
            <Pressable
              onPress={() => setMostrarMetricas((prev) => !prev)}
              style={[
                styles.sortPill,
                isMobile && styles.sortPillMobile,
                styles.iconRowBtn,
                mostrarMetricas && styles.toggleMetricasAtivo,
              ]}
            >
              <BarChart3
                size={13}
                color={theme.colors.dark}
                strokeWidth={2.5}
              />
              <Text
                style={[
                  styles.sortTexto,
                  isMobile && styles.sortTextoMobile,
                  mostrarMetricas && styles.toggleMetricasAtivoTxt,
                ]}
              >
                {mostrarMetricas ? 'OCULTAR RESUMO' : 'VER RESUMO DAS NOTAS'}
              </Text>
            </Pressable>
            {(
              [
                { id: 'recentes', label: 'MAIS RECENTES' },
                { id: 'melhores', label: 'MELHORES NOTAS' },
                { id: 'uteis', label: 'MAIS ÚTEIS' },
              ] as const
            ).map((op) => {
              const ativo = ordenacao === op.id;
              return (
                <Pressable
                  key={op.id}
                  onPress={() => setOrdenacao(op.id)}
                  style={[
                    styles.sortPill,
                    isMobile && styles.sortPillMobile,
                    ativo && styles.sortPillAtivo,
                  ]}
                >
                  <Text
                    style={[
                      styles.sortTexto,
                      isMobile && styles.sortTextoMobile,
                      ativo && styles.sortTextoAtivo,
                    ]}
                  >
                    {op.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        }
      />

      {/* Filtro por semestre cursado */}
      {semestresDisponiveis.length > 2 ? (
        <View style={styles.semestresRow}>
          <Text style={styles.semestresLabel}>Semestre cursado:</Text>
          {semestresDisponiveis.map((sem) => {
            const ativo = semestreFiltro === sem;
            return (
              <Pressable
                key={sem}
                onPress={() => setSemestreFiltro(sem)}
                style={[styles.semChip, ativo && styles.semChipAtivo]}
              >
                <Text style={[styles.semChipTxt, ativo && styles.semChipTxtAtivo]}>
                  {sem === 'todos' ? 'Todos' : sem}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Resumo de avaliações + Relato em destaque lado a lado (exibido sob demanda) */}
      {mostrarMetricas ? (
        <View
          style={[
            styles.topoComentariosRow,
            Platform.OS === 'web'
              ? ({
                  display: 'grid',
                  gridTemplateColumns: isDesktop ? '1.15fr 1fr' : '1fr',
                  gap: '18px',
                } as object)
              : null,
          ]}
        >
          <View style={styles.reviewsSummaryGrid}>
            <View style={styles.reviewsScoreBox}>
              <Text style={styles.reviewsScoreNum}>
                {comentarios.length > 0 ? mediaNotas.toFixed(1) : '—'}
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={16} color="#4F46E5" fill="#4F46E5" />
                ))}
              </View>
              <Text style={styles.reviewsScoreCount}>
                {comentarios.length}{' '}
                {comentarios.length === 1 ? 'avaliação' : 'avaliações'}
              </Text>
            </View>

            <View style={styles.reviewsDistCol}>
              {distribuicaoNotas.map((row) => (
                <View key={row.estrela} style={styles.reviewsDistRow}>
                  <Text style={styles.reviewsDistLabel}>{row.estrela}.0</Text>
                  <View style={styles.reviewsDistTrack}>
                    <View style={[styles.reviewsDistFill, { width: `${row.pct}%` }]} />
                  </View>
                  <Text style={styles.reviewsDistCount}>
                    {row.qtd} {row.qtd === 1 ? 'relato' : 'relatos'}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {comentarioDestaque ? (
            <View style={styles.destaqueCard}>
              <View style={styles.destaqueHeader}>
                <View style={[styles.destaqueBadge, styles.iconRowInline]}>
                  <Trophy size={13} color={theme.colors.dark} strokeWidth={2.5} />
                  <Text style={styles.destaqueBadgeTxt}>RELATO EM DESTAQUE • MAIS ÚTIL</Text>
                </View>
                <View style={[styles.badgeNota, styles.iconRowInline]}>
                  <Star size={12} color={theme.colors.dark} fill={theme.colors.dark} />
                  <Text style={styles.badgeNotaTxt}>{comentarioDestaque.nota.toFixed(1)}</Text>
                </View>
              </View>
              <Text style={styles.destaqueTexto}>{comentarioDestaque.texto}</Text>
              <View style={styles.destaqueMetaRow}>
                <Text style={styles.destaqueMetaTxt}>
                  {comentarioDestaque.autor} • {comentarioDestaque.curso} • Semestre{' '}
                  {comentarioDestaque.semestre}
                </Text>
                <Pressable
                  onPress={() => onReagirComentario(comentarioDestaque.id, 'like')}
                  style={[styles.reacaoBtn, styles.iconRowInline]}
                >
                  <ThumbsUp size={13} color={theme.colors.dark} strokeWidth={2.4} />
                  <Text style={styles.reacaoTxt}>{comentarioDestaque.likes} acharam útil</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Caixa de novo comentário */}
      <View style={styles.composerBox}>
        <Text style={styles.composerHeaderTxt}>DEIXE SEU RELATO ANÔNIMO</Text>
        <TextInput
          value={textoInput}
          onChangeText={setTextoInput}
          placeholder="Conte como foram as aulas, provas, listas e a didática do professor..."
          placeholderTextColor={theme.colors.gray}
          multiline
          style={[styles.composerInput, isMobile && styles.composerInputMobile]}
        />
        <View style={[styles.composerRodape, isMobile && styles.composerRodapeMobile]}>
          <View style={[styles.composerControles, isMobile && styles.composerControlesMobile]}>
            <View style={[styles.composerGrupo, isMobile && styles.composerGrupoMobile]}>
              <Text style={styles.composerMetaLabel}>Semestre cursado:</Text>
              <View style={styles.composerPillsRow}>
                {['2026.2', '2026.1', '2025.2', '2025.1'].map((sem) => {
                  const ativo = semestreRapido === sem;
                  return (
                    <Pressable
                      key={sem}
                      onPress={() => setSemestreRapido(sem)}
                      style={[
                        styles.composerSemChip,
                        isMobile && styles.composerSemChipMobile,
                        ativo && styles.composerSemChipAtivo,
                      ]}
                    >
                      <Text
                        style={[
                          styles.composerSemChipTxt,
                          isMobile && styles.composerSemChipTxtMobile,
                          ativo && styles.composerSemChipTxtAtivo,
                        ]}
                      >
                        {sem}
                      </Text>
                    </Pressable>
                  );
                })}
                <TextInput
                  value={semestreRapido}
                  onChangeText={setSemestreRapido}
                  placeholder="Outro"
                  placeholderTextColor={theme.colors.gray}
                  style={styles.composerSemInput}
                />
              </View>
            </View>

            <View style={[styles.composerGrupo, isMobile && styles.composerGrupoMobile]}>
              <Text style={styles.composerMetaLabel}>Sua nota ({notaRapida}/5):</Text>
              <View style={styles.composerPillsRow}>
                {[1, 2, 3, 4, 5].map((n) => {
                  const ativa = notaRapida >= n;
                  return (
                    <Pressable
                      key={n}
                      onPress={() => setNotaRapida(n)}
                      style={[styles.notaChip, styles.iconRowInline, ativa && styles.notaChipAtiva]}
                    >
                      <Star
                        size={13}
                        color={ativa ? '#B45309' : theme.colors.gray}
                        fill={ativa ? '#B45309' : 'none'}
                      />
                      <Text style={[styles.notaChipTxt, ativa && styles.notaChipTxtAtiva]}>
                        {n}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={isMobile ? styles.publicarBtnWrapMobile : undefined}>
            <CartoonButton
              variant="primary"
              size="sm"
              onPress={enviar}
              accessibilityLabel="Publicar relato"
            >
              Publicar relato →
            </CartoonButton>
          </View>
        </View>
      </View>

      {/* Lista de comentários em cascata */}
      <View style={styles.lista}>
        {listaExibida.map((item, idx) => {
          const denunciado = denunciados.includes(item.id);
          return (
            <CartaoComentarioCascata key={item.id} indice={idx}>
              <View style={styles.comentarioTopo}>
                <View style={styles.autorBloco}>
                  <View
                    style={[
                      styles.avatarBadge,
                      {
                        backgroundColor:
                          idx % 2 === 0 ? '#F5C518' : theme.colors.secondary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarIniciais,
                        { color: idx % 2 === 0 ? theme.colors.dark : theme.colors.white },
                      ]}
                    >
                      {obterIniciaisAutor(item.autor)}
                    </Text>
                  </View>
                  <View>
                    <View style={styles.autorLinha}>
                      <Text style={styles.autorNome}>{item.autor}</Text>
                      {item.palavraChave ? (
                        <View style={styles.palavraChip}>
                          <Text style={styles.palavraChipTxt}>#{item.palavraChave}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.autorCurso}>
                      {item.curso} • {item.semestre}
                    </Text>
                  </View>
                </View>

                <View style={[styles.badgeNota, styles.iconRowInline]}>
                  <Star size={12} color={theme.colors.dark} fill={theme.colors.dark} />
                  <Text style={styles.badgeNotaTxt}>{item.nota.toFixed(1)}</Text>
                </View>
              </View>

              <Text style={styles.comentarioTexto}>{item.texto}</Text>

              <View style={styles.comentarioRodape}>
                <View style={styles.reacoesRow}>
                  <Pressable
                    onPress={() => onReagirComentario(item.id, 'like')}
                    style={[styles.reacaoBtn, styles.iconRowInline]}
                  >
                    <ThumbsUp size={13} color={theme.colors.dark} strokeWidth={2.4} />
                    <Text style={styles.reacaoTxt}>{item.likes}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onReagirComentario(item.id, 'dislike')}
                    style={[styles.reacaoBtn, styles.iconRowInline]}
                  >
                    <ThumbsDown size={13} color={theme.colors.dark} strokeWidth={2.4} />
                    <Text style={styles.reacaoTxt}>{item.dislikes}</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() =>
                    setDenunciados((prev) =>
                      prev.includes(item.id) ? prev : [...prev, item.id],
                    )
                  }
                  style={[styles.denunciarBtn, styles.iconRowInline]}
                >
                  {denunciado ? (
                    <Check size={12} color={theme.colors.secondary} strokeWidth={2.5} />
                  ) : (
                    <Flag size={12} color={theme.colors.gray} strokeWidth={2.2} />
                  )}
                  <Text style={styles.denunciarTxt}>
                    {denunciado ? 'DENÚNCIA REGISTRADA' : 'DENUNCIAR'}
                  </Text>
                </Pressable>
              </View>
            </CartaoComentarioCascata>
          );
        })}
      </View>

      {visiveis < comentariosFiltrados.length ? (
        <View style={styles.carregarMaisWrap}>
          <CartoonButton
            variant="white"
            size="md"
            onPress={() => setVisiveis((v) => v + 4)}
          >
            CARREGAR MAIS COMENTÁRIOS
          </CartoonButton>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 36,
    gap: 18,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  cabecalho: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
  },
  cabecalhoEsquerda: {
    gap: 8,
  },
  badgeVermelho: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.danger,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeVermelhoTexto: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.7,
  },
  subtituloWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barraVerde: {
    width: 4,
    height: 18,
    backgroundColor: theme.colors.secondary,
  },
  subtitulo: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  controlesDireita: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  controlesDireitaMobile: {
    width: '100%',
    gap: 6,
  },
  sortPill: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'transform 0.16s ease, box-shadow 0.16s ease',
        } as object)
      : {}),
  },
  sortPillMobile: {
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  sortPillAtivo: {
    backgroundColor: theme.colors.dark,
  },
  sortTexto: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  sortTextoMobile: {
    fontSize: 10,
  },
  sortTextoAtivo: {
    color: theme.colors.white,
  },
  iconRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginVertical: 2,
  },
  toggleMetricasAtivo: {
    backgroundColor: theme.colors.warning,
  },
  toggleMetricasAtivoTxt: {
    color: theme.colors.dark,
  },
  semestresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  semestresLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.white,
  },
  semChip: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: theme.colors.white,
  },
  semChipAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  semChipTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  semChipTxtAtivo: {
    color: theme.colors.white,
  },
  topoComentariosRow: {
    gap: 18,
  },
  reviewsSummaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 18,
    ...sombra(4),
  },
  reviewsScoreBox: {
    minWidth: 190,
    backgroundColor: '#EEF2FF',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingVertical: 18,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  reviewsScoreNum: {
    fontSize: 38,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  reviewsScoreStars: {
    fontSize: 18,
    color: '#4F46E5',
    letterSpacing: 2,
  },
  reviewsScoreCount: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.gray,
  },
  reviewsDistCol: {
    flex: 1,
    minWidth: 240,
    justifyContent: 'center',
    gap: 8,
  },
  reviewsDistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewsDistLabel: {
    width: 26,
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  reviewsDistTrack: {
    flex: 1,
    height: 10,
    backgroundColor: '#E5E7EB',
    borderRadius: 5,
    overflow: 'hidden',
  },
  reviewsDistFill: {
    height: '100%',
    backgroundColor: '#4F46E5',
    borderRadius: 5,
  },
  reviewsDistCount: {
    width: 70,
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.gray,
    textAlign: 'right',
  },
  destaqueCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 18,
    gap: 10,
    ...sombra(5),
  },
  destaqueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  destaqueBadge: {
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  destaqueBadgeTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  destaqueTexto: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    color: theme.colors.dark,
  },
  destaqueMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  destaqueMetaTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  palavraChip: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  palavraChipTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  composerBox: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 18,
    gap: 12,
    ...sombra(5),
  },
  composerHeaderTxt: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#1349EB',
    letterSpacing: 0.8,
  },
  composerInput: {
    minHeight: 144,
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    lineHeight: 26,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  composerInputMobile: {
    minHeight: 96,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
    lineHeight: 21,
  },
  composerRodape: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: 14,
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
  },
  composerRodapeMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
  },
  composerControles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 18,
    flex: 1,
  },
  composerControlesMobile: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
    flexDirection: 'column',
    gap: 12,
  },
  composerGrupo: {
    gap: 6,
  },
  composerGrupoMobile: {
    width: '100%',
  },
  composerPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  composerMetaLabel: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  composerSemChip: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  composerSemChipMobile: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  composerSemChipAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  composerSemChipTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  composerSemChipTxtMobile: {
    fontSize: 12,
  },
  publicarBtnWrapMobile: {
    width: '100%',
    alignItems: 'stretch',
  },
  composerSemChipTxtAtivo: {
    color: theme.colors.white,
    fontWeight: '900',
  },
  composerSemInput: {
    width: 78,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  notaChip: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  notaChipAtiva: {
    backgroundColor: '#FEF08A',
    ...sombra(2),
  },
  notaChipTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  notaChipTxtAtiva: {
    color: '#B45309',
    fontWeight: '900',
  },
  lista: {
    gap: 14,
  },
  comentarioCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 16,
    gap: 10,
    ...sombra(3),
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.18s ease, box-shadow 0.18s ease' } as object)
      : {}),
  },
  comentarioCardHover: {
    ...sombra(5),
  },
  comentarioTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  autorBloco: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBadge: {
    width: 38,
    height: 38,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarIniciais: {
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  autorLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  autorNome: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  semestreTag: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  autorCurso: {
    fontSize: 13,
    color: theme.colors.gray,
  },
  badgeNota: {
    backgroundColor: '#FAE100',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeNotaTxt: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  comentarioTexto: {
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.darkCharcoal,
  },
  comentarioRodape: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  reacoesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  reacaoBtn: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'transform 0.15s ease',
        } as object)
      : {}),
  },
  reacaoTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  denunciarBtn: {
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  denunciarTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  carregarMaisWrap: {
    alignItems: 'center',
    marginTop: 8,
  },
});
