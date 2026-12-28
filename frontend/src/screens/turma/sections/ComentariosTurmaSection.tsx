import React, { useMemo, useState } from 'react';
import {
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
  BarChart3,
  CornerDownRight,
  Flag,
  Pencil,
  Reply,
  SmilePlus,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import { theme } from '../../../constants/theme';
import type { MotivoDenunciaId } from '../../../services/reviews';
import { formatarEntradaSemestre, semestreAtual } from '../../../utils/horario';
import { sombra } from '../../materia/estilos';
import { TituloSecao } from '../../materia/sections/TituloSecao';
import { GIF_STICKERS, obterGifSticker } from '../gifStickers';
import type { AvaliacaoTurmaComentario, RespostaTurmaComentario } from '../types';
import { ModalDenunciaComentario } from './ModalDenunciaComentario';

interface ComentariosTurmaSectionProps {
  comentarios: AvaliacaoTurmaComentario[];
  onAdicionarComentario: (novo: {
    texto: string;
    nota: number;
    semestre: string;
    gifId?: string | null;
  }) => void | Promise<void>;
  onReagirComentario: (id: string, tipo: 'like' | 'dislike') => void | Promise<void>;
  onEditarComentario: (
    id: string,
    payload: { texto: string; gifId?: string | null },
  ) => void | Promise<void>;
  onDeletarComentario: (id: string) => void | Promise<void>;
  onDenunciarComentario: (
    id: string,
    motivo: MotivoDenunciaId,
    detalhe: string,
  ) => void | Promise<void>;
  onCriarResposta: (
    avaliacaoId: string,
    payload: { texto: string; gifId?: string | null; mencionadoAutor?: string | null },
  ) => void | Promise<void>;
  onEditarResposta: (
    avaliacaoId: string,
    respostaId: string,
    payload: { texto: string; gifId?: string | null },
  ) => void | Promise<void>;
  onDeletarResposta: (avaliacaoId: string, respostaId: string) => void | Promise<void>;
  onReagirResposta: (
    avaliacaoId: string,
    respostaId: string,
    tipo: 'like' | 'dislike',
  ) => void | Promise<void>;
  onDenunciarResposta: (
    avaliacaoId: string,
    respostaId: string,
    motivo: MotivoDenunciaId,
    detalhe: string,
  ) => void | Promise<void>;
}

type Ordenacao = 'recentes' | 'melhores' | 'uteis';

interface AlvoDenuncia {
  tipo: 'comentario' | 'resposta';
  avaliacaoId: string;
  id: string;
  autor: string;
}

function SeletorGifSticker({
  selecionado,
  onSelect,
  compacto = false,
}: {
  selecionado: string | null;
  onSelect: (gifId: string | null) => void;
  compacto?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const ativoItem = obterGifSticker(selecionado);

  return (
    <View style={styles.gifSelectorWrap}>
      <View style={styles.gifSelectorTopRow}>
        <Pressable
          onPress={() => setAberto((v) => !v)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.gifToggleBtn,
            (aberto || ativoItem) && styles.gifToggleBtnAtivo,
            pressed && styles.btnPressed,
          ]}
        >
          <SmilePlus size={compacto ? 13 : 15} color={theme.colors.dark} strokeWidth={2.4} />
          <Text style={[styles.gifToggleTxt, compacto && styles.gifToggleTxtCompacto]}>
            {ativoItem ? `GIF: ${ativoItem.rotulo}` : 'Adicionar GIF'}
          </Text>
        </Pressable>

        {ativoItem ? (
          <Pressable
            onPress={() => onSelect(null)}
            accessibilityRole="button"
            style={styles.gifRemoverBtn}
          >
            <X size={12} color="#991B1B" strokeWidth={2.6} />
            <Text style={styles.gifRemoverTxt}>Remover</Text>
          </Pressable>
        ) : null}
      </View>

      {aberto ? (
        <View style={styles.gifGrid}>
          {GIF_STICKERS.map((gif) => {
            const isSel = selecionado === gif.id;
            return (
              <Pressable
                key={gif.id}
                onPress={() => {
                  onSelect(isSel ? null : gif.id);
                  setAberto(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Selecionar figurinha ${gif.rotulo}`}
                style={({ pressed }) => [
                  styles.gifThumbCard,
                  isSel && styles.gifThumbCardSel,
                  pressed && styles.btnPressed,
                ]}
              >
                <Image
                  source={gif.source}
                  style={compacto ? styles.gifThumbImgCompacto : styles.gifThumbImg}
                  resizeMode="cover"
                />
                <Text style={styles.gifThumbLabel} numberOfLines={1}>
                  {gif.rotulo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function GifStickerExibicao({ gifId }: { gifId?: string | null }) {
  const gif = obterGifSticker(gifId);
  if (!gif) return null;
  return (
    <View style={styles.gifDisplayCard}>
      <Image source={gif.source} style={styles.gifDisplayImg} resizeMode="cover" />
      <View style={styles.gifDisplayBadge}>
        <Text style={styles.gifDisplayBadgeTxt}>GIF • {gif.rotulo.toUpperCase()}</Text>
      </View>
    </View>
  );
}

function CartaoComentarioCascata({
  indice,
  denunciado = false,
  children,
}: {
  indice: number;
  denunciado?: boolean;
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
          denunciado && styles.comentarioCardDenunciado,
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
  onEditarComentario,
  onDeletarComentario,
  onDenunciarComentario,
  onCriarResposta,
  onEditarResposta,
  onDeletarResposta,
  onReagirResposta,
  onDenunciarResposta,
}: ComentariosTurmaSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 980;
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('recentes');
  const [mostrarMetricas, setMostrarMetricas] = useState(false);
  const [semestreFiltro, setSemestreFiltro] = useState<string>('todos');
  const [textoInput, setTextoInput] = useState('');
  const [gifComposer, setGifComposer] = useState<string | null>(null);
  const [notaRapida, setNotaRapida] = useState(5);
  const [semestreRapido, setSemestreRapido] = useState(semestreAtual());
  const [visiveis, setVisiveis] = useState(4);

  // Edição e exclusão de comentário principal
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState('');
  const [gifEdicao, setGifEdicao] = useState<string | null>(null);
  const [confirmandoDeleteId, setConfirmandoDeleteId] = useState<string | null>(null);

  // Thread de respostas (1 nível agrupado)
  const [respondendoPara, setRespondendoPara] = useState<{
    avaliacaoId: string;
    mencionadoAutor: string;
  } | null>(null);
  const [textoResposta, setTextoResposta] = useState('');
  const [gifResposta, setGifResposta] = useState<string | null>(null);

  // Edição e exclusão de resposta
  const [editandoRespostaId, setEditandoRespostaId] = useState<string | null>(null);
  const [textoEdicaoResp, setTextoEdicaoResp] = useState('');
  const [gifEdicaoResp, setGifEdicaoResp] = useState<string | null>(null);
  const [confirmandoDeleteRespId, setConfirmandoDeleteRespId] = useState<string | null>(null);

  // Modal de denúncia
  const [alvoDenuncia, setAlvoDenuncia] = useState<AlvoDenuncia | null>(null);
  const [enviandoDenuncia, setEnviandoDenuncia] = useState(false);

  const { mediaNotas, distribuicaoNotas } = useMemo(() => {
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
    if (!limpo && !gifComposer) return;
    onAdicionarComentario({
      texto: limpo,
      nota: notaRapida,
      semestre: semestreRapido.trim() || semestreAtual(),
      gifId: gifComposer,
    });
    setTextoInput('');
    setGifComposer(null);
  };

  const iniciarEdicao = (item: AvaliacaoTurmaComentario) => {
    setEditandoId(item.id);
    setTextoEdicao(item.texto);
    setGifEdicao(item.gifId ?? null);
    setConfirmandoDeleteId(null);
  };

  const salvarEdicao = async (id: string) => {
    if (!textoEdicao.trim() && !gifEdicao) return;
    await onEditarComentario(id, { texto: textoEdicao.trim(), gifId: gifEdicao });
    setEditandoId(null);
  };

  const abrirResponder = (avaliacaoId: string, autor: string) => {
    if (
      respondendoPara &&
      respondendoPara.avaliacaoId === avaliacaoId &&
      respondendoPara.mencionadoAutor === autor
    ) {
      setRespondendoPara(null);
      return;
    }
    setRespondendoPara({ avaliacaoId, mencionadoAutor: autor });
    setTextoResposta('');
    setGifResposta(null);
  };

  const enviarResposta = async () => {
    if (!respondendoPara) return;
    if (!textoResposta.trim() && !gifResposta) return;
    await onCriarResposta(respondendoPara.avaliacaoId, {
      texto: textoResposta.trim(),
      gifId: gifResposta,
      mencionadoAutor: respondendoPara.mencionadoAutor,
    });
    setRespondendoPara(null);
    setTextoResposta('');
    setGifResposta(null);
  };

  const iniciarEdicaoResp = (resp: RespostaTurmaComentario) => {
    setEditandoRespostaId(resp.id);
    setTextoEdicaoResp(resp.texto);
    setGifEdicaoResp(resp.gifId ?? null);
    setConfirmandoDeleteRespId(null);
  };

  const salvarEdicaoResp = async (avaliacaoId: string, respostaId: string) => {
    if (!textoEdicaoResp.trim() && !gifEdicaoResp) return;
    await onEditarResposta(avaliacaoId, respostaId, {
      texto: textoEdicaoResp.trim(),
      gifId: gifEdicaoResp,
    });
    setEditandoRespostaId(null);
  };

  const confirmarDenuncia = async (motivo: MotivoDenunciaId, detalhe: string) => {
    if (!alvoDenuncia) return;
    setEnviandoDenuncia(true);
    try {
      if (alvoDenuncia.tipo === 'comentario') {
        await onDenunciarComentario(alvoDenuncia.id, motivo, detalhe);
      } else {
        await onDenunciarResposta(alvoDenuncia.avaliacaoId, alvoDenuncia.id, motivo, detalhe);
      }
      setAlvoDenuncia(null);
    } finally {
      setEnviandoDenuncia(false);
    }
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
              <BarChart3 size={13} color={theme.colors.dark} strokeWidth={2.5} />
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

      {/* Resumo de avaliações + Relato em destaque */}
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
                {comentarios.length} {comentarios.length === 1 ? 'avaliação' : 'avaliações'}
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
              {comentarioDestaque.texto ? (
                <Text style={styles.destaqueTexto}>{comentarioDestaque.texto}</Text>
              ) : null}
              <GifStickerExibicao gifId={comentarioDestaque.gifId} />
              <View style={styles.destaqueMetaRow}>
                <Text style={styles.destaqueMetaTxt}>
                  {comentarioDestaque.autor} • {comentarioDestaque.curso} • Semestre{' '}
                  {comentarioDestaque.semestre}
                </Text>
                <View style={[styles.reacaoBtn, styles.iconRowInline]}>
                  <ThumbsUp size={13} color={theme.colors.dark} strokeWidth={2.4} />
                  <Text style={styles.reacaoTxt}>{comentarioDestaque.likes}</Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Compositor de novo relato */}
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

        <SeletorGifSticker selecionado={gifComposer} onSelect={setGifComposer} />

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
                  onChangeText={(txt) => setSemestreRapido(formatarEntradaSemestre(txt))}
                  placeholder="Outro"
                  placeholderTextColor={theme.colors.gray}
                  keyboardType="number-pad"
                  maxLength={6}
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
          const ehMeu = Boolean(item.ehMeu);
          const denunciado = Boolean(item.denunciadoPorMim);
          const emEdicao = editandoId === item.id;
          const respostas = item.respostas ?? [];
          const caixaRespostaAberta = respondendoPara?.avaliacaoId === item.id;

          return (
            <CartaoComentarioCascata key={item.id} indice={idx} denunciado={denunciado}>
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
                  <View style={styles.autorInfoCol}>
                    <View style={styles.autorLinha}>
                      <Text style={styles.autorNome}>{item.autor}</Text>
                      {ehMeu ? (
                        <View style={styles.voceBadge}>
                          <Text style={styles.voceBadgeTxt}>VOCÊ</Text>
                        </View>
                      ) : null}
                      {denunciado ? (
                        <View style={styles.denunciadoBadge}>
                          <Text style={styles.denunciadoBadgeTxt}>DENUNCIADO</Text>
                        </View>
                      ) : null}
                      {item.palavraChave ? (
                        <View style={styles.palavraChip}>
                          <Text style={styles.palavraChipTxt}>#{item.palavraChave}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.autorCurso}>
                      {item.curso} • {item.semestre}
                      {item.editado ? ' • (editado)' : ''}
                    </Text>
                  </View>
                </View>

                <View style={[styles.badgeNota, styles.iconRowInline]}>
                  <Star size={12} color={theme.colors.dark} fill={theme.colors.dark} />
                  <Text style={styles.badgeNotaTxt}>{item.nota.toFixed(1)}</Text>
                </View>
              </View>

              {emEdicao ? (
                <View style={styles.inlineEditBox}>
                  <TextInput
                    value={textoEdicao}
                    onChangeText={setTextoEdicao}
                    placeholder="Edite seu comentário..."
                    placeholderTextColor={theme.colors.gray}
                    multiline
                    style={styles.inlineEditInput}
                  />
                  <SeletorGifSticker selecionado={gifEdicao} onSelect={setGifEdicao} compacto />
                  <View style={styles.inlineEditActions}>
                    <Pressable
                      onPress={() => setEditandoId(null)}
                      style={styles.acaoSecundariaBtn}
                    >
                      <Text style={styles.acaoSecundariaTxt}>Cancelar</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => salvarEdicao(item.id)}
                      style={styles.acaoPrimariaBtn}
                    >
                      <Text style={styles.acaoPrimariaTxt}>Salvar edição</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <>
                  {item.texto ? (
                    <Text style={styles.comentarioTexto}>{item.texto}</Text>
                  ) : null}
                  <GifStickerExibicao gifId={item.gifId} />
                </>
              )}

              {/* Rodapé com Like / Dislike (bloqueados no próprio), Responder, Editar/Excluir ou Denunciar */}
              <View style={styles.comentarioRodape}>
                <View style={styles.reacoesRow}>
                  <Pressable
                    disabled={ehMeu}
                    onPress={() => onReagirComentario(item.id, 'like')}
                    style={[
                      styles.reacaoBtn,
                      styles.iconRowInline,
                      item.minhaReacao === 'like' && styles.reacaoLikeAtiva,
                      ehMeu && styles.reacaoDesabilitada,
                    ]}
                    accessibilityLabel={ehMeu ? 'Você não pode curtir seu próprio comentário' : 'Curtir'}
                  >
                    <ThumbsUp size={13} color={theme.colors.dark} strokeWidth={2.4} />
                    <Text style={styles.reacaoTxt}>{item.likes}</Text>
                  </Pressable>
                  <Pressable
                    disabled={ehMeu}
                    onPress={() => onReagirComentario(item.id, 'dislike')}
                    style={[
                      styles.reacaoBtn,
                      styles.iconRowInline,
                      item.minhaReacao === 'dislike' && styles.reacaoDislikeAtiva,
                      ehMeu && styles.reacaoDesabilitada,
                    ]}
                    accessibilityLabel={ehMeu ? 'Você não pode descurtir seu próprio comentário' : 'Descurtir'}
                  >
                    <ThumbsDown size={13} color={theme.colors.dark} strokeWidth={2.4} />
                    <Text style={styles.reacaoTxt}>{item.dislikes}</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => abrirResponder(item.id, item.autor)}
                    style={[styles.reacaoBtn, styles.iconRowInline]}
                  >
                    <Reply size={13} color={theme.colors.primary} strokeWidth={2.4} />
                    <Text style={styles.responderBtnTxt}>Responder</Text>
                  </Pressable>
                </View>

                <View style={styles.acoesDireitaRow}>
                  {ehMeu ? (
                    confirmandoDeleteId === item.id ? (
                      <View style={styles.confirmDeleteRow}>
                        <Pressable
                          onPress={async () => {
                            await onDeletarComentario(item.id);
                            setConfirmandoDeleteId(null);
                          }}
                          style={styles.confirmDeleteBtn}
                        >
                          <Text style={styles.confirmDeleteTxt}>Confirmar</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => setConfirmandoDeleteId(null)}
                          style={styles.cancelDeleteBtn}
                        >
                          <Text style={styles.cancelDeleteTxt}>Cancelar</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <>
                        <Pressable
                          onPress={() => iniciarEdicao(item)}
                          style={[styles.acaoIconeBtn, styles.iconRowInline]}
                        >
                          <Pencil size={12} color={theme.colors.dark} strokeWidth={2.3} />
                          <Text style={styles.acaoIconeTxt}>Editar</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => setConfirmandoDeleteId(item.id)}
                          style={[styles.acaoIconeBtn, styles.iconRowInline]}
                        >
                          <Trash2 size={12} color="#DC2626" strokeWidth={2.3} />
                          <Text style={styles.acaoDeleteTxt}>Excluir</Text>
                        </Pressable>
                      </>
                    )
                  ) : (
                    <Pressable
                      disabled={denunciado}
                      onPress={() =>
                        setAlvoDenuncia({
                          tipo: 'comentario',
                          avaliacaoId: item.id,
                          id: item.id,
                          autor: item.autor,
                        })
                      }
                      style={[styles.denunciarBtn, styles.iconRowInline]}
                    >
                      <Flag
                        size={12}
                        color={denunciado ? '#DC2626' : theme.colors.gray}
                        strokeWidth={2.3}
                      />
                      <Text
                        style={[styles.denunciarTxt, denunciado && styles.denunciarTxtAtivo]}
                      >
                        {denunciado ? 'DENUNCIADO' : 'DENUNCIAR'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>

              {/* Compositor de resposta inline (1 nível agrupado) */}
              {caixaRespostaAberta && respondendoPara ? (
                <View style={styles.replyComposerBox}>
                  <View style={styles.replyComposerHeader}>
                    <CornerDownRight size={13} color={theme.colors.primary} strokeWidth={2.5} />
                    <Text style={styles.replyComposerLabel}>
                      Respondendo a{' '}
                      <Text style={styles.replyMentionInline}>
                        @{respondendoPara.mencionadoAutor}
                      </Text>
                    </Text>
                    <Pressable onPress={() => setRespondendoPara(null)}>
                      <X size={14} color={theme.colors.gray} strokeWidth={2.5} />
                    </Pressable>
                  </View>

                  <TextInput
                    value={textoResposta}
                    onChangeText={setTextoResposta}
                    placeholder={`Escreva uma resposta para @${respondendoPara.mencionadoAutor}...`}
                    placeholderTextColor={theme.colors.gray}
                    multiline
                    style={styles.replyInput}
                  />

                  <SeletorGifSticker selecionado={gifResposta} onSelect={setGifResposta} compacto />

                  <View style={styles.inlineEditActions}>
                    <Pressable
                      onPress={() => setRespondendoPara(null)}
                      style={styles.acaoSecundariaBtn}
                    >
                      <Text style={styles.acaoSecundariaTxt}>Cancelar</Text>
                    </Pressable>
                    <Pressable onPress={enviarResposta} style={styles.acaoPrimariaBtn}>
                      <Text style={styles.acaoPrimariaTxt}>Enviar resposta →</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {/* Thread de respostas agrupadas em 1 nível */}
              {respostas.length > 0 ? (
                <View style={styles.respostasThread}>
                  {respostas.map((resp) => {
                    const respMinha = Boolean(resp.ehMeu);
                    const respDenunciada = Boolean(resp.denunciadoPorMim);
                    const respEditando = editandoRespostaId === resp.id;

                    return (
                      <View
                        key={resp.id}
                        style={[
                          styles.respostaCard,
                          respDenunciada && styles.respostaCardDenunciada,
                        ]}
                      >
                        <View style={styles.respostaTopo}>
                          <View style={styles.autorLinha}>
                            <Text style={styles.respostaAutor}>{resp.autor}</Text>
                            {respMinha ? (
                              <View style={styles.voceBadge}>
                                <Text style={styles.voceBadgeTxt}>VOCÊ</Text>
                              </View>
                            ) : null}
                            {respDenunciada ? (
                              <View style={styles.denunciadoBadge}>
                                <Text style={styles.denunciadoBadgeTxt}>DENUNCIADO</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.respostaMeta}>
                            {resp.curso}
                            {resp.editado ? ' • (editado)' : ''}
                          </Text>
                        </View>

                        {respEditando ? (
                          <View style={styles.inlineEditBox}>
                            <TextInput
                              value={textoEdicaoResp}
                              onChangeText={setTextoEdicaoResp}
                              placeholder="Edite sua resposta..."
                              placeholderTextColor={theme.colors.gray}
                              multiline
                              style={styles.replyInput}
                            />
                            <SeletorGifSticker
                              selecionado={gifEdicaoResp}
                              onSelect={setGifEdicaoResp}
                              compacto
                            />
                            <View style={styles.inlineEditActions}>
                              <Pressable
                                onPress={() => setEditandoRespostaId(null)}
                                style={styles.acaoSecundariaBtn}
                              >
                                <Text style={styles.acaoSecundariaTxt}>Cancelar</Text>
                              </Pressable>
                              <Pressable
                                onPress={() => salvarEdicaoResp(item.id, resp.id)}
                                style={styles.acaoPrimariaBtn}
                              >
                                <Text style={styles.acaoPrimariaTxt}>Salvar</Text>
                              </Pressable>
                            </View>
                          </View>
                        ) : (
                          <>
                            <Text style={styles.respostaTexto}>
                              {resp.mencionadoAutor ? (
                                <Text style={styles.replyMentionInline}>
                                  @{resp.mencionadoAutor}{' '}
                                </Text>
                              ) : null}
                              {resp.texto}
                            </Text>
                            <GifStickerExibicao gifId={resp.gifId} />
                          </>
                        )}

                        <View style={styles.comentarioRodape}>
                          <View style={styles.reacoesRow}>
                            <Pressable
                              disabled={respMinha}
                              onPress={() => onReagirResposta(item.id, resp.id, 'like')}
                              style={[
                                styles.reacaoBtn,
                                styles.iconRowInline,
                                resp.minhaReacao === 'like' && styles.reacaoLikeAtiva,
                                respMinha && styles.reacaoDesabilitada,
                              ]}
                            >
                              <ThumbsUp size={12} color={theme.colors.dark} strokeWidth={2.4} />
                              <Text style={styles.reacaoTxtSmall}>{resp.likes}</Text>
                            </Pressable>
                            <Pressable
                              disabled={respMinha}
                              onPress={() => onReagirResposta(item.id, resp.id, 'dislike')}
                              style={[
                                styles.reacaoBtn,
                                styles.iconRowInline,
                                resp.minhaReacao === 'dislike' && styles.reacaoDislikeAtiva,
                                respMinha && styles.reacaoDesabilitada,
                              ]}
                            >
                              <ThumbsDown size={12} color={theme.colors.dark} strokeWidth={2.4} />
                              <Text style={styles.reacaoTxtSmall}>{resp.dislikes}</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => abrirResponder(item.id, resp.autor)}
                              style={[styles.reacaoBtn, styles.iconRowInline]}
                            >
                              <Reply size={12} color={theme.colors.primary} strokeWidth={2.4} />
                              <Text style={styles.responderBtnTxtSmall}>Responder</Text>
                            </Pressable>
                          </View>

                          <View style={styles.acoesDireitaRow}>
                            {respMinha ? (
                              confirmandoDeleteRespId === resp.id ? (
                                <View style={styles.confirmDeleteRow}>
                                  <Pressable
                                    onPress={async () => {
                                      await onDeletarResposta(item.id, resp.id);
                                      setConfirmandoDeleteRespId(null);
                                    }}
                                    style={styles.confirmDeleteBtn}
                                  >
                                    <Text style={styles.confirmDeleteTxt}>Confirmar</Text>
                                  </Pressable>
                                  <Pressable
                                    onPress={() => setConfirmandoDeleteRespId(null)}
                                    style={styles.cancelDeleteBtn}
                                  >
                                    <Text style={styles.cancelDeleteTxt}>Cancelar</Text>
                                  </Pressable>
                                </View>
                              ) : (
                                <>
                                  <Pressable
                                    onPress={() => iniciarEdicaoResp(resp)}
                                    style={[styles.acaoIconeBtn, styles.iconRowInline]}
                                  >
                                    <Pencil size={11} color={theme.colors.dark} strokeWidth={2.3} />
                                    <Text style={styles.acaoIconeTxt}>Editar</Text>
                                  </Pressable>
                                  <Pressable
                                    onPress={() => setConfirmandoDeleteRespId(resp.id)}
                                    style={[styles.acaoIconeBtn, styles.iconRowInline]}
                                  >
                                    <Trash2 size={11} color="#DC2626" strokeWidth={2.3} />
                                    <Text style={styles.acaoDeleteTxt}>Excluir</Text>
                                  </Pressable>
                                </>
                              )
                            ) : (
                              <Pressable
                                disabled={respDenunciada}
                                onPress={() =>
                                  setAlvoDenuncia({
                                    tipo: 'resposta',
                                    avaliacaoId: item.id,
                                    id: resp.id,
                                    autor: resp.autor,
                                  })
                                }
                                style={[styles.denunciarBtn, styles.iconRowInline]}
                              >
                                <Flag
                                  size={11}
                                  color={respDenunciada ? '#DC2626' : theme.colors.gray}
                                  strokeWidth={2.3}
                                />
                                <Text
                                  style={[
                                    styles.denunciarTxt,
                                    respDenunciada && styles.denunciarTxtAtivo,
                                  ]}
                                >
                                  {respDenunciada ? 'DENUNCIADO' : 'DENUNCIAR'}
                                </Text>
                              </Pressable>
                            )}
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}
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

      <ModalDenunciaComentario
        visible={Boolean(alvoDenuncia)}
        autorAlvo={alvoDenuncia?.autor}
        enviando={enviandoDenuncia}
        onClose={() => setAlvoDenuncia(null)}
        onConfirmar={confirmarDenuncia}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingTop: 52,
    paddingBottom: 60,
    gap: 20,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingTop: 36,
    paddingBottom: 44,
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
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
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
    minWidth: 170,
    backgroundColor: '#EEF2FF',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  reviewsScoreNum: {
    fontSize: 38,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  reviewsScoreCount: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.gray,
  },
  reviewsDistCol: {
    flex: 1,
    minWidth: 220,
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
    width: 68,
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
    flexWrap: 'wrap',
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
  voceBadge: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  voceBadgeTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  denunciadoBadge: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  denunciadoBadgeTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#991B1B',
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
    minHeight: 120,
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15.5,
    lineHeight: 23,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  composerInputMobile: {
    minHeight: 90,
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
    fontSize: 13,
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
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  notaChipTxtAtiva: {
    fontWeight: '900',
  },
  publicarBtnWrapMobile: {
    width: '100%',
    alignItems: 'stretch',
  },
  gifSelectorWrap: {
    gap: 8,
  },
  gifSelectorTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  gifToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  gifToggleBtnAtivo: {
    backgroundColor: '#FEF08A',
  },
  gifToggleTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  gifToggleTxtCompacto: {
    fontSize: 11.5,
  },
  gifRemoverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  gifRemoverTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: '#991B1B',
  },
  gifGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 10,
  },
  gifThumbCard: {
    width: 92,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  gifThumbCardSel: {
    borderColor: theme.colors.primary,
    ...sombra(2),
  },
  gifThumbImg: {
    width: '100%',
    height: 64,
  },
  gifThumbImgCompacto: {
    width: '100%',
    height: 54,
  },
  gifThumbLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
    paddingVertical: 3,
    paddingHorizontal: 4,
  },
  gifDisplayCard: {
    alignSelf: 'flex-start',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#FAF9F5',
    width: 196,
    ...sombra(2),
  },
  gifDisplayImg: {
    width: '100%',
    height: 132,
  },
  gifDisplayBadge: {
    backgroundColor: theme.colors.dark,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  gifDisplayBadgeTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#FEF08A',
    letterSpacing: 0.6,
  },
  lista: {
    gap: 16,
  },
  comentarioCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 18,
    gap: 12,
    ...sombra(4),
  },
  comentarioCardDenunciado: {
    borderColor: '#DC2626',
    borderWidth: 2.5,
    backgroundColor: '#FFF8F8',
  },
  comentarioCardHover: {
    ...sombra(6),
  },
  comentarioTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  autorBloco: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  autorInfoCol: {
    flex: 1,
    gap: 2,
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
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  autorNome: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  autorCurso: {
    fontSize: 12.5,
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
    fontSize: 15.5,
    lineHeight: 23,
    color: theme.colors.darkCharcoal,
  },
  comentarioRodape: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  reacoesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  reacaoBtn: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  reacaoLikeAtiva: {
    backgroundColor: '#D1FAE5',
    borderColor: '#009A5E',
  },
  reacaoDislikeAtiva: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  reacaoDesabilitada: {
    opacity: 0.48,
    ...(Platform.OS === 'web' ? ({ cursor: 'not-allowed' } as object) : {}),
  },
  reacaoTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  reacaoTxtSmall: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  responderBtnTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  responderBtnTxtSmall: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  acoesDireitaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  acaoIconeBtn: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  acaoIconeTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  acaoDeleteTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: '#DC2626',
  },
  confirmDeleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmDeleteBtn: {
    backgroundColor: '#DC2626',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  confirmDeleteTxt: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
  },
  cancelDeleteBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  cancelDeleteTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  denunciarBtn: {
    paddingHorizontal: 4,
    paddingVertical: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  denunciarTxt: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  denunciarTxtAtivo: {
    color: '#DC2626',
  },
  inlineEditBox: {
    gap: 10,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 10,
  },
  inlineEditInput: {
    minHeight: 74,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  inlineEditActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  acaoSecundariaBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  acaoSecundariaTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  acaoPrimariaBtn: {
    backgroundColor: theme.colors.primary,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  acaoPrimariaTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
  },
  replyComposerBox: {
    marginTop: 4,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
    backgroundColor: '#F4F7FF',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    borderRadius: 6,
    padding: 12,
    gap: 10,
  },
  replyComposerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replyComposerLabel: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  replyMentionInline: {
    color: theme.colors.primary,
    fontWeight: '900',
  },
  replyInput: {
    minHeight: 62,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  respostasThread: {
    marginTop: 4,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#CBD5E1',
    gap: 10,
  },
  respostaCard: {
    backgroundColor: '#FAF9F5',
    borderWidth: 1.8,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    padding: 12,
    gap: 8,
  },
  respostaCardDenunciada: {
    borderColor: '#DC2626',
    borderWidth: 2.2,
    backgroundColor: '#FFF5F5',
  },
  respostaTopo: {
    gap: 2,
  },
  respostaAutor: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  respostaMeta: {
    fontSize: 11.5,
    color: theme.colors.gray,
  },
  respostaTexto: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.darkCharcoal,
  },
  carregarMaisWrap: {
    alignItems: 'center',
    marginTop: 8,
  },
  btnPressed: {
    transform: [{ scale: 0.97 }],
  },
});
