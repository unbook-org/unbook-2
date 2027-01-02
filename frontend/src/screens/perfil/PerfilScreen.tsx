import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Coins,
  Gift,
  LogOut,
  MessageSquareText,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { CubeTransition } from '../../components/CubeTransition';
import { Footer } from '../../components/Footer';
import { FluxogramaView } from '../../components/fluxograma';
import { Navbar } from '../../components/Navbar';
import { SkeletonBlock } from '../../components/SkeletonLoader';
import { curva, curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ApiError, listarCursosApi, type CursoResumo } from '../../services/api';
import {
  buscarAtividadePerfilApi,
  type AtividadePerfil,
  type MinhaAvaliacao,
  type TransacaoUnbookins,
} from '../../services/auth';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { formatarEntradaSemestre } from '../../utils/horario';
import { estiloNivelEnsino } from '../../utils/nivelEnsino';
import { sombra } from '../materia/estilos';

export const STICKERS_AVATAR = [
  { id: 'capivara_alfa', emoji: '🎓', rotulo: 'UnB', bg: '#DBEAFE' },
  { id: 'raposa', emoji: '🦊', rotulo: 'Raposa', bg: '#FFEDD5' },
  { id: 'coruja', emoji: '🦉', rotulo: 'Coruja', bg: '#EDE9FE' },
  { id: 'foguete', emoji: '🚀', rotulo: 'Foguete', bg: '#D1FAE5' },
  { id: 'raio', emoji: '⚡', rotulo: 'Raio', bg: '#FEF9C3' },
  { id: 'tranquilo', emoji: '😎', rotulo: 'SS Papai', bg: '#FCE7F3' },
] as const;

export function obterEmojiAvatar(id?: string | null): string {
  return STICKERS_AVATAR.find((item) => item.id === id)?.emoji ?? '🎓';
}

export function obterCorAvatar(id?: string | null): string {
  return STICKERS_AVATAR.find((item) => item.id === id)?.bg ?? '#DBEAFE';
}

function extrairMatricula(email?: string | null): string {
  const parteLocal = (email || '').split('@')[0]?.trim();
  return parteLocal || 'UNB';
}

function gerarBarrasCodigo(chave: string): number[] {
  const seed = chave || 'unbook-unb';
  const barras: number[] = [];
  for (let i = 0; i < 18; i += 1) {
    const code = seed.charCodeAt(i % seed.length) + i * 7;
    barras.push((code % 3) + 1);
  }
  return barras;
}

function formatarDataPtBr(iso?: string | null): string {
  if (!iso) return 'Agora';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return 'Agora';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatarDataHoraPtBr(iso?: string | null): string {
  if (!iso) return '';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const transitionWeb = (props: string, ms = 180) =>
  Platform.OS === 'web'
    ? ({
        transitionProperty: props,
        transitionDuration: `${ms}ms`,
        transitionTimingFunction: curvaCss.saida,
      } as object)
    : {};

function ToggleSwitch({
  value,
  onToggle,
  label,
}: {
  value: boolean;
  onToggle: () => void;
  label: string;
}) {
  const reducedMotion = useReducedMotion();
  const [knobX] = useState(() => new Animated.Value(value ? 18 : 2));

  useEffect(() => {
    if (reducedMotion) {
      knobX.setValue(value ? 18 : 2);
      return;
    }
    Animated.timing(knobX, {
      toValue: value ? 18 : 2,
      duration: 180,
      easing: curva.saida,
      useNativeDriver: true,
    }).start();
  }, [value, knobX, reducedMotion]);

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [
        styles.switchTrack,
        value && styles.switchTrackOn,
        pressed && styles.switchPressed,
      ]}
    >
      <Animated.View
        style={[
          styles.switchKnob,
          { transform: [{ translateX: knobX }] },
        ]}
      />
    </Pressable>
  );
}

const STATUS_BADGE: Record<string, { label: string; bg: string; cor: string; borda: string }> = {
  passei: { label: 'APROVADO', bg: '#D1FAE5', cor: '#065F46', borda: '#009A5E' },
  tranquei: { label: 'TRANCADO', bg: '#FEF3C7', cor: '#92400E', borda: '#D97706' },
  reprovei: { label: 'REPROVADO', bg: '#FEE2E2', cor: '#991B1B', borda: '#DC2626' },
};

export interface PerfilScreenProps {
  onVoltar: () => void;
  onIrParaLogin: () => void;
  onIrParaCadastro: () => void;
  onNavigateGrade?: () => void;
  onAbrirMateria?: (codigo: string, nivelRaw?: string | null) => void;
  onAbrirTurmaAvaliada?: (avaliacao: MinhaAvaliacao) => void;
  onAbrirFluxogramaCatalogo?: () => void;
}

export function PerfilScreen({
  onVoltar,
  onIrParaLogin,
  onIrParaCadastro,
  onNavigateGrade,
  onAbrirMateria,
  onAbrirTurmaAvaliada,
  onAbrirFluxogramaCatalogo,
}: PerfilScreenProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 1440;
  const reducedMotion = useReducedMotion();
  const { usuario, token, autenticado, carregandoSessao, atualizarPerfil, sair } = useAuth();

  const [ultimoId, setUltimoId] = useState<string | null>(null);
  const [apelido, setApelido] = useState('');
  const [curso, setCurso] = useState('');
  const [cursoCodigo, setCursoCodigo] = useState<string | null>(null);
  const [cursosOficiais, setCursosOficiais] = useState<CursoResumo[]>([]);
  const [pickerCursoAberto, setPickerCursoAberto] = useState(false);
  const [buscaCursoPerfil, setBuscaCursoPerfil] = useState('');
  const [semestreIngresso, setSemestreIngresso] = useState('');
  const [avatar, setAvatar] = useState('capivara_alfa');
  const [exibirCurso, setExibirCurso] = useState(true);
  const [perfilPrivado, setPerfilPrivado] = useState(false);

  const [pickerAvatarAberto, setPickerAvatarAberto] = useState(false);
  const [pickerAnim] = useState(() => new Animated.Value(0));

  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);
  const [sucessoSalvar, setSucessoSalvar] = useState(false);

  const [atividade, setAtividade] = useState<AtividadePerfil | null>(null);
  const [carregandoAtividade, setCarregandoAtividade] = useState(false);
  const [erroAtividade, setErroAtividade] = useState<string | null>(null);
  const [tentativaAtividade, setTentativaAtividade] = useState(0);

  useEffect(() => {
    if (!pickerAvatarAberto) {
      pickerAnim.setValue(0);
      return;
    }
    if (reducedMotion) {
      pickerAnim.setValue(1);
      return;
    }
    pickerAnim.setValue(0);
    Animated.timing(pickerAnim, {
      toValue: 1,
      duration: 180,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [pickerAvatarAberto, pickerAnim, reducedMotion]);

  if (usuario && usuario.id !== ultimoId) {
    setUltimoId(usuario.id);
    setApelido(usuario.apelido_anonimo);
    setCurso(usuario.curso_nome);
    setCursoCodigo(usuario.curso_codigo ?? null);
    setSemestreIngresso(usuario.semestre_ingresso);
    setAvatar(usuario.sticker_avatar || 'capivara_alfa');
    setExibirCurso(usuario.exibir_curso_avaliacoes ?? true);
    setPerfilPrivado(usuario.perfil_privado ?? false);
  }

  useEffect(() => {
    const controller = new AbortController();
    listarCursosApi({}, controller.signal)
      .then((lista) => setCursosOficiais(lista))
      .catch(() => {
        // Silencioso: fallback mantém curso_nome atual
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!autenticado || !token) return;
    const controller = new AbortController();
    let ativo = true;

    Promise.resolve().then(() => {
      if (!ativo) return;
      setCarregandoAtividade(true);
      setErroAtividade(null);
    });

    buscarAtividadePerfilApi(token, controller.signal)
      .then((dados) => {
        if (ativo) setAtividade(dados);
      })
      .catch((erro) => {
        if (!ativo) return;
        if (erro instanceof Error && erro.name === 'AbortError') return;
        setErroAtividade(
          erro instanceof ApiError
            ? erro.message
            : 'Não foi possível carregar seu extrato e avaliações.',
        );
      })
      .finally(() => {
        if (ativo) setCarregandoAtividade(false);
      });

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [autenticado, token, tentativaAtividade, usuario?.unbookins, usuario?.avaliacoes_count]);

  const temAlteracoes = Boolean(
    usuario &&
      (apelido !== usuario.apelido_anonimo ||
        curso !== usuario.curso_nome ||
        (cursoCodigo ?? null) !== (usuario.curso_codigo ?? null) ||
        semestreIngresso !== usuario.semestre_ingresso ||
        avatar !== (usuario.sticker_avatar || 'capivara_alfa') ||
        exibirCurso !== (usuario.exibir_curso_avaliacoes ?? true) ||
        perfilPrivado !== (usuario.perfil_privado ?? false)),
  );

  const handleCancelar = useCallback(() => {
    if (!usuario) return;
    setApelido(usuario.apelido_anonimo);
    setCurso(usuario.curso_nome);
    setCursoCodigo(usuario.curso_codigo ?? null);
    setSemestreIngresso(usuario.semestre_ingresso);
    setAvatar(usuario.sticker_avatar || 'capivara_alfa');
    setExibirCurso(usuario.exibir_curso_avaliacoes ?? true);
    setPerfilPrivado(usuario.perfil_privado ?? false);
    setPickerCursoAberto(false);
    setErroSalvar(null);
    setSucessoSalvar(false);
  }, [usuario]);

  const handleSalvar = async () => {
    if (salvando) return;
    setErroSalvar(null);
    setSucessoSalvar(false);
    if (apelido.trim().length < 2) {
      setErroSalvar('O apelido deve ter pelo menos 2 caracteres.');
      return;
    }
    setSalvando(true);
    try {
      await atualizarPerfil({
        apelido_anonimo: apelido.trim(),
        curso_nome: curso.trim(),
        curso_codigo: cursoCodigo,
        semestre_ingresso: semestreIngresso.trim(),
        sticker_avatar: avatar,
        exibir_curso_avaliacoes: exibirCurso,
        perfil_privado: perfilPrivado,
      });
      setPickerCursoAberto(false);
      setSucessoSalvar(true);
    } catch (erro) {
      setErroSalvar(
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível salvar suas alterações.',
      );
    } finally {
      setSalvando(false);
    }
  };

  const handleSair = async () => {
    await sair();
    onVoltar();
  };

  const saldoExibido = atividade?.unbookins ?? usuario?.unbookins ?? 0;
  const transacoes: TransacaoUnbookins[] = atividade?.transacoes ?? [];
  const avaliacoes: MinhaAvaliacao[] = atividade?.avaliacoes ?? [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <CartoonAnimationStyles />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          !carregandoSessao &&
            autenticado &&
            usuario &&
            (isMobile ? styles.scrollPadFooterMobile : styles.scrollPadFooter),
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Navbar
          onPressLogo={onVoltar}
          onPressExplore={onVoltar}
          onPressSchedule={onNavigateGrade}
          onPressLogin={onIrParaLogin}
          onPressRegister={onIrParaCadastro}
        />

        {carregandoSessao ? (
          <View style={styles.faixaBranca}>
            <View style={[styles.container, isMobile && styles.containerMobile]}>
              <View style={[styles.caixaCentro, isMobile && styles.caixaCentroMobile]}>
                <ActivityIndicator size="large" color={theme.colors.secondary} />
                <Text style={styles.estadoTexto}>Carregando seu perfil...</Text>
              </View>
            </View>
          </View>
        ) : !autenticado || !usuario ? (
          <View style={styles.faixaCreme}>
            <View style={[styles.container, isMobile && styles.containerMobile]}>
              <View style={styles.voltarWrap}>
                <CartoonButton
                  variant="white"
                  appearance="outline"
                  size="sm"
                  uppercase={false}
                  leftIcon={<ArrowLeft size={16} color={theme.colors.dark} strokeWidth={2.5} />}
                  onPress={onVoltar}
                >
                  Voltar ao início
                </CartoonButton>
              </View>

              <View style={[styles.caixaCentro, isMobile && styles.caixaCentroMobile]}>
                <ShieldCheck size={40} color={theme.colors.primary} strokeWidth={2.3} />
                <Text style={styles.cardTituloGrande}>Entre para gerenciar seu perfil</Text>
                <Text style={styles.estadoTexto}>
                  Acesse com seu e-mail institucional da UnB para editar preferências, ver suas avaliações e acompanhar seus UnBookins.
                </Text>
                <View style={styles.botoesAuthRow}>
                  <CartoonButton variant="primary" size="md" onPress={onIrParaLogin}>
                    Entrar
                  </CartoonButton>
                  <CartoonButton variant="white" size="md" onPress={onIrParaCadastro}>
                    Criar conta
                  </CartoonButton>
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.conteudo}>
            {/* BANDA 1: Crachá Estudantil UnBook (full-bleed no container) */}
            <View style={styles.faixaHeader}>
              {/* Faixa superior verde UnB ocupando toda a largura */}
              <View style={styles.crachaFaixaTopo}>
                <View
                  style={[
                    styles.crachaFaixaInner,
                    isMobile && styles.crachaFaixaInnerMobile,
                  ]}
                >
                  <View style={styles.crachaFaixaEsquerda}>
                    <CartoonButton
                      variant="white"
                      size="xs"
                      leftIcon={<ArrowLeft size={14} color={theme.colors.dark} strokeWidth={2.6} />}
                      accessibilityLabel="Voltar para o início"
                      onPress={onVoltar}
                    >
                      Voltar
                    </CartoonButton>
                    <Text style={styles.crachaTituloInst}>
                      CREDENCIAL ESTUDANTIL · UNBOOK
                    </Text>
                  </View>

                  <View style={[styles.crachaKpisInline, isMobile && styles.crachaKpisInlineMobile]}>
                    <View
                      style={[
                        styles.crachaKpiPill,
                        isMobile && styles.crachaKpiPillMobile,
                        styles.kpiAmarelo,
                      ]}
                    >
                      <Coins size={isMobile ? 13 : 15} color={theme.colors.dark} strokeWidth={2.6} />
                      <Text
                        style={[
                          styles.crachaKpiPillTxt,
                          isMobile && styles.crachaKpiPillTxtMobile,
                        ]}
                      >
                        U$ {saldoExibido}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.crachaKpiPill,
                        isMobile && styles.crachaKpiPillMobile,
                        styles.kpiAzul,
                      ]}
                    >
                      <Text
                        style={[
                          styles.crachaKpiPillTxt,
                          isMobile && styles.crachaKpiPillTxtMobile,
                        ]}
                      >
                        {usuario.avaliacoes_count}{' '}
                        {usuario.avaliacoes_count === 1 ? 'AVALIAÇÃO' : 'AVALIAÇÕES'}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.crachaKpiPill,
                        isMobile && styles.crachaKpiPillMobile,
                        styles.kpiClaro,
                      ]}
                    >
                      <Text
                        style={[
                          styles.crachaKpiPillTxt,
                          isMobile && styles.crachaKpiPillTxtMobile,
                        ]}
                      >
                        INGRESSO {semestreIngresso || usuario.semestre_ingresso || 'UnB'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Corpo 2 colunas full-bleed */}
              <View style={[styles.crachaCorpo, !isDesktop && styles.crachaCorpoStack]}>
                {/* Coluna Esquerda: Identidade visual + lápis flutuante + matrícula */}
                <View
                  style={[
                    styles.crachaIdentidadeCol,
                    isDesktop
                      ? styles.crachaIdentidadeDesktop
                      : [
                          styles.colFullWidth,
                          styles.crachaIdentidadeMobile,
                          !isMobile && styles.crachaIdentidadeTablet,
                        ],
                  ]}
                >
                      <View style={styles.avatarSquareWrap}>
                        <View
                          style={[
                            styles.avatarSquare,
                            isMobile && styles.avatarSquareMobile,
                            { backgroundColor: obterCorAvatar(avatar) },
                          ]}
                        >
                          <View style={styles.avatarStickerTag}>
                            <Text style={styles.avatarStickerTagTxt}>
                              {STICKERS_AVATAR.find((s) => s.id === avatar)?.rotulo ?? 'UnB'}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.avatarEmojiSquare,
                              isMobile && styles.avatarEmojiSquareMobile,
                            ]}
                          >
                            {obterEmojiAvatar(avatar)}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => setPickerAvatarAberto((prev) => !prev)}
                          accessibilityRole="button"
                          accessibilityLabel={
                            pickerAvatarAberto
                              ? 'Fechar seletor de avatar'
                              : 'Alterar sticker do avatar'
                          }
                          accessibilityState={{ expanded: pickerAvatarAberto }}
                          style={({ pressed }) => [
                            styles.avatarEditFab,
                            pickerAvatarAberto && styles.avatarEditFabAtivo,
                            pressed && styles.pressScale,
                          ]}
                        >
                          {pickerAvatarAberto ? (
                            <Check size={18} color={theme.colors.white} strokeWidth={2.8} />
                          ) : (
                            <Pencil size={17} color={theme.colors.dark} strokeWidth={2.4} />
                          )}
                        </Pressable>
                      </View>

                      {pickerAvatarAberto ? (
                        <Animated.View
                          style={[
                            styles.stickerPickerPanel,
                            {
                              opacity: pickerAnim,
                              transform: [
                                {
                                  translateY: pickerAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [reducedMotion ? 0 : -6, 0],
                                  }),
                                },
                              ],
                            },
                          ]}
                        >
                          <Text style={styles.stickerPickerTitle}>ESCOLHA SEU STICKER</Text>
                          <View style={styles.stickersGridCracha}>
                            {STICKERS_AVATAR.map((item) => {
                              const selecionado = avatar === item.id;
                              return (
                                <Pressable
                                  key={item.id}
                                  onPress={() => {
                                    setAvatar(item.id);
                                    setSucessoSalvar(false);
                                  }}
                                  accessibilityRole="button"
                                  accessibilityLabel={`Selecionar avatar ${item.rotulo}`}
                                  style={({ pressed }) => [
                                    styles.stickerOption,
                                    { backgroundColor: selecionado ? item.bg : theme.colors.white },
                                    selecionado && styles.stickerOptionAtivo,
                                    pressed && styles.pressScale,
                                  ]}
                                >
                                  <Text style={styles.stickerEmoji}>{item.emoji}</Text>
                                  <Text style={styles.stickerRotulo}>{item.rotulo}</Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </Animated.View>
                      ) : null}

                      <View style={styles.crachaNomeWrap}>
                        <Text style={styles.crachaNomePreview} numberOfLines={2}>
                          {apelido.trim() || usuario.apelido_anonimo}
                        </Text>
                        <Text style={styles.crachaCursoPreview} numberOfLines={1}>
                          {curso.trim() || 'Estudante UnB'}
                        </Text>
                      </View>

                      {/* Matrícula + Código de barras (inspirado no SIAPE docente) */}
                      <View style={styles.matriculaBarcodeBox}>
                        <View style={styles.matriculaInfo}>
                          <Text style={styles.matriculaLabel}>MATRÍCULA</Text>
                          <Text style={styles.matriculaValor} numberOfLines={1}>
                            {extrairMatricula(usuario.email)}
                          </Text>
                          <View style={styles.verificadoMiniPill}>
                            <ShieldCheck size={11} color="#065F46" strokeWidth={2.6} />
                            <Text style={styles.verificadoMiniTxt}>VERIFICADO UNB</Text>
                          </View>
                        </View>
                        <View style={styles.barcodeRow} accessible={false}>
                          {gerarBarrasCodigo(usuario.email).map((largura, idx) => (
                            <View
                              key={`bar-${idx}`}
                              style={[
                                styles.barcodeBar,
                                {
                                  width: largura === 3 ? 3 : largura === 2 ? 2 : 1,
                                  height: idx % 5 === 0 ? 40 : 34,
                                },
                              ]}
                            />
                          ))}
                        </View>
                      </View>
                    </View>

                {/* Coluna Direita: Edição de dados e privacidade */}
                <View
                  style={[
                    styles.crachaFormCol,
                    isDesktop
                      ? styles.crachaFormDesktop
                      : [styles.colFormStack, isMobile && styles.colFormStackMobile],
                  ]}
                >
                      <View style={styles.crachaFormHeader}>
                        <View style={styles.crachaFormHeaderText}>
                          <Text style={styles.crachaFormTitle}>Informações do Estudante</Text>
                          <Text style={styles.crachaFormSub}>
                            Personalize como você aparece na comunidade e controle sua privacidade.
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusSyncPill,
                            temAlteracoes ? styles.statusSyncPendente : styles.statusSyncOk,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusSyncTxt,
                              temAlteracoes ? styles.statusSyncTxtPendente : styles.statusSyncTxtOk,
                            ]}
                          >
                            {temAlteracoes ? 'ALTERAÇÕES PENDENTES' : 'PERFIL SINCRONIZADO'}
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.twoFieldsRow, isMobile && styles.twoFieldsStack]}>
                        <View style={[styles.fieldGroup, isMobile ? styles.colFullWidth : styles.flexGrow]}>
                          <Text style={styles.fieldLabel}>Nome / Apelido</Text>
                          <TextInput
                            value={apelido}
                            onChangeText={(txt) => {
                              setApelido(txt);
                              setSucessoSalvar(false);
                            }}
                            placeholder="Seu apelido acadêmico"
                            placeholderTextColor="#9CA3AF"
                            style={styles.input}
                          />
                        </View>

                        <View style={[styles.fieldGroup, isMobile ? styles.colFullWidth : styles.flexGrow]}>
                          <View style={styles.labelRow}>
                            <Text style={styles.fieldLabel}>E-mail institucional</Text>
                            <View style={styles.unbVerifiedPill}>
                              <Text style={styles.unbVerifiedTxt}>VERIFICADO</Text>
                            </View>
                          </View>
                          <View style={styles.inputReadOnly}>
                            <Text style={styles.inputReadOnlyTxt} numberOfLines={1}>
                              {usuario.email}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={[styles.twoFieldsRow, isMobile && styles.twoFieldsStack]}>
                        <View style={[styles.fieldGroup, isMobile ? styles.colFullWidth : styles.flexGrow]}>
                          <Text style={styles.fieldLabel}>Curso oficial da UnB</Text>
                          <Pressable
                            onPress={() => setPickerCursoAberto((prev) => !prev)}
                            accessibilityRole="button"
                            style={[styles.input, styles.cursoSelectorTrigger]}
                          >
                            <Text
                              style={
                                curso.trim()
                                  ? styles.cursoSelectorTxt
                                  : styles.cursoSelectorPlaceholder
                              }
                              numberOfLines={1}
                            >
                              {curso.trim() || 'Selecione seu curso da UnB'}
                            </Text>
                            <ChevronDown size={16} color={theme.colors.dark} strokeWidth={2.4} />
                          </Pressable>

                          {pickerCursoAberto ? (
                            <View style={styles.cursoDropdownPerfil}>
                              <View style={styles.cursoSearchRowPerfil}>
                                <Search size={14} color={theme.colors.dark} strokeWidth={2.3} />
                                <TextInput
                                  value={buscaCursoPerfil}
                                  onChangeText={setBuscaCursoPerfil}
                                  placeholder="Buscar curso ou código..."
                                  placeholderTextColor="#9CA3AF"
                                  style={styles.cursoSearchInputPerfil}
                                  autoCorrect={false}
                                />
                                {buscaCursoPerfil ? (
                                  <Pressable onPress={() => setBuscaCursoPerfil('')}>
                                    <X size={14} color="#6B7280" />
                                  </Pressable>
                                ) : null}
                              </View>
                              <ScrollView
                                style={styles.cursoDropdownScroll}
                                nestedScrollEnabled
                                showsVerticalScrollIndicator
                              >
                                {cursosOficiais
                                  .filter((item) => {
                                    const t = buscaCursoPerfil
                                      .normalize('NFD')
                                      .replace(/[\u0300-\u036f]/g, '')
                                      .toLowerCase()
                                      .trim();
                                    if (!t) return true;
                                    const alvo = `${item.codigo} ${item.nome} ${item.departamento?.codigo || ''}`
                                      .normalize('NFD')
                                      .replace(/[\u0300-\u036f]/g, '')
                                      .toLowerCase();
                                    return alvo.includes(t);
                                  })
                                  .slice(0, 40)
                                  .map((item) => {
                                    const ativo = cursoCodigo === item.codigo;
                                    return (
                                      <Pressable
                                        key={item.id}
                                        onPress={() => {
                                          setCurso(item.nome);
                                          setCursoCodigo(item.codigo);
                                          setPickerCursoAberto(false);
                                          setBuscaCursoPerfil('');
                                          setSucessoSalvar(false);
                                        }}
                                        style={[
                                          styles.cursoDropdownItem,
                                          ativo && styles.cursoDropdownItemAtivo,
                                        ]}
                                      >
                                        <Text
                                          style={[
                                            styles.cursoDropdownItemTxt,
                                            ativo && styles.cursoDropdownItemTxtAtivo,
                                          ]}
                                          numberOfLines={1}
                                        >
                                          {item.nome}
                                        </Text>
                                        <Text style={styles.cursoDropdownItemMeta}>
                                          {item.codigo} · {item.departamento?.codigo || 'UnB'}
                                        </Text>
                                      </Pressable>
                                    );
                                  })}
                              </ScrollView>
                            </View>
                          ) : null}
                        </View>

                        <View style={[styles.fieldGroup, !isMobile && styles.semestreCol]}>
                          <Text style={styles.fieldLabel}>Semestre de ingresso</Text>
                          <TextInput
                            value={semestreIngresso}
                            onChangeText={(txt) => {
                              setSemestreIngresso(formatarEntradaSemestre(txt));
                              setSucessoSalvar(false);
                            }}
                            placeholder="2024.1"
                            placeholderTextColor="#9CA3AF"
                            keyboardType="number-pad"
                            maxLength={6}
                            style={styles.input}
                          />
                        </View>
                      </View>

                      <View style={styles.innerDivider} />

                      <View style={styles.togglesList}>
                        <View style={styles.toggleCard}>
                          <View style={styles.toggleInfo}>
                            <Text style={styles.toggleTitle}>Exibir meu curso nas avaliações</Text>
                            <Text style={styles.toggleDesc}>
                              Mostra seu curso nos comentários públicos para dar contexto a outros estudantes.
                            </Text>
                          </View>
                          <ToggleSwitch
                            value={exibirCurso}
                            onToggle={() => {
                              setExibirCurso((prev) => !prev);
                              setSucessoSalvar(false);
                            }}
                            label="Exibir meu curso nas avaliações"
                          />
                        </View>

                        <View style={styles.toggleCard}>
                          <View style={styles.toggleInfo}>
                            <Text style={styles.toggleTitle}>Modo privacidade</Text>
                            <Text style={styles.toggleDesc}>
                              Quando ativado, novas avaliações aparecem como “Anônimo” em vez do seu apelido.
                            </Text>
                          </View>
                          <ToggleSwitch
                            value={perfilPrivado}
                            onToggle={() => {
                              setPerfilPrivado((prev) => !prev);
                              setSucessoSalvar(false);
                            }}
                            label="Modo privacidade"
                          />
                        </View>
                      </View>
                    </View>
                  </View>
            </View>

            <CubeTransition
              color={theme.colors.white}
              targetBgColor="#FAF9F5"
              direction="down"
              flipX={false}
            />

            {/* BANDA 2: Meu Fluxograma (somente o curso selecionado pelo estudante) */}
            <View style={[styles.faixaFluxograma, isMobile && styles.faixaMobile]}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <View style={styles.secaoHeaderQuadrado}>
                  <View style={styles.secaoTagVerde}>
                    <Text style={styles.secaoTagVerdeTxt}>02 / MEU FLUXOGRAMA</Text>
                  </View>
                  <Text
                    style={[styles.secaoTituloEscuro, isMobile && styles.secaoTituloMobile]}
                    accessibilityRole="header"
                  >
                    Fluxograma do meu curso
                  </Text>
                  <Text style={styles.secaoSubEscuro}>
                    Acompanhe obrigatórias, optativas e pré-requisitos do curso salvo no seu perfil.
                  </Text>
                </View>

                <FluxogramaView
                  modo="perfil"
                  cursoInicialCodigo={usuario.curso_codigo}
                  cursoInicialNome={usuario.curso_nome}
                  onSelectMateria={(codigo, nivel) => onAbrirMateria?.(codigo, nivel)}
                  onNavigateLogin={onIrParaLogin}
                  onExplorarOutrosCursos={onAbrirFluxogramaCatalogo}
                  onIrSelecionarCursoPerfil={() => setPickerCursoAberto(true)}
                />
              </View>
            </View>

            <CubeTransition
              color="#FAF9F5"
              targetBgColor={theme.colors.primary}
              direction="down"
              flipX={true}
            />

            {/* BANDA 3: Minhas Avaliações (fundo azul UnBook) */}
            <View style={[styles.faixaAvaliacoes, isMobile && styles.faixaMobile]}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <View style={styles.secaoHeaderQuadrado}>
                  <View style={styles.secaoTagAmarela}>
                    <Text style={styles.secaoTagAmarelaTxt}>03 / MINHAS AVALIAÇÕES</Text>
                  </View>
                  <Text
                    style={[styles.secaoTituloBranco, isMobile && styles.secaoTituloMobile]}
                    accessibilityRole="header"
                  >
                    Minhas Avaliações
                  </Text>
                  <Text style={styles.secaoSubBranco}>
                    Todas as disciplinas e turmas que você já avaliou na UnB.
                  </Text>
                </View>

                <View style={styles.caixaCartoon}>
                  <View
                    style={[
                      styles.caixaHeaderBar,
                      styles.headerAzul,
                      isMobile && styles.caixaHeaderBarMobile,
                    ]}
                  >
                    <View style={styles.sectionTitleGroup}>
                      <MessageSquareText size={18} color={theme.colors.dark} strokeWidth={2.5} />
                      <Text style={styles.caixaHeaderTitle}>HISTÓRICO DE AVALIAÇÕES</Text>
                    </View>
                    <View style={styles.badgePreto}>
                      <Text style={styles.badgePretoTxt}>{avaliacoes.length}</Text>
                    </View>
                  </View>

                  <View style={[styles.caixaBody, isMobile && styles.caixaBodyMobile]}>
                    {carregandoAtividade && !atividade ? (
                      <View style={styles.skeletonList}>
                        <SkeletonBlock height={94} borderRadius={0} />
                        <SkeletonBlock height={94} borderRadius={0} />
                      </View>
                    ) : avaliacoes.length === 0 ? (
                      <View style={styles.emptyBox}>
                        <Star size={28} color={theme.colors.dark} />
                        <Text style={styles.emptyTitle}>Você ainda não avaliou nenhuma matéria</Text>
                        <Text style={styles.emptyDesc}>
                          Compartilhe sua experiência nas turmas que já cursou e ganhe até +15 U$ por avaliação.
                        </Text>
                        <CartoonButton variant="primary" size="sm" onPress={onVoltar}>
                          Explorar matérias (+10 U$)
                        </CartoonButton>
                      </View>
                    ) : (
                      <View style={[styles.listStack, isDesktop && styles.avGridDesktop]}>
                        {avaliacoes.map((av) => {
                          const nivelStyle = estiloNivelEnsino(av.nivel_de_ensino, av.materia_nome);
                          const status =
                            STATUS_BADGE[av.status_aprovacao] ?? STATUS_BADGE.passei;
                          return (
                            <View
                              key={av.id}
                              style={[styles.avCard, isDesktop && styles.avCardDesktop]}
                            >
                              <View style={styles.avTopRow}>
                                <View style={styles.avBadgesRow}>
                                  <View style={styles.avCodigoPill}>
                                    <Text style={styles.avCodigoTxt}>{av.codigo_materia}</Text>
                                  </View>
                                  <View
                                    style={[
                                      styles.avNivelPill,
                                      {
                                        backgroundColor: nivelStyle.bg,
                                        borderColor: nivelStyle.borda,
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.avNivelTxt,
                                        { color: nivelStyle.corTexto },
                                      ]}
                                    >
                                      {nivelStyle.rotulo}
                                    </Text>
                                  </View>
                                  <View
                                    style={[
                                      styles.avStatusPill,
                                      {
                                        backgroundColor: status.bg,
                                        borderColor: status.borda,
                                      },
                                    ]}
                                  >
                                    <Text style={[styles.avStatusTxt, { color: status.cor }]}>
                                      {status.label}
                                    </Text>
                                  </View>
                                </View>

                                <View style={styles.avNotaBox}>
                                  <Text style={styles.avEmoji}>{av.emoji_vibe}</Text>
                                  <Star size={13} color="#B45309" fill="#F59E0B" />
                                  <Text style={styles.avNotaTxt}>{av.nota_didatica}/5</Text>
                                </View>
                              </View>

                              <Text style={styles.avNomeMateria}>
                                {formatarNomeProfessor(av.materia_nome)}
                              </Text>
                              <Text style={styles.avMeta}>
                                {av.professor_nome
                                  ? formatarNomeProfessor(av.professor_nome)
                                  : 'Docente a definir'}
                                {av.semestre_cursado ? ` · ${av.semestre_cursado}` : ''}
                                {av.palavra_percepcao ? ` · #${av.palavra_percepcao}` : ''}
                              </Text>

                              {av.comentario ? (
                                <Text style={styles.avComentario} numberOfLines={3}>
                                  “{av.comentario}”
                                </Text>
                              ) : null}

                              <View style={styles.avFooterRow}>
                                <Text style={styles.txDate}>
                                  {formatarDataPtBr(av.criado_em)}
                                </Text>
                                {onAbrirTurmaAvaliada ? (
                                  <Pressable
                                    onPress={() => onAbrirTurmaAvaliada(av)}
                                    style={({ pressed }) => [
                                      styles.verMateriaBtn,
                                      pressed && styles.pressScale,
                                    ]}
                                  >
                                    <Text style={styles.verMateriaTxt}>Ver turma avaliada</Text>
                                    <ArrowRight size={14} color={theme.colors.primary} strokeWidth={2.5} />
                                  </Pressable>
                                ) : onAbrirMateria ? (
                                  <Pressable
                                    onPress={() =>
                                      onAbrirMateria(av.codigo_materia, av.nivel_de_ensino)
                                    }
                                    style={({ pressed }) => [
                                      styles.verMateriaBtn,
                                      pressed && styles.pressScale,
                                    ]}
                                  >
                                    <Text style={styles.verMateriaTxt}>Ver matéria</Text>
                                    <ArrowRight size={14} color={theme.colors.primary} strokeWidth={2.5} />
                                  </Pressable>
                                ) : null}
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>

            <CubeTransition
              color={theme.colors.primary}
              targetBgColor={theme.colors.warning}
              direction="down"
              flipX={true}
            />

            {/* BANDA 4: Extrato de UnBookins (fundo amarelo UnBook) */}
            <View style={[styles.faixaUnbookins, isMobile && styles.faixaMobile]}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <View style={styles.secaoHeaderQuadrado}>
                  <View style={styles.secaoTagPreta}>
                    <Text style={styles.secaoTagPretaTxt}>04 / UNBOOKINS</Text>
                  </View>
                  <Text
                    style={[styles.secaoTituloEscuro, isMobile && styles.secaoTituloMobile]}
                    accessibilityRole="header"
                  >
                    Extrato de UnBookins
                  </Text>
                  <Text style={styles.secaoSubEscuro}>
                    Acompanhe seus bônus e recompensas acumuladas avaliando turmas.
                  </Text>
                </View>

                <View style={styles.caixaCartoon}>
                  <View
                    style={[
                      styles.caixaHeaderBar,
                      styles.headerAmarelo,
                      isMobile && styles.caixaHeaderBarMobile,
                    ]}
                  >
                    <View style={styles.sectionTitleGroup}>
                      <Coins size={18} color={theme.colors.dark} strokeWidth={2.5} />
                      <Text style={styles.caixaHeaderTitle}>MOVIMENTAÇÕES</Text>
                    </View>
                    <View style={styles.badgePreto}>
                      <Text style={styles.badgePretoTxt}>U$ {saldoExibido}</Text>
                    </View>
                  </View>

                  <View style={[styles.regrasStrip, isMobile && styles.regrasStripMobile]}>
                    <Text style={styles.regrasStripTxt}>
                      +10 U$ por avaliação · +15 U$ com comentário · +5 U$ ao comentar depois
                    </Text>
                  </View>

                  <View style={[styles.caixaBody, isMobile && styles.caixaBodyMobile]}>
                    {carregandoAtividade && !atividade ? (
                      <View style={styles.skeletonList}>
                        <SkeletonBlock height={54} borderRadius={0} />
                        <SkeletonBlock height={54} borderRadius={0} />
                        <SkeletonBlock height={54} borderRadius={0} />
                      </View>
                    ) : erroAtividade ? (
                      <View style={styles.emptyBox}>
                        <AlertCircle size={26} color="#DC2626" />
                        <Text style={styles.emptyDesc}>{erroAtividade}</Text>
                        <CartoonButton
                          variant="white"
                          size="sm"
                          onPress={() => setTentativaAtividade((t) => t + 1)}
                        >
                          <RefreshCw size={14} color={theme.colors.dark} />
                          {' Tentar novamente'}
                        </CartoonButton>
                      </View>
                    ) : transacoes.length === 0 ? (
                      <View style={styles.emptyBox}>
                        <Gift size={28} color={theme.colors.dark} />
                        <Text style={styles.emptyTitle}>Nenhuma movimentação ainda</Text>
                        <Text style={styles.emptyDesc}>
                          Avalie uma turma cursada para começar a acumular UnBookins.
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.listStack}>
                        {transacoes.map((tx) => {
                          const positivo = tx.quantidade >= 0;
                          const ehBonus = tx.operacao === 'bonus_calouro';
                          return (
                            <View key={tx.id} style={styles.txRow}>
                              <View
                                style={[
                                  styles.txIconWrap,
                                  {
                                    backgroundColor: ehBonus
                                      ? '#EDE9FE'
                                      : positivo
                                        ? '#D1FAE5'
                                        : '#FEE2E2',
                                  },
                                ]}
                              >
                                {ehBonus ? (
                                  <Gift size={16} color={theme.colors.dark} strokeWidth={2.3} />
                                ) : (
                                  <Sparkles size={16} color={theme.colors.dark} strokeWidth={2.3} />
                                )}
                              </View>
                              <View style={styles.txInfo}>
                                <Text style={styles.txDesc}>{tx.descricao}</Text>
                                <Text style={styles.txDate}>
                                  {formatarDataHoraPtBr(tx.criada_em)}
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.txAmountBadge,
                                  positivo ? styles.txBadgePos : styles.txBadgeNeg,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.txAmountTxt,
                                    positivo ? styles.txTxtPos : styles.txTxtNeg,
                                  ]}
                                >
                                  {positivo ? `+${tx.quantidade}` : tx.quantidade} U$
                                </Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>

            <CubeTransition
              color={theme.colors.warning}
              targetBgColor="#FAF9F5"
              direction="down"
              flipX={false}
            />
          </View>
        )}

        <Footer />
      </ScrollView>

      {!carregandoSessao && autenticado && usuario ? (
        <View
          style={[
            styles.fixedFooterBar,
            temAlteracoes && styles.fixedFooterBarPendente,
          ]}
        >
          <View
            style={[
              styles.fixedFooterInner,
              isMobile && styles.fixedFooterInnerMobile,
            ]}
          >
            <View style={[styles.footerLeft, isMobile && styles.colFullWidth]}>
              {erroSalvar ? (
                <View style={styles.feedbackRow}>
                  <AlertCircle size={15} color="#DC2626" strokeWidth={2.5} />
                  <Text style={styles.feedbackErroTxt}>{erroSalvar}</Text>
                </View>
              ) : sucessoSalvar ? (
                <View style={styles.feedbackRow}>
                  <CheckCircle2 size={15} color={theme.colors.secondary} strokeWidth={2.5} />
                  <Text style={styles.feedbackOkTxt}>Alterações salvas com sucesso!</Text>
                </View>
              ) : temAlteracoes ? (
                <View style={styles.feedbackRow}>
                  <AlertCircle size={15} color="#92400E" strokeWidth={2.5} />
                  <Text style={styles.feedbackPendingTxt}>
                    Você tem alterações não salvas
                  </Text>
                </View>
              ) : (
                <Text style={styles.lastUpdatedTxt}>
                  Última atualização: {formatarDataPtBr(usuario.atualizado_em)}
                </Text>
              )}
            </View>

            <View style={[styles.footerActions, isMobile && styles.footerActionsMobile]}>
              <CartoonButton
                variant="danger"
                appearance="ghost"
                size="sm"
                uppercase={false}
                leftIcon={<LogOut size={14} color="#DC2626" strokeWidth={2.4} />}
                onPress={handleSair}
              >
                Sair
              </CartoonButton>

              <CartoonButton
                variant="white"
                appearance="outline"
                size="sm"
                uppercase={false}
                disabled={!temAlteracoes || salvando}
                onPress={handleCancelar}
              >
                Cancelar
              </CartoonButton>

              <CartoonButton
                variant="secondary"
                size="sm"
                loading={salvando}
                onPress={handleSalvar}
              >
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </CartoonButton>
            </View>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  scroll: {
    flexGrow: 1,
  },
  scrollPadFooter: {
    paddingBottom: 78,
  },
  scrollPadFooterMobile: {
    paddingBottom: 144,
  },
  conteudo: {
    flex: 1,
    width: '100%',
  },
  faixaHeader: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingBottom: 0,
  },
  faixaBranca: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingVertical: 44,
  },
  faixaCreme: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    paddingVertical: 48,
  },
  faixaAvaliacoes: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    paddingVertical: 52,
  },
  faixaUnbookins: {
    width: '100%',
    backgroundColor: theme.colors.warning,
    paddingVertical: 52,
  },
  faixaMobile: {
    paddingVertical: 34,
  },
  container: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    paddingHorizontal: 24,
    gap: 18,
  },
  containerMobile: {
    paddingHorizontal: 16,
  },
  voltarWrap: {
    alignSelf: 'flex-start',
  },
  crachaFaixaTopo: {
    width: '100%',
    backgroundColor: '#009A5E',
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
  },
  crachaFaixaInner: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  crachaFaixaInnerMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  crachaFaixaEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  headerVoltarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 6,
    ...sombra(2),
    ...transitionWeb('transform, background-color'),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  headerVoltarTxt: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  crachaTituloInst: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.9,
  },
  crachaKpisInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  crachaKpisInlineMobile: {
    width: '100%',
    gap: 8,
  },
  crachaKpiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...sombra(3),
  },
  crachaKpiPillMobile: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  crachaKpiPillTxt: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  crachaKpiPillTxtMobile: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
  kpiAmarelo: {
    backgroundColor: '#FEF08A',
  },
  kpiAzul: {
    backgroundColor: '#DBEAFE',
  },
  kpiClaro: {
    backgroundColor: '#FAF9F5',
  },
  crachaCorpo: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 24,
  },
  crachaCorpoStack: {
    flexDirection: 'column',
    paddingHorizontal: 0,
  },
  crachaIdentidadeCol: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    backgroundColor: '#FCFBF8',
  },
  crachaIdentidadeDesktop: {
    width: 400,
    paddingLeft: 24,
    paddingRight: 40,
    paddingTop: 44,
    paddingBottom: 40,
    borderRightWidth: 2.5,
    borderRightColor: theme.colors.dark,
  },
  crachaIdentidadeMobile: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
  },
  crachaIdentidadeTablet: {
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  avatarSquareWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSquare: {
    width: 196,
    height: 196,
    borderRadius: 0,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...sombra(4),
  },
  avatarSquareMobile: {
    width: 152,
    height: 152,
  },
  avatarStickerTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  avatarStickerTagTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  avatarEmojiSquare: {
    fontSize: 82,
  },
  avatarEmojiSquareMobile: {
    fontSize: 64,
  },
  avatarEditFab: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    width: 42,
    height: 42,
    borderRadius: 0,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(3),
    ...transitionWeb('transform, background-color', 150),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  avatarEditFabAtivo: {
    backgroundColor: '#009A5E',
  },
  stickerPickerPanel: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    padding: 12,
    gap: 8,
    ...sombra(3),
  },
  stickerPickerTitle: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
    textAlign: 'center',
  },
  stickersGridCracha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  stickerOption: {
    width: '30%',
    minWidth: 74,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    alignItems: 'center',
    gap: 2,
    ...transitionWeb('transform, background-color', 140),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  stickerOptionAtivo: {
    transform: [{ translateY: -2 }],
    ...sombra(2),
  },
  stickerEmoji: {
    fontSize: 21,
  },
  stickerRotulo: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  crachaNomeWrap: {
    width: '100%',
    alignItems: 'center',
    gap: 3,
  },
  crachaNomePreview: {
    fontSize: 21,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  crachaCursoPreview: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
    textAlign: 'center',
  },
  matriculaBarcodeBox: {
    width: '100%',
    maxWidth: 340,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...sombra(2),
  },
  matriculaInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  matriculaLabel: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.9,
  },
  matriculaValor: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  verificadoMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  verificadoMiniTxt: {
    fontSize: 9,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.4,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    paddingLeft: 8,
    borderLeftWidth: 1.5,
    borderLeftColor: '#E5E7EB',
  },
  barcodeBar: {
    backgroundColor: theme.colors.dark,
    borderRadius: 0,
  },
  crachaFormCol: {
    gap: 18,
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
  },
  crachaFormDesktop: {
    flex: 1,
    paddingLeft: 40,
    paddingRight: 0,
    paddingTop: 44,
    paddingBottom: 40,
  },
  crachaFormHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  crachaFormHeaderText: {
    flex: 1,
    minWidth: 220,
    gap: 3,
  },
  crachaFormTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.3,
  },
  crachaFormSub: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 19,
  },
  statusSyncPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  statusSyncPendente: {
    backgroundColor: '#FEF08A',
  },
  statusSyncOk: {
    backgroundColor: '#D1FAE5',
  },
  statusSyncTxt: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  statusSyncTxtPendente: {
    color: theme.colors.dark,
  },
  statusSyncTxtOk: {
    color: '#065F46',
  },
  togglesList: {
    gap: 10,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  secaoHeaderQuadrado: {
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 4,
  },
  secaoTagAmarela: {
    backgroundColor: '#FEF08A',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 5,
    ...sombra(2),
  },
  secaoTagAmarelaTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 1,
  },
  secaoTituloBranco: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: -0.5,
    lineHeight: 36,
  },
  secaoSubBranco: {
    fontSize: 14.5,
    lineHeight: 21,
    color: 'rgba(255, 255, 255, 0.92)',
    maxWidth: 640,
  },
  secaoTagPreta: {
    backgroundColor: theme.colors.dark,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 5,
    ...sombra(2),
  },
  secaoTagPretaTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 1,
  },
  secaoTituloEscuro: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.5,
    lineHeight: 36,
  },
  secaoTituloMobile: {
    fontSize: 24,
    lineHeight: 30,
  },
  secaoSubEscuro: {
    fontSize: 14.5,
    lineHeight: 21,
    color: '#272725',
    maxWidth: 640,
  },
  colFullWidth: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
  },
  colFormStack: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  colFormStackMobile: {
    paddingHorizontal: 16,
    paddingVertical: 22,
  },
  caixaCentro: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    padding: 44,
    alignItems: 'center',
    gap: 14,
    ...sombra(5),
  },
  caixaCentroMobile: {
    padding: 24,
  },
  cardTituloGrande: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  estadoTexto: {
    fontSize: 14.5,
    lineHeight: 21,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    maxWidth: 460,
  },
  botoesAuthRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  caixaCartoon: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    ...sombra(5),
  },
  caixaHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 14,
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  caixaHeaderBarMobile: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerAmarelo: {
    backgroundColor: '#FEF9C3',
  },
  headerAzul: {
    backgroundColor: '#DBEAFE',
  },
  caixaHeaderTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  badgePreto: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgePretoTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  unbVerifiedPill: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: '#009A5E',
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  unbVerifiedTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.dark,
    ...transitionWeb('border-color, box-shadow'),
  },
  inputReadOnly: {
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#9CA3AF',
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  inputReadOnlyTxt: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  twoFieldsRow: {
    flexDirection: 'row',
    gap: 14,
  },
  twoFieldsStack: {
    flexDirection: 'column',
  },
  flexGrow: {
    flex: 1,
  },
  semestreCol: {
    width: 190,
  },
  innerDivider: {
    height: 2,
    backgroundColor: '#E5E7EB',
    marginVertical: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  toggleInfo: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  toggleDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: theme.colors.text.secondary,
  },
  switchTrack: {
    width: 44,
    height: 26,
    backgroundColor: '#E5E7EB',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    justifyContent: 'center',
    ...transitionWeb('background-color'),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  switchTrackOn: {
    backgroundColor: theme.colors.secondary,
  },
  switchPressed: {
    opacity: 0.85,
  },
  switchKnob: {
    width: 18,
    height: 18,
    backgroundColor: theme.colors.white,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
  },
  fixedFooterBar: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderTopWidth: 2.5,
    borderTopColor: theme.colors.dark,
    borderRadius: 0,
    zIndex: 900,
    ...(Platform.OS === 'web'
      ? ({
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          boxShadow: '0px -4px 0px rgba(31, 31, 31, 0.08)',
        } as object)
      : {}),
  },
  fixedFooterBarPendente: {
    backgroundColor: '#FFFDF0',
  },
  fixedFooterInner: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  fixedFooterInnerMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  footerLeft: {
    flex: 1,
  },
  lastUpdatedTxt: {
    fontSize: 12.5,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackOkTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.secondary,
  },
  feedbackPendingTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  feedbackErroTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    flexWrap: 'wrap',
  },
  footerActionsMobile: {
    width: '100%',
    justifyContent: 'space-between',
  },
  btnOutlineCartoon: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 9,
    ...transitionWeb('transform, background-color'),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  btnOutlineCartoonTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  btnGhostDanger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 9,
    ...transitionWeb('transform, opacity'),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  btnGhostDangerTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: '#DC2626',
  },
  btnDisabled: {
    opacity: 0.45,
  },
  pressScale: {
    transform: [{ scale: 0.97 }],
  },
  avGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  avCardDesktop: {
    width: '48.8%',
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  regrasStrip: {
    backgroundColor: '#FFFDF5',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 22,
    paddingVertical: 9,
  },
  regrasStripMobile: {
    paddingHorizontal: 14,
  },
  regrasStripTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: '#78350F',
  },
  caixaBody: {
    padding: 20,
    flex: 1,
  },
  caixaBodyMobile: {
    padding: 14,
  },
  skeletonList: {
    gap: 10,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    maxWidth: 380,
  },
  listStack: {
    gap: 12,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: '#FAF9F5',
  },
  txIconWrap: {
    width: 36,
    height: 36,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txDesc: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  txDate: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  txAmountBadge: {
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  txBadgePos: {
    backgroundColor: '#D1FAE5',
  },
  txBadgeNeg: {
    backgroundColor: '#FEE2E2',
  },
  txAmountTxt: {
    fontSize: 12.5,
    fontWeight: '900',
  },
  txTxtPos: {
    color: '#065F46',
  },
  txTxtNeg: {
    color: '#991B1B',
  },
  avCard: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 16,
    gap: 8,
    backgroundColor: theme.colors.white,
    ...sombra(3),
  },
  avTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  avBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  avCodigoPill: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  avCodigoTxt: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
  },
  avNivelPill: {
    borderWidth: 1.5,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  avNivelTxt: {
    fontSize: 10,
    fontWeight: '900',
  },
  avStatusPill: {
    borderWidth: 1.5,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  avStatusTxt: {
    fontSize: 10,
    fontWeight: '900',
  },
  avNotaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  avEmoji: {
    fontSize: 14,
  },
  avNotaTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  avNomeMateria: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  avMeta: {
    fontSize: 12.5,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  avComentario: {
    fontSize: 13.5,
    lineHeight: 20,
    color: theme.colors.dark,
    backgroundColor: '#FAF9F5',
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
    padding: 10,
  },
  avFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  verMateriaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
    ...transitionWeb('transform, opacity'),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  verMateriaTxt: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  faixaFluxograma: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    paddingVertical: 56,
  },
  secaoTagVerde: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  secaoTagVerdeTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.8,
  },
  cursoSelectorTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cursoSelectorTxt: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  cursoSelectorPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: '#9CA3AF',
  },
  cursoDropdownPerfil: {
    marginTop: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    backgroundColor: theme.colors.white,
    overflow: 'hidden',
    ...sombra(3),
  },
  cursoSearchRowPerfil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
    backgroundColor: theme.colors.surface.cardWarm,
  },
  cursoSearchInputPerfil: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.dark,
    paddingVertical: 2,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  cursoDropdownScroll: {
    maxHeight: 220,
  },
  cursoDropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(31,31,31,0.08)',
  },
  cursoDropdownItemAtivo: {
    backgroundColor: '#DBEAFE',
  },
  cursoDropdownItemTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  cursoDropdownItemTxtAtivo: {
    color: theme.colors.primary,
  },
  cursoDropdownItemMeta: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#6B7280',
  },
});
