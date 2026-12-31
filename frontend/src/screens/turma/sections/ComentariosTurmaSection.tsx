import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  Crown,
  Flag,
  Flame,
  Lock,
  MessageSquare,
  Pencil,
  Search,
  Send,
  Star,
  ThumbsUp,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { CartoonButton } from '../../../components/CartoonButton';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import { theme } from '../../../constants/theme';
import { useAuth } from '../../../contexts/AuthContext';
import type { MotivoDenunciaId } from '../../../services/reviews';
import { sombra } from '../../materia/estilos';
import { TituloSecao } from '../../materia/sections/TituloSecao';
import type { AvaliacaoTurmaComentario, RespostaTurmaComentario } from '../types';
import {
  corAvatarPorAutor,
  formatarDataCompleta,
  formatarTempoRelativo,
  obterIniciaisAutor,
} from '../utils/tempoRelativo';
import { BotaoReacaoAnimado } from './BotaoReacaoAnimado';
import { ModalConfirmacaoExclusao } from './ModalConfirmacaoExclusao';
import { ModalDenunciaComentario } from './ModalDenunciaComentario';
import {
  BandejaGifPicker,
  BotaoGifToggle,
  GifStickerExibicao,
  PreviewGifSelecionado,
} from './SeletorGifSticker';

const MAX_COMENTARIO = 600;
const MAX_RESPOSTA = 400;
const COR_TRILHO_THREAD = '#B8BFCE';

interface ComentariosTurmaSectionProps {
  comentarios: AvaliacaoTurmaComentario[];
  onAdicionarComentario: (novo: {
    texto: string;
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

type Ordenacao = 'relevancia' | 'data';
type DirecaoOrdenacao = 'desc' | 'asc';

function calcularRelevancia(c: AvaliacaoTurmaComentario): number {
  const numRespostas = c.respostas?.length ?? 0;
  return c.likes * 2 - c.dislikes + numRespostas * 1.5;
}

interface AlvoDenuncia {
  tipo: 'comentario' | 'resposta';
  avaliacaoId: string;
  id: string;
  autor: string;
  trecho: string;
}

interface AlvoExclusao {
  tipo: 'comentario' | 'resposta';
  avaliacaoId: string;
  id: string;
  trecho: string;
}

function AvatarAutor({ autor, tamanho = 38 }: { autor: string; tamanho?: number }) {
  const { bg, fg } = corAvatarPorAutor(autor);
  const fontSize = tamanho <= 30 ? 11 : 13.5;

  return (
    <View
      style={[
        styles.avatarBase,
        {
          width: tamanho,
          height: tamanho,
          borderRadius: tamanho / 2,
          backgroundColor: bg,
        },
      ]}
    >
      <Text style={[styles.avatarIniciais, { color: fg, fontSize }]}>
        {obterIniciaisAutor(autor)}
      </Text>
    </View>
  );
}

function CurvaThreadSvg({ altura = 28 }: { altura?: number }) {
  return (
    <Svg width={38} height={altura} viewBox={`0 0 38 ${altura}`}>
      <Path
        d="M 19 0 L 19 7 Q 19 17 29 17 L 38 17"
        fill="none"
        stroke={COR_TRILHO_THREAD}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function TempoRelativoBadge({
  timestamp,
  editado,
}: {
  timestamp: number;
  editado?: boolean;
}) {
  const relativo = formatarTempoRelativo(timestamp);
  const dataCompleta = formatarDataCompleta(timestamp);

  return (
    <Text
      style={styles.tempoRelativoTxt}
      {...(Platform.OS === 'web' && dataCompleta
        ? ({ title: dataCompleta } as object)
        : {})}
    >
      {relativo}
      {editado ? ' (editado)' : ''}
    </Text>
  );
}

function CartaoComentarioCascata({
  indice,
  denunciado = false,
  destaque = false,
  children,
}: {
  indice: number;
  denunciado?: boolean;
  destaque?: boolean;
  children: React.ReactNode;
}) {
  const [hover, setHover] = useState(false);

  return (
    <ScrollRevealView delayMs={Math.min(indice, 6) * 65} offsetY={14}>
      <View
        // @ts-expect-error - eventos de mouse no react-native-web
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={[
          styles.comentarioCard,
          destaque && !denunciado && styles.comentarioCardDestaque,
          denunciado && styles.comentarioCardDenunciado,
          hover && styles.comentarioCardHover,
        ]}
      >
        {destaque && !denunciado ? (
          <View style={styles.faixaLateralDestaque} pointerEvents="none" />
        ) : null}
        {children}
      </View>
    </ScrollRevealView>
  );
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
  const { usuario } = useAuth();

  const [ordenacao, setOrdenacao] = useState<Ordenacao>('data');
  const [direcaoOrdenacao, setDirecaoOrdenacao] = useState<DirecaoOrdenacao>('desc');
  const [mostrarMetricas, setMostrarMetricas] = useState(false);
  const [buscaLocal, setBuscaLocal] = useState('');
  const [visiveis, setVisiveis] = useState(6);

  // Compositor principal (limpo, sem semestre e sem estrelas)
  const [textoInput, setTextoInput] = useState('');
  const [gifComposer, setGifComposer] = useState<string | null>(null);
  const [gifPickerAberto, setGifPickerAberto] = useState(false);
  const [composerFocado, setComposerFocado] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [avisoLocal, setAvisoLocal] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(
    null,
  );

  // Threads expandidas por id de avaliação (estilo YouTube: recolhidas por padrão)
  const [threadsAbertas, setThreadsAbertas] = useState<Record<string, boolean>>({});

  // Edição de comentário principal
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState('');
  const [gifEdicao, setGifEdicao] = useState<string | null>(null);
  const [gifEdicaoAberto, setGifEdicaoAberto] = useState(false);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  // Thread de respostas (1 nível agrupado)
  const [respondendoPara, setRespondendoPara] = useState<{
    avaliacaoId: string;
    mencionadoAutor: string;
  } | null>(null);
  const [textoResposta, setTextoResposta] = useState('');
  const [gifResposta, setGifResposta] = useState<string | null>(null);
  const [gifRespostaAberto, setGifRespostaAberto] = useState(false);
  const [enviandoResposta, setEnviandoResposta] = useState(false);

  // Edição de resposta
  const [editandoRespostaId, setEditandoRespostaId] = useState<string | null>(null);
  const [textoEdicaoResp, setTextoEdicaoResp] = useState('');
  const [gifEdicaoResp, setGifEdicaoResp] = useState<string | null>(null);
  const [gifEdicaoRespAberto, setGifEdicaoRespAberto] = useState(false);
  const [salvandoEdicaoResp, setSalvandoEdicaoResp] = useState(false);

  // Modal de denúncia
  const [alvoDenuncia, setAlvoDenuncia] = useState<AlvoDenuncia | null>(null);
  const [enviandoDenuncia, setEnviandoDenuncia] = useState(false);
  const [erroDenuncia, setErroDenuncia] = useState<string | null>(null);

  // Modal de exclusão
  const [alvoExclusao, setAlvoExclusao] = useState<AlvoExclusao | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const autorPreview = usuario
    ? usuario.perfil_privado
      ? 'Anônimo'
      : usuario.apelido_anonimo || 'Estudante UnB'
    : 'Anônimo';

  const { mediaNotas, distribuicaoNotas, totalComNota } = useMemo(() => {
    const avaliados = comentarios.filter((c) => c.nota > 0);
    const total = avaliados.length;
    if (total === 0) {
      return {
        mediaNotas: 0,
        totalComNota: 0,
        distribuicaoNotas: [5, 4, 3, 2, 1].map((estrela) => ({
          estrela,
          qtd: 0,
          pct: 0,
        })),
      };
    }
    const soma = avaliados.reduce((acc, c) => acc + c.nota, 0);
    const dist = [5, 4, 3, 2, 1].map((estrela) => {
      const qtd = avaliados.filter((c) => Math.round(c.nota) === estrela).length;
      return {
        estrela,
        qtd,
        pct: Math.round((qtd / total) * 100),
      };
    });
    return {
      mediaNotas: soma / total,
      totalComNota: total,
      distribuicaoNotas: dist,
    };
  }, [comentarios]);

  const comentariosFiltrados = useMemo(() => {
    const termo = buscaLocal.trim().toLowerCase();
    const base = termo
      ? comentarios.filter((c) => {
          const textoMatch = c.texto.toLowerCase().includes(termo);
          const autorMatch = c.autor.toLowerCase().includes(termo);
          const tagMatch = (c.palavraChave ?? '').toLowerCase().includes(termo);
          const respMatch = (c.respostas ?? []).some(
            (r) =>
              r.texto.toLowerCase().includes(termo) || r.autor.toLowerCase().includes(termo),
          );
          return textoMatch || autorMatch || tagMatch || respMatch;
        })
      : comentarios;

    const fator = direcaoOrdenacao === 'desc' ? 1 : -1;

    return [...base].sort((a, b) => {
      if (ordenacao === 'relevancia') {
        const diffScore = calcularRelevancia(b) - calcularRelevancia(a);
        if (diffScore !== 0) return diffScore * fator;
        const diffLikes = b.likes - a.likes;
        if (diffLikes !== 0) return diffLikes * fator;
        return (b.timestamp - a.timestamp) * fator;
      }
      return (b.timestamp - a.timestamp) * fator;
    });
  }, [comentarios, buscaLocal, ordenacao, direcaoOrdenacao]);

  const listaExibida = comentariosFiltrados.slice(0, visiveis);

  const comentarioDestaque = useMemo(() => {
    const candidatos = comentarios.filter(
      (c) => !c.denunciadoPorMim && c.likes >= 1 && c.likes > c.dislikes,
    );
    if (candidatos.length === 0) return null;
    return [...candidatos].sort(
      (a, b) => b.likes - a.likes || a.dislikes - b.dislikes || b.timestamp - a.timestamp,
    )[0];
  }, [comentarios]);

  const maisCurtidoId = comentarioDestaque?.id ?? null;

  const podePublicar = Boolean((textoInput.trim() || gifComposer) && !publicando);

  const mostrarFeedback = (tipo: 'erro' | 'sucesso', texto: string) => {
    setAvisoLocal({ tipo, texto });
  };

  const reagirComentario = async (id: string, tipo: 'like' | 'dislike') => {
    try {
      await onReagirComentario(id, tipo);
    } catch (erro) {
      mostrarFeedback(
        'erro',
        erro instanceof Error ? erro.message : 'Não foi possível registrar sua reação.',
      );
    }
  };

  const reagirResposta = async (
    avaliacaoId: string,
    respostaId: string,
    tipo: 'like' | 'dislike',
  ) => {
    try {
      await onReagirResposta(avaliacaoId, respostaId, tipo);
    } catch (erro) {
      mostrarFeedback(
        'erro',
        erro instanceof Error ? erro.message : 'Não foi possível registrar sua reação.',
      );
    }
  };

  const enviar = async () => {
    const limpo = textoInput.trim();
    if ((!limpo && !gifComposer) || publicando) return;
    setPublicando(true);
    setAvisoLocal(null);
    try {
      await onAdicionarComentario({
        texto: limpo,
        gifId: gifComposer,
      });
      setTextoInput('');
      setGifComposer(null);
      setGifPickerAberto(false);
    } catch (erro) {
      mostrarFeedback(
        'erro',
        erro instanceof Error ? erro.message : 'Não foi possível publicar seu comentário.',
      );
    } finally {
      setPublicando(false);
    }
  };

  const toggleThread = (avaliacaoId: string) => {
    setThreadsAbertas((prev) => ({
      ...prev,
      [avaliacaoId]: !prev[avaliacaoId],
    }));
  };

  const iniciarEdicao = (item: AvaliacaoTurmaComentario) => {
    setEditandoId(item.id);
    setTextoEdicao(item.texto);
    setGifEdicao(item.gifId ?? null);
    setGifEdicaoAberto(false);
  };

  const salvarEdicao = async (id: string) => {
    if ((!textoEdicao.trim() && !gifEdicao) || salvandoEdicao) return;
    setSalvandoEdicao(true);
    try {
      await onEditarComentario(id, { texto: textoEdicao.trim(), gifId: gifEdicao });
      setEditandoId(null);
      setGifEdicaoAberto(false);
    } catch (erro) {
      mostrarFeedback(
        'erro',
        erro instanceof Error ? erro.message : 'Não foi possível salvar a edição.',
      );
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const abrirResponder = (avaliacaoId: string, autor: string) => {
    if (
      respondendoPara &&
      respondendoPara.avaliacaoId === avaliacaoId &&
      respondendoPara.mencionadoAutor === autor
    ) {
      setRespondendoPara(null);
      setGifRespostaAberto(false);
      return;
    }
    setRespondendoPara({ avaliacaoId, mencionadoAutor: autor });
    setTextoResposta('');
    setGifResposta(null);
    setGifRespostaAberto(false);
  };

  const enviarResposta = async () => {
    if (!respondendoPara || enviandoResposta) return;
    if (!textoResposta.trim() && !gifResposta) return;
    const alvoId = respondendoPara.avaliacaoId;
    setEnviandoResposta(true);
    try {
      await onCriarResposta(alvoId, {
        texto: textoResposta.trim(),
        gifId: gifResposta,
        mencionadoAutor: respondendoPara.mencionadoAutor,
      });
      setThreadsAbertas((prev) => ({ ...prev, [alvoId]: true }));
      setRespondendoPara(null);
      setTextoResposta('');
      setGifResposta(null);
      setGifRespostaAberto(false);
    } catch (erro) {
      mostrarFeedback(
        'erro',
        erro instanceof Error ? erro.message : 'Não foi possível publicar sua resposta.',
      );
    } finally {
      setEnviandoResposta(false);
    }
  };

  const iniciarEdicaoResp = (resp: RespostaTurmaComentario) => {
    setEditandoRespostaId(resp.id);
    setTextoEdicaoResp(resp.texto);
    setGifEdicaoResp(resp.gifId ?? null);
    setGifEdicaoRespAberto(false);
  };

  const salvarEdicaoResp = async (avaliacaoId: string, respostaId: string) => {
    if ((!textoEdicaoResp.trim() && !gifEdicaoResp) || salvandoEdicaoResp) return;
    setSalvandoEdicaoResp(true);
    try {
      await onEditarResposta(avaliacaoId, respostaId, {
        texto: textoEdicaoResp.trim(),
        gifId: gifEdicaoResp,
      });
      setEditandoRespostaId(null);
      setGifEdicaoRespAberto(false);
    } catch (erro) {
      mostrarFeedback(
        'erro',
        erro instanceof Error ? erro.message : 'Não foi possível salvar a resposta.',
      );
    } finally {
      setSalvandoEdicaoResp(false);
    }
  };

  const confirmarDenuncia = async (
    motivo: MotivoDenunciaId,
    detalhe: string,
  ): Promise<boolean> => {
    if (!alvoDenuncia) return false;
    setEnviandoDenuncia(true);
    setErroDenuncia(null);
    try {
      if (alvoDenuncia.tipo === 'comentario') {
        await onDenunciarComentario(alvoDenuncia.id, motivo, detalhe);
      } else {
        await onDenunciarResposta(alvoDenuncia.avaliacaoId, alvoDenuncia.id, motivo, detalhe);
      }
      return true;
    } catch (erro) {
      setErroDenuncia(
        erro instanceof Error ? erro.message : 'Não foi possível enviar a denúncia.',
      );
      return false;
    } finally {
      setEnviandoDenuncia(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!alvoExclusao || excluindo) return;
    setExcluindo(true);
    try {
      if (alvoExclusao.tipo === 'comentario') {
        await onDeletarComentario(alvoExclusao.id);
      } else {
        await onDeletarResposta(alvoExclusao.avaliacaoId, alvoExclusao.id);
      }
      setAlvoExclusao(null);
    } catch (erro) {
      setAlvoExclusao(null);
      mostrarFeedback(
        'erro',
        erro instanceof Error ? erro.message : 'Não foi possível excluir agora.',
      );
    } finally {
      setExcluindo(false);
    }
  };

  const handleWebShortcut = (
    event: { nativeEvent?: { key?: string; ctrlKey?: boolean; metaKey?: boolean } },
    acao: () => void,
  ) => {
    if (Platform.OS !== 'web') return;
    const ne = event.nativeEvent;
    if (ne?.key === 'Enter' && (ne.ctrlKey || ne.metaKey)) {
      acao();
    }
  };

  return (
    <View style={[styles.container, isMobile && styles.containerMobile]}>
      {/* Cabeçalho + botão exclusivo do Resumo */}
      <TituloSecao
        tag={`04 / COMENTÁRIOS • ${comentarios.length}`}
        corTag={theme.colors.warning}
        corTextoTag={theme.colors.dark}
        titulo="Relatos reais sobre a experiência em sala"
        subtitulo="Leia opiniões de estudantes que já cursaram esta matéria com o docente ou compartilhe a sua."
        temaEscuro={true}
        acessorio={
          comentarios.length > 0 ? (
            <Pressable
              onPress={() => setMostrarMetricas((prev) => !prev)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.sortPill,
                isMobile && styles.sortPillMobile,
                styles.iconRowBtn,
                mostrarMetricas && styles.toggleMetricasAtivo,
                pressed && styles.btnPressed,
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
                {mostrarMetricas ? 'OCULTAR RESUMO' : 'VER RESUMO'}
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      {/* Resumo opcional das avaliações + Relato em destaque */}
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
                {totalComNota > 0 ? mediaNotas.toFixed(1) : '—'}
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    size={15}
                    color={theme.colors.primary}
                    fill={totalComNota > 0 && n <= Math.round(mediaNotas) ? theme.colors.primary : 'none'}
                  />
                ))}
              </View>
              <Text style={styles.reviewsScoreCount}>
                {totalComNota} {totalComNota === 1 ? 'avaliação' : 'avaliações'}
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
                  <Text style={styles.destaqueBadgeTxt}>RELATO MAIS ÚTIL</Text>
                </View>
                <TempoRelativoBadge timestamp={comentarioDestaque.timestamp} />
              </View>
              {comentarioDestaque.texto ? (
                <Text style={styles.destaqueTexto}>{comentarioDestaque.texto}</Text>
              ) : null}
              <GifStickerExibicao gifId={comentarioDestaque.gifId} compacto />
              <View style={styles.destaqueMetaRow}>
                <Text style={styles.destaqueMetaTxt}>
                  {comentarioDestaque.autor} • {comentarioDestaque.curso}
                </Text>
                <View style={[styles.reacaoPill, styles.iconRowInline]}>
                  <ThumbsUp size={13} color={theme.colors.dark} strokeWidth={2.4} />
                  <Text style={styles.reacaoTxt}>{comentarioDestaque.likes}</Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Novo Compositor Editorial (limpo, sem semestre e sem estrelas) */}
      <View style={[styles.composerCard, composerFocado && styles.composerCardFocado]}>
        <View style={styles.composerRow}>
          {!isMobile ? <AvatarAutor autor={autorPreview} tamanho={40} /> : null}

          <View style={styles.composerMain}>
            <View style={styles.composerIdentityRow}>
              <Text style={styles.composerAuthorLabel}>
                {usuario?.perfil_privado ? 'Relato anônimo' : `Comentar como ${autorPreview}`}
              </Text>
              <View style={styles.anonPill}>
                <Lock size={10} color={theme.colors.secondary} strokeWidth={2.6} />
                <Text style={styles.anonPillTxt}>100% seguro</Text>
              </View>
            </View>

            <TextInput
              value={textoInput}
              onChangeText={(txt) => {
                setTextoInput(txt);
                if (avisoLocal) setAvisoLocal(null);
              }}
              onFocus={() => setComposerFocado(true)}
              onBlur={() => setComposerFocado(false)}
              onKeyPress={(e) => handleWebShortcut(e, enviar)}
              placeholder="Escreva um comentário sobre as aulas, provas, listas ou a didática..."
              placeholderTextColor={theme.colors.gray}
              multiline
              maxLength={MAX_COMENTARIO}
              style={[
                styles.composerTextarea,
                composerFocado && styles.composerTextareaFocado,
                isMobile && styles.composerTextareaMobile,
              ]}
            />

            {gifComposer ? (
              <PreviewGifSelecionado
                gifId={gifComposer}
                onRemover={() => setGifComposer(null)}
              />
            ) : null}

            {gifPickerAberto ? (
              <BandejaGifPicker
                selecionado={gifComposer}
                onSelect={setGifComposer}
                onFechar={() => setGifPickerAberto(false)}
              />
            ) : null}

            <View style={[styles.composerToolbar, isMobile && styles.composerToolbarMobile]}>
              <View style={styles.composerToolbarLeft}>
                <BotaoGifToggle
                  selecionado={gifComposer}
                  aberto={gifPickerAberto}
                  onToggle={() => setGifPickerAberto((v) => !v)}
                />
                {Platform.OS === 'web' && !isMobile ? (
                  <Text style={styles.atalhoHint}>Ctrl + Enter para publicar</Text>
                ) : null}
              </View>

              <View style={styles.composerToolbarRight}>
                {textoInput.length > 0 ? (
                  <Text
                    style={[
                      styles.charCounter,
                      textoInput.length >= MAX_COMENTARIO - 40 && styles.charCounterAlerta,
                    ]}
                  >
                    {textoInput.length}/{MAX_COMENTARIO}
                  </Text>
                ) : null}

                <View style={!podePublicar ? styles.btnDisabledWrap : undefined}>
                  <CartoonButton
                    variant="primary"
                    size="sm"
                    onPress={podePublicar ? enviar : undefined}
                    icon={
                      publicando ? undefined : (
                        <Send size={13} color={theme.colors.white} strokeWidth={2.5} />
                      )
                    }
                    accessibilityLabel="Publicar comentário"
                  >
                    {publicando ? (
                      <ActivityIndicator size="small" color={theme.colors.white} />
                    ) : (
                      'Publicar'
                    )}
                  </CartoonButton>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Banner de feedback local (visível logo abaixo do compositor) */}
      {avisoLocal ? (
        <View
          style={[
            styles.avisoBanner,
            avisoLocal.tipo === 'erro' ? styles.avisoBannerErro : styles.avisoBannerSucesso,
          ]}
        >
          <Text
            style={[
              styles.avisoBannerTxt,
              avisoLocal.tipo === 'erro' ? styles.avisoBannerTxtErro : styles.avisoBannerTxtSucesso,
            ]}
          >
            {avisoLocal.texto}
          </Text>
          <Pressable onPress={() => setAvisoLocal(null)} accessibilityLabel="Fechar aviso">
            <X size={14} color={theme.colors.dark} strokeWidth={2.5} />
          </Pressable>
        </View>
      ) : null}

      {/* Barra de filtros dos comentários (abaixo da caixa de comentário e acima da lista) */}
      {comentarios.length > 0 ? (
        <View style={[styles.filtrosFeedBar, isMobile && styles.filtrosFeedBarMobile]}>
          <View style={styles.filtrosFeedEsquerda}>
            <Text style={styles.filtrosFeedContagem}>
              {buscaLocal.trim()
                ? `${comentariosFiltrados.length} de ${comentarios.length} relatos`
                : `${comentarios.length} ${comentarios.length === 1 ? 'comentário' : 'comentários'}`}
            </Text>
          </View>

          <View style={[styles.controlesDireita, isMobile && styles.controlesDireitaMobile]}>
            <Text style={styles.ordenarLabel}>Ordenar:</Text>
            {(
              [
                { id: 'relevancia', label: 'RELEVÂNCIA', Icon: Flame },
                { id: 'data', label: 'DATA', Icon: Calendar },
              ] as const
            ).map((op) => {
              const ativo = ordenacao === op.id;
              const Icone = op.Icon;
              return (
                <Pressable
                  key={op.id}
                  onPress={() => {
                    if (ativo) {
                      setDirecaoOrdenacao((d) => (d === 'desc' ? 'asc' : 'desc'));
                    } else {
                      setOrdenacao(op.id);
                      setDirecaoOrdenacao('desc');
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: ativo }}
                  style={({ pressed }) => [
                    styles.sortPill,
                    styles.iconRowBtn,
                    isMobile && styles.sortPillMobile,
                    ativo && styles.sortPillAtivo,
                    pressed && styles.btnPressed,
                  ]}
                >
                  <Icone
                    size={13}
                    color={ativo ? theme.colors.warning : theme.colors.dark}
                    strokeWidth={2.4}
                  />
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

            <Pressable
              onPress={() => setDirecaoOrdenacao((d) => (d === 'desc' ? 'asc' : 'desc'))}
              accessibilityRole="button"
              accessibilityLabel={
                direcaoOrdenacao === 'desc'
                  ? 'Alternar para ordem crescente'
                  : 'Alternar para ordem decrescente'
              }
              style={({ pressed }) => [
                styles.sortPill,
                styles.iconRowBtn,
                styles.sortDirecaoPill,
                isMobile && styles.sortPillMobile,
                pressed && styles.btnPressed,
              ]}
            >
              {direcaoOrdenacao === 'desc' ? (
                <ArrowDownNarrowWide size={13} color={theme.colors.dark} strokeWidth={2.5} />
              ) : (
                <ArrowUpNarrowWide size={13} color={theme.colors.dark} strokeWidth={2.5} />
              )}
              <Text style={[styles.sortTexto, isMobile && styles.sortTextoMobile]}>
                {direcaoOrdenacao === 'desc' ? 'DECRESCENTE' : 'CRESCENTE'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Busca rápida nos relatos quando há volume suficiente */}
      {comentarios.length >= 4 ? (
        <View style={styles.buscaWrap}>
          <Search size={15} color={theme.colors.gray} strokeWidth={2.4} />
          <TextInput
            value={buscaLocal}
            onChangeText={setBuscaLocal}
            placeholder="Filtrar relatos por palavra (ex.: prova, lista, chamada, monitoria)..."
            placeholderTextColor={theme.colors.gray}
            style={styles.buscaInput}
          />
          {buscaLocal.length > 0 ? (
            <Pressable
              onPress={() => setBuscaLocal('')}
              accessibilityLabel="Limpar filtro de relatos"
              style={styles.buscaClearBtn}
            >
              <X size={14} color={theme.colors.dark} strokeWidth={2.5} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Lista de comentários estilo thread (setas curvas SVG + horário relativo) */}
      {listaExibida.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconBox}>
            <MessageSquare size={22} color={theme.colors.dark} strokeWidth={2.3} />
          </View>
          <Text style={styles.emptyTitle}>
            {buscaLocal.trim()
              ? 'Nenhum relato encontrado com esse termo'
              : 'Ainda não há comentários nesta turma'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {buscaLocal.trim()
              ? 'Tente buscar por outra palavra-chave ou limpe o filtro.'
              : 'Seja o primeiro estudante a contar como foram as aulas, provas e a didática!'}
          </Text>
        </View>
      ) : (
        <View style={styles.lista}>
          {listaExibida.map((item, idx) => {
            const ehMeu = Boolean(item.ehMeu);
            const denunciado = Boolean(item.denunciadoPorMim);
            const ehMaisCurtido = Boolean(maisCurtidoId && item.id === maisCurtidoId && !denunciado);
            const emEdicao = editandoId === item.id;
            const respostas = item.respostas ?? [];
            const caixaRespostaAberta = respondendoPara?.avaliacaoId === item.id;
            const threadExpandida = Boolean(threadsAbertas[item.id]);
            const temRamoAbaixo = respostas.length > 0 || caixaRespostaAberta;

            return (
              <CartaoComentarioCascata
                key={item.id}
                indice={idx}
                denunciado={denunciado}
                destaque={ehMaisCurtido}
              >
                {ehMaisCurtido ? (
                  <View style={styles.maisCurtidoHeader}>
                    <View style={styles.maisCurtidoBadge}>
                      <Crown size={12.5} color={theme.colors.dark} strokeWidth={2.5} />
                      <Text style={styles.maisCurtidoBadgeTxt}>MAIS CURTIDO</Text>
                    </View>
                    <Text style={styles.maisCurtidoHint}>
                      Destaque da turma • {item.likes}{' '}
                      {item.likes === 1 ? 'curtida' : 'curtidas'}
                    </Text>
                  </View>
                ) : null}

                {/* Linha principal do comentário com coluna de avatar + trilho vertical */}
                <View style={styles.threadParentRow}>
                  <View style={styles.railCol}>
                    <AvatarAutor autor={item.autor} tamanho={38} />
                    {temRamoAbaixo ? <View style={styles.railVerticalStem} /> : null}
                  </View>

                  <View style={styles.parentContentCol}>
                    <View style={styles.autorCabecalho}>
                      <View style={styles.autorLinha}>
                        <Text style={styles.autorNome}>{item.autor}</Text>
                        <TempoRelativoBadge timestamp={item.timestamp} editado={item.editado} />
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
                      {item.curso ? (
                        <Text style={styles.autorCurso}>{item.curso}</Text>
                      ) : null}
                    </View>

                    {emEdicao ? (
                      <View style={styles.inlineEditBox}>
                        <TextInput
                          value={textoEdicao}
                          onChangeText={setTextoEdicao}
                          onKeyPress={(e) => handleWebShortcut(e, () => salvarEdicao(item.id))}
                          placeholder="Edite seu comentário..."
                          placeholderTextColor={theme.colors.gray}
                          multiline
                          maxLength={MAX_COMENTARIO}
                          style={styles.inlineEditInput}
                        />
                        {gifEdicao ? (
                          <PreviewGifSelecionado
                            gifId={gifEdicao}
                            onRemover={() => setGifEdicao(null)}
                            compacto
                          />
                        ) : null}
                        {gifEdicaoAberto ? (
                          <BandejaGifPicker
                            selecionado={gifEdicao}
                            onSelect={setGifEdicao}
                            onFechar={() => setGifEdicaoAberto(false)}
                            compacto
                          />
                        ) : null}
                        <View style={styles.inlineEditFooter}>
                          <BotaoGifToggle
                            selecionado={gifEdicao}
                            aberto={gifEdicaoAberto}
                            onToggle={() => setGifEdicaoAberto((v) => !v)}
                            compacto
                          />
                          <View style={styles.inlineEditActions}>
                            <Pressable
                              onPress={() => {
                                setEditandoId(null);
                                setGifEdicaoAberto(false);
                              }}
                              style={styles.acaoSecundariaBtn}
                            >
                              <Text style={styles.acaoSecundariaTxt}>Cancelar</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => salvarEdicao(item.id)}
                              disabled={salvandoEdicao}
                              style={styles.acaoPrimariaBtn}
                            >
                              <Text style={styles.acaoPrimariaTxt}>
                                {salvandoEdicao ? 'Salvando...' : 'Salvar'}
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.corpoBloco}>
                        {item.texto ? (
                          <Text style={styles.comentarioTexto}>{item.texto}</Text>
                        ) : null}
                        <GifStickerExibicao gifId={item.gifId} />
                      </View>
                    )}

                    {/* Barra de ações (estilo YouTube + identidade tátil UnBook) */}
                    <View style={styles.comentarioRodape}>
                      <View style={styles.reacoesRow}>
                        <BotaoReacaoAnimado
                          tipo="like"
                          ativo={item.minhaReacao === 'like'}
                          contagem={item.likes}
                          accessibilityLabel="Curtir comentário"
                          onPress={() => reagirComentario(item.id, 'like')}
                        />

                        <BotaoReacaoAnimado
                          tipo="dislike"
                          ativo={item.minhaReacao === 'dislike'}
                          contagem={item.dislikes}
                          mostrarContagemZerada={false}
                          accessibilityLabel="Descurtir comentário"
                          onPress={() => reagirComentario(item.id, 'dislike')}
                        />

                        <Pressable
                          onPress={() => abrirResponder(item.id, item.autor)}
                          style={({ pressed }) => [
                            styles.responderGhostBtn,
                            caixaRespostaAberta && styles.responderGhostBtnAtivo,
                            pressed && styles.btnPressed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.responderBtnTxt,
                              caixaRespostaAberta && styles.responderBtnTxtAtivo,
                            ]}
                          >
                            Responder
                          </Text>
                        </Pressable>
                      </View>

                      <View style={styles.acoesDireitaRow}>
                        {ehMeu ? (
                          <>
                            <Pressable
                              onPress={() => iniciarEdicao(item)}
                              style={({ pressed }) => [
                                styles.acaoSubtleBtn,
                                styles.iconRowInline,
                                pressed && styles.btnPressed,
                              ]}
                            >
                              <Pencil size={12} color={theme.colors.text.secondary} strokeWidth={2.3} />
                              <Text style={styles.acaoSubtleTxt}>Editar</Text>
                            </Pressable>
                            <Pressable
                              onPress={() =>
                                setAlvoExclusao({
                                  tipo: 'comentario',
                                  avaliacaoId: item.id,
                                  id: item.id,
                                  trecho: item.texto,
                                })
                              }
                              style={({ pressed }) => [
                                styles.acaoSubtleBtn,
                                styles.iconRowInline,
                                pressed && styles.btnPressed,
                              ]}
                            >
                              <Trash2 size={12} color={theme.colors.danger} strokeWidth={2.3} />
                              <Text style={styles.acaoDeleteTxt}>Excluir</Text>
                            </Pressable>
                          </>
                        ) : (
                          <Pressable
                            disabled={denunciado}
                            onPress={() => {
                              setErroDenuncia(null);
                              setAlvoDenuncia({
                                tipo: 'comentario',
                                avaliacaoId: item.id,
                                id: item.id,
                                autor: item.autor,
                                trecho: item.texto,
                              });
                            }}
                            style={({ pressed }) => [
                              styles.denunciarBtn,
                              styles.iconRowInline,
                              pressed && !denunciado && styles.btnPressed,
                            ]}
                          >
                            <Flag
                              size={12}
                              color={denunciado ? theme.colors.danger : theme.colors.gray}
                              strokeWidth={2.3}
                            />
                            <Text
                              style={[
                                styles.denunciarTxt,
                                denunciado && styles.denunciarTxtAtivo,
                              ]}
                            >
                              {denunciado ? 'Denunciado' : 'Denunciar'}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </View>
                </View>

                {/* Compositor de resposta inline conectado ao trilho curvo SVG */}
                {caixaRespostaAberta && respondendoPara ? (
                  <View style={styles.threadBranchRow}>
                    <View style={styles.railCol}>
                      {respostas.length > 0 ? <View style={styles.railContinuousLine} /> : null}
                      <CurvaThreadSvg />
                    </View>

                    <View style={styles.branchContentCol}>
                      <View style={styles.replyComposerBox}>
                        <View style={styles.replyComposerHeader}>
                          <CornerDownRight
                            size={13}
                            color={theme.colors.primary}
                            strokeWidth={2.5}
                          />
                          <Text style={styles.replyComposerLabel}>
                            Respondendo a{' '}
                            <Text style={styles.replyMentionInline}>
                              @{respondendoPara.mencionadoAutor}
                            </Text>
                          </Text>
                          <Pressable
                            onPress={() => {
                              setRespondendoPara(null);
                              setGifRespostaAberto(false);
                            }}
                            accessibilityLabel="Fechar resposta"
                          >
                            <X size={14} color={theme.colors.gray} strokeWidth={2.5} />
                          </Pressable>
                        </View>

                        <TextInput
                          value={textoResposta}
                          onChangeText={setTextoResposta}
                          onKeyPress={(e) => handleWebShortcut(e, enviarResposta)}
                          placeholder={`Adicione uma resposta para @${respondendoPara.mencionadoAutor}...`}
                          placeholderTextColor={theme.colors.gray}
                          multiline
                          maxLength={MAX_RESPOSTA}
                          style={styles.replyInput}
                        />

                        {gifResposta ? (
                          <PreviewGifSelecionado
                            gifId={gifResposta}
                            onRemover={() => setGifResposta(null)}
                            compacto
                          />
                        ) : null}

                        {gifRespostaAberto ? (
                          <BandejaGifPicker
                            selecionado={gifResposta}
                            onSelect={setGifResposta}
                            onFechar={() => setGifRespostaAberto(false)}
                            compacto
                          />
                        ) : null}

                        <View style={styles.inlineEditFooter}>
                          <BotaoGifToggle
                            selecionado={gifResposta}
                            aberto={gifRespostaAberto}
                            onToggle={() => setGifRespostaAberto((v) => !v)}
                            compacto
                          />
                          <View style={styles.inlineEditActions}>
                            <Pressable
                              onPress={() => {
                                setRespondendoPara(null);
                                setGifRespostaAberto(false);
                              }}
                              style={styles.acaoSecundariaBtn}
                            >
                              <Text style={styles.acaoSecundariaTxt}>Cancelar</Text>
                            </Pressable>
                            <Pressable
                              onPress={enviarResposta}
                              disabled={enviandoResposta || (!textoResposta.trim() && !gifResposta)}
                              style={[
                                styles.acaoPrimariaBtn,
                                (!textoResposta.trim() && !gifResposta) && styles.btnDisabledWrap,
                              ]}
                            >
                              <Text style={styles.acaoPrimariaTxt}>
                                {enviandoResposta ? 'Enviando...' : 'Responder'}
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>
                ) : null}

                {/* Thread de respostas estilo YouTube (recolhida -> "N respostas ⌄", expandida -> ramos curvos + "Ocultar respostas ⌃") */}
                {respostas.length > 0 ? (
                  threadExpandida ? (
                    <>
                      {respostas.map((resp) => {
                        const respMinha = Boolean(resp.ehMeu);
                        const respDenunciada = Boolean(resp.denunciadoPorMim);
                        const respEditando = editandoRespostaId === resp.id;

                        return (
                          <View key={resp.id} style={styles.threadBranchRow}>
                            <View style={styles.railCol}>
                              <View style={styles.railContinuousLine} />
                              <CurvaThreadSvg />
                            </View>

                            <View
                              style={[
                                styles.replyItemWrap,
                                respDenunciada && styles.replyItemDenunciada,
                              ]}
                            >
                              <AvatarAutor autor={resp.autor} tamanho={30} />

                              <View style={styles.replyItemBody}>
                                <View style={styles.autorLinha}>
                                  <Text style={styles.respostaAutor}>{resp.autor}</Text>
                                  <TempoRelativoBadge
                                    timestamp={resp.timestamp}
                                    editado={resp.editado}
                                  />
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

                                {resp.curso ? (
                                  <Text style={styles.respostaMeta}>{resp.curso}</Text>
                                ) : null}

                                {respEditando ? (
                                  <View style={styles.inlineEditBox}>
                                    <TextInput
                                      value={textoEdicaoResp}
                                      onChangeText={setTextoEdicaoResp}
                                      onKeyPress={(e) =>
                                        handleWebShortcut(e, () =>
                                          salvarEdicaoResp(item.id, resp.id),
                                        )
                                      }
                                      placeholder="Edite sua resposta..."
                                      placeholderTextColor={theme.colors.gray}
                                      multiline
                                      maxLength={MAX_RESPOSTA}
                                      style={styles.replyInput}
                                    />
                                    {gifEdicaoResp ? (
                                      <PreviewGifSelecionado
                                        gifId={gifEdicaoResp}
                                        onRemover={() => setGifEdicaoResp(null)}
                                        compacto
                                      />
                                    ) : null}
                                    {gifEdicaoRespAberto ? (
                                      <BandejaGifPicker
                                        selecionado={gifEdicaoResp}
                                        onSelect={setGifEdicaoResp}
                                        onFechar={() => setGifEdicaoRespAberto(false)}
                                        compacto
                                      />
                                    ) : null}
                                    <View style={styles.inlineEditFooter}>
                                      <BotaoGifToggle
                                        selecionado={gifEdicaoResp}
                                        aberto={gifEdicaoRespAberto}
                                        onToggle={() => setGifEdicaoRespAberto((v) => !v)}
                                        compacto
                                      />
                                      <View style={styles.inlineEditActions}>
                                        <Pressable
                                          onPress={() => {
                                            setEditandoRespostaId(null);
                                            setGifEdicaoRespAberto(false);
                                          }}
                                          style={styles.acaoSecundariaBtn}
                                        >
                                          <Text style={styles.acaoSecundariaTxt}>Cancelar</Text>
                                        </Pressable>
                                        <Pressable
                                          onPress={() => salvarEdicaoResp(item.id, resp.id)}
                                          disabled={salvandoEdicaoResp}
                                          style={styles.acaoPrimariaBtn}
                                        >
                                          <Text style={styles.acaoPrimariaTxt}>
                                            {salvandoEdicaoResp ? 'Salvando...' : 'Salvar'}
                                          </Text>
                                        </Pressable>
                                      </View>
                                    </View>
                                  </View>
                                ) : (
                                  <View style={styles.corpoBloco}>
                                    {resp.texto || resp.mencionadoAutor ? (
                                      <Text style={styles.respostaTexto}>
                                        {resp.mencionadoAutor ? (
                                          <Text style={styles.replyMentionInline}>
                                            @{resp.mencionadoAutor}{' '}
                                          </Text>
                                        ) : null}
                                        {resp.texto}
                                      </Text>
                                    ) : null}
                                    <GifStickerExibicao gifId={resp.gifId} compacto />
                                  </View>
                                )}

                                <View style={styles.comentarioRodape}>
                                  <View style={styles.reacoesRow}>
                                    <BotaoReacaoAnimado
                                      tipo="like"
                                      ativo={resp.minhaReacao === 'like'}
                                      contagem={resp.likes}
                                      compacto
                                      accessibilityLabel="Curtir resposta"
                                      onPress={() => reagirResposta(item.id, resp.id, 'like')}
                                    />

                                    <BotaoReacaoAnimado
                                      tipo="dislike"
                                      ativo={resp.minhaReacao === 'dislike'}
                                      contagem={resp.dislikes}
                                      mostrarContagemZerada={false}
                                      compacto
                                      accessibilityLabel="Descurtir resposta"
                                      onPress={() => reagirResposta(item.id, resp.id, 'dislike')}
                                    />

                                    <Pressable
                                      onPress={() => abrirResponder(item.id, resp.autor)}
                                      style={({ pressed }) => [
                                        styles.responderGhostBtn,
                                        pressed && styles.btnPressed,
                                      ]}
                                    >
                                      <Text style={styles.responderBtnTxtSmall}>Responder</Text>
                                    </Pressable>
                                  </View>

                                  <View style={styles.acoesDireitaRow}>
                                    {respMinha ? (
                                      <>
                                        <Pressable
                                          onPress={() => iniciarEdicaoResp(resp)}
                                          style={({ pressed }) => [
                                            styles.acaoSubtleBtn,
                                            styles.iconRowInline,
                                            pressed && styles.btnPressed,
                                          ]}
                                        >
                                          <Pencil
                                            size={11}
                                            color={theme.colors.text.secondary}
                                            strokeWidth={2.3}
                                          />
                                          <Text style={styles.acaoSubtleTxt}>Editar</Text>
                                        </Pressable>
                                        <Pressable
                                          onPress={() =>
                                            setAlvoExclusao({
                                              tipo: 'resposta',
                                              avaliacaoId: item.id,
                                              id: resp.id,
                                              trecho: resp.texto,
                                            })
                                          }
                                          style={({ pressed }) => [
                                            styles.acaoSubtleBtn,
                                            styles.iconRowInline,
                                            pressed && styles.btnPressed,
                                          ]}
                                        >
                                          <Trash2
                                            size={11}
                                            color={theme.colors.danger}
                                            strokeWidth={2.3}
                                          />
                                          <Text style={styles.acaoDeleteTxt}>Excluir</Text>
                                        </Pressable>
                                      </>
                                    ) : (
                                      <Pressable
                                        disabled={respDenunciada}
                                        onPress={() => {
                                          setErroDenuncia(null);
                                          setAlvoDenuncia({
                                            tipo: 'resposta',
                                            avaliacaoId: item.id,
                                            id: resp.id,
                                            autor: resp.autor,
                                            trecho: resp.texto,
                                          });
                                        }}
                                        style={({ pressed }) => [
                                          styles.denunciarBtn,
                                          styles.iconRowInline,
                                          pressed && !respDenunciada && styles.btnPressed,
                                        ]}
                                      >
                                        <Flag
                                          size={11}
                                          color={
                                            respDenunciada
                                              ? theme.colors.danger
                                              : theme.colors.gray
                                          }
                                          strokeWidth={2.3}
                                        />
                                        <Text
                                          style={[
                                            styles.denunciarTxt,
                                            respDenunciada && styles.denunciarTxtAtivo,
                                          ]}
                                        >
                                          {respDenunciada ? 'Denunciado' : 'Denunciar'}
                                        </Text>
                                      </Pressable>
                                    )}
                                  </View>
                                </View>
                              </View>
                            </View>
                          </View>
                        );
                      })}

                      {/* Botão "Ocultar respostas ⌃" conectado ao final do trilho */}
                      <View style={styles.threadToggleRow}>
                        <View style={styles.railCol}>
                          <CurvaThreadSvg altura={24} />
                        </View>
                        <Pressable
                          onPress={() => toggleThread(item.id)}
                          accessibilityRole="button"
                          style={({ pressed }) => [
                            styles.threadTogglePill,
                            pressed && styles.btnPressed,
                          ]}
                        >
                          <Text style={styles.threadToggleTxt}>Ocultar respostas</Text>
                          <ChevronUp size={14} color={theme.colors.primary} strokeWidth={2.6} />
                        </Pressable>
                      </View>
                    </>
                  ) : (
                    /* Estado recolhido: curva SVG apontando para "N respostas ⌄" */
                    <View style={styles.threadToggleRow}>
                      <View style={styles.railCol}>
                        <CurvaThreadSvg altura={24} />
                      </View>
                      <Pressable
                        onPress={() => toggleThread(item.id)}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.threadTogglePill,
                          styles.threadTogglePillFechada,
                          pressed && styles.btnPressed,
                        ]}
                      >
                        <Text style={styles.threadToggleTxt}>
                          {respostas.length}{' '}
                          {respostas.length === 1 ? 'resposta' : 'respostas'}
                        </Text>
                        <ChevronDown size={14} color={theme.colors.primary} strokeWidth={2.6} />
                      </Pressable>
                    </View>
                  )
                ) : null}
              </CartaoComentarioCascata>
            );
          })}
        </View>
      )}

      {visiveis < comentariosFiltrados.length ? (
        <View style={styles.carregarMaisWrap}>
          <CartoonButton
            variant="white"
            size="md"
            onPress={() => setVisiveis((v) => v + 6)}
          >
            CARREGAR MAIS COMENTÁRIOS
          </CartoonButton>
        </View>
      ) : null}

      <ModalDenunciaComentario
        key={alvoDenuncia ? `${alvoDenuncia.tipo}-${alvoDenuncia.id}` : 'modal-denuncia-fechado'}
        visible={Boolean(alvoDenuncia)}
        tipoAlvo={alvoDenuncia?.tipo}
        autorAlvo={alvoDenuncia?.autor}
        trechoAlvo={alvoDenuncia?.trecho}
        enviando={enviandoDenuncia}
        erroExterno={erroDenuncia}
        onClose={() => {
          setAlvoDenuncia(null);
          setErroDenuncia(null);
        }}
        onConfirmar={confirmarDenuncia}
      />

      <ModalConfirmacaoExclusao
        visible={Boolean(alvoExclusao)}
        tipo={alvoExclusao?.tipo ?? 'comentario'}
        trecho={alvoExclusao?.trecho}
        excluindo={excluindo}
        onClose={() => setAlvoExclusao(null)}
        onConfirmar={confirmarExclusao}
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
    gap: 18,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingTop: 36,
    paddingBottom: 44,
  },
  controlesDireita: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  controlesDireitaMobile: {
    width: '100%',
    gap: 6,
  },
  filtrosFeedBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: 2,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
  },
  filtrosFeedBarMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
  },
  filtrosFeedEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filtrosFeedContagem: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.3,
  },
  ordenarLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.88)',
    marginRight: 2,
  },
  sortPill: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 11,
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
  sortDirecaoPill: {
    backgroundColor: theme.colors.surface.cardWarm,
  },
  sortTexto: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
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
  toggleMetricasAtivo: {
    backgroundColor: theme.colors.warning,
  },
  toggleMetricasAtivoTxt: {
    color: theme.colors.dark,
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
    borderRadius: theme.borderRadius.sm,
    padding: 18,
    ...sombra(4),
  },
  reviewsScoreBox: {
    minWidth: 160,
    backgroundColor: '#EEF2FF',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  reviewsScoreNum: {
    fontSize: 36,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginVertical: 2,
  },
  reviewsScoreCount: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text.secondary,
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
    backgroundColor: theme.colors.lightGray,
    borderRadius: 5,
    overflow: 'hidden',
  },
  reviewsDistFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 5,
  },
  reviewsDistCount: {
    width: 68,
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
    textAlign: 'right',
  },
  destaqueCard: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    padding: 18,
    gap: 10,
    ...sombra(4),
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
    borderRadius: theme.borderRadius.xs,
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
    color: theme.colors.text.primary,
  },

  /* --- Compositor Moderno UnBook --- */
  composerCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm + 2,
    padding: 16,
    ...sombra(5),
  },
  composerCardFocado: {
    ...sombra(6),
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  composerMain: {
    flex: 1,
    gap: 10,
  },
  composerIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  composerAuthorLabel: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  anonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  anonPillTxt: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.secondary,
  },
  composerTextarea: {
    minHeight: 84,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.dark,
    textAlignVertical: 'top',
    ...(Platform.OS === 'web'
      ? ({
          outlineStyle: 'none',
          transition: 'border-color 0.15s ease, background-color 0.15s ease',
        } as object)
      : {}),
  },
  composerTextareaFocado: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.white,
  },
  composerTextareaMobile: {
    minHeight: 76,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14.5,
  },
  composerToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 2,
  },
  composerToolbarMobile: {
    gap: 8,
  },
  composerToolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  composerToolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  atalhoHint: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  charCounter: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  charCounterAlerta: {
    color: theme.colors.danger,
    fontWeight: '900',
  },
  btnDisabledWrap: {
    opacity: 0.48,
  },

  /* --- Banner local & Busca --- */
  avisoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...sombra(3),
  },
  avisoBannerErro: {
    backgroundColor: '#FEE2E2',
  },
  avisoBannerSucesso: {
    backgroundColor: '#ECFDF5',
  },
  avisoBannerTxt: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
  },
  avisoBannerTxtErro: {
    color: '#991B1B',
  },
  avisoBannerTxtSucesso: {
    color: '#065F46',
  },
  buscaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...sombra(3),
  },
  buscaInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  buscaClearBtn: {
    padding: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },

  /* --- Empty state --- */
  emptyCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm + 2,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
    ...sombra(4),
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    maxWidth: 440,
  },

  /* --- Feed de Comentários + Trilho Curvo YouTube --- */
  lista: {
    gap: 14,
  },
  comentarioCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm + 2,
    paddingHorizontal: 18,
    paddingVertical: 16,
    ...sombra(4),
    ...(Platform.OS === 'web'
      ? ({ transition: 'box-shadow 0.16s ease, transform 0.16s ease' } as object)
      : {}),
  },
  comentarioCardDenunciado: {
    borderColor: theme.colors.danger,
    borderWidth: 2.5,
    backgroundColor: '#FFF8F8',
  },
  comentarioCardHover: {
    ...sombra(6),
  },
  comentarioCardDestaque: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    paddingLeft: 22,
    position: 'relative',
    ...sombra(5),
  },
  faixaLateralDestaque: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    backgroundColor: theme.colors.warning,
    borderRightWidth: 1.5,
    borderRightColor: theme.colors.dark,
    borderTopLeftRadius: theme.borderRadius.sm,
    borderBottomLeftRadius: theme.borderRadius.sm,
  },
  maisCurtidoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.surface.card,
  },
  maisCurtidoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.warning,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
    ...sombra(2),
  },
  maisCurtidoBadgeTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  maisCurtidoHint: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  threadParentRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  railCol: {
    width: 38,
    alignItems: 'center',
    position: 'relative',
  },
  railVerticalStem: {
    flex: 1,
    width: 2,
    backgroundColor: COR_TRILHO_THREAD,
    marginTop: 4,
    borderRadius: 1,
  },
  railContinuousLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 18,
    width: 2,
    backgroundColor: COR_TRILHO_THREAD,
  },
  parentContentCol: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 6,
    gap: 7,
  },
  threadBranchRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  branchContentCol: {
    flex: 1,
    paddingLeft: 6,
    paddingTop: 6,
    paddingBottom: 6,
  },
  replyItemWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingLeft: 6,
    paddingTop: 6,
    paddingBottom: 10,
    borderRadius: theme.borderRadius.xs + 2,
  },
  replyItemDenunciada: {
    backgroundColor: '#FFF5F5',
    paddingHorizontal: 8,
    marginVertical: 2,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
  },
  replyItemBody: {
    flex: 1,
    gap: 4,
  },
  threadToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  threadTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 6,
    marginTop: 3,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.full,
    backgroundColor: '#EEF2FF',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'background-color 0.14s ease, transform 0.14s ease' } as object)
      : {}),
  },
  threadTogglePillFechada: {
    backgroundColor: '#EEF2FF',
  },
  threadToggleTxt: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.primary,
  },

  /* --- Avatares & Metadados --- */
  avatarBase: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarIniciais: {
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  autorCabecalho: {
    gap: 1,
  },
  autorLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  autorNome: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  tempoRelativoTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  autorCurso: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  voceBadge: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 4,
    paddingHorizontal: 5,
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
    borderColor: theme.colors.danger,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  denunciadoBadgeTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#991B1B',
  },
  palavraChip: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  palavraChipTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  corpoBloco: {
    gap: 4,
  },
  comentarioTexto: {
    fontSize: 15,
    lineHeight: 22.5,
    color: theme.colors.text.primary,
  },
  respostaAutor: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  respostaMeta: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  respostaTexto: {
    fontSize: 14,
    lineHeight: 20.5,
    color: theme.colors.text.primary,
  },

  /* --- Barra de ações estilo YouTube + UnBook --- */
  comentarioRodape: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  reacoesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  reacaoPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: theme.colors.background,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'background-color 0.14s ease, border-color 0.14s ease' } as object)
      : {}),
  },
  reacaoPillCompacta: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reacaoLikeAtiva: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  reacaoDislikeAtiva: {
    backgroundColor: '#FEE2E2',
    borderColor: theme.colors.danger,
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
  reacaoLikeTxt: {
    color: theme.colors.secondary,
  },
  reacaoDislikeTxt: {
    color: theme.colors.danger,
  },
  responderGhostBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'background-color 0.14s ease' } as object)
      : {}),
  },
  responderGhostBtnAtivo: {
    backgroundColor: '#EEF2FF',
  },
  responderBtnTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  responderBtnTxtAtivo: {
    color: theme.colors.primary,
  },
  responderBtnTxtSmall: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  acoesDireitaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  acaoSubtleBtn: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.xs,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  acaoSubtleTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  acaoDeleteTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.danger,
  },
  denunciarBtn: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.xs,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  denunciarTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  denunciarTxtAtivo: {
    color: theme.colors.danger,
    fontWeight: '800',
  },

  /* --- Edição & Resposta Inline --- */
  inlineEditBox: {
    gap: 10,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    padding: 10,
  },
  inlineEditInput: {
    minHeight: 72,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs + 2,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  inlineEditFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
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
    borderRadius: theme.borderRadius.xs + 2,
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
    borderRadius: theme.borderRadius.xs + 2,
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
    backgroundColor: '#F4F7FF',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
    borderRadius: theme.borderRadius.sm,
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
    color: theme.colors.text.primary,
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
    borderRadius: theme.borderRadius.xs + 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
    lineHeight: 19.5,
    color: theme.colors.dark,
    textAlignVertical: 'top',
  },
  carregarMaisWrap: {
    alignItems: 'center',
    marginTop: 8,
  },
  btnPressed: {
    transform: [{ scale: 0.97 }],
  },
});
