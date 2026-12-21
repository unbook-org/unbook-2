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
  CheckCircle2,
  Coins,
  Gift,
  LogOut,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { CubeTransition } from '../../components/CubeTransition';
import { Footer } from '../../components/Footer';
import { Navbar } from '../../components/Navbar';
import { SkeletonBlock } from '../../components/SkeletonLoader';
import { curva, curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ApiError } from '../../services/api';
import {
  buscarAtividadePerfilApi,
  type AtividadePerfil,
  type MinhaAvaliacao,
  type TransacaoUnbookins,
} from '../../services/auth';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { estiloNivelEnsino } from '../../utils/nivelEnsino';
import { sombra } from '../materia/estilos';
import { TituloSecao } from '../materia/sections/TituloSecao';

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

function obterCorAvatar(id?: string | null): string {
  return STICKERS_AVATAR.find((item) => item.id === id)?.bg ?? '#DBEAFE';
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
}

export function PerfilScreen({
  onVoltar,
  onIrParaLogin,
  onIrParaCadastro,
  onNavigateGrade,
  onAbrirMateria,
}: PerfilScreenProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 1040;
  const { usuario, token, autenticado, carregandoSessao, atualizarPerfil, sair } = useAuth();

  const [ultimoId, setUltimoId] = useState<string | null>(null);
  const [apelido, setApelido] = useState('');
  const [curso, setCurso] = useState('');
  const [semestreIngresso, setSemestreIngresso] = useState('');
  const [avatar, setAvatar] = useState('capivara_alfa');
  const [exibirCurso, setExibirCurso] = useState(true);
  const [perfilPrivado, setPerfilPrivado] = useState(false);

  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);
  const [sucessoSalvar, setSucessoSalvar] = useState(false);

  const [atividade, setAtividade] = useState<AtividadePerfil | null>(null);
  const [carregandoAtividade, setCarregandoAtividade] = useState(false);
  const [erroAtividade, setErroAtividade] = useState<string | null>(null);
  const [tentativaAtividade, setTentativaAtividade] = useState(0);

  if (usuario && usuario.id !== ultimoId) {
    setUltimoId(usuario.id);
    setApelido(usuario.apelido_anonimo);
    setCurso(usuario.curso_nome);
    setSemestreIngresso(usuario.semestre_ingresso);
    setAvatar(usuario.sticker_avatar || 'capivara_alfa');
    setExibirCurso(usuario.exibir_curso_avaliacoes ?? true);
    setPerfilPrivado(usuario.perfil_privado ?? false);
  }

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
        semestreIngresso !== usuario.semestre_ingresso ||
        avatar !== (usuario.sticker_avatar || 'capivara_alfa') ||
        exibirCurso !== (usuario.exibir_curso_avaliacoes ?? true) ||
        perfilPrivado !== (usuario.perfil_privado ?? false)),
  );

  const handleCancelar = useCallback(() => {
    if (!usuario) return;
    setApelido(usuario.apelido_anonimo);
    setCurso(usuario.curso_nome);
    setSemestreIngresso(usuario.semestre_ingresso);
    setAvatar(usuario.sticker_avatar || 'capivara_alfa');
    setExibirCurso(usuario.exibir_curso_avaliacoes ?? true);
    setPerfilPrivado(usuario.perfil_privado ?? false);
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
        semestre_ingresso: semestreIngresso.trim(),
        sticker_avatar: avatar,
        exibir_curso_avaliacoes: exibirCurso,
        perfil_privado: perfilPrivado,
      });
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
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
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
              <View style={styles.caixaCentro}>
                <ActivityIndicator size="large" color={theme.colors.secondary} />
                <Text style={styles.estadoTexto}>Carregando seu perfil...</Text>
              </View>
            </View>
          </View>
        ) : !autenticado || !usuario ? (
          <View style={styles.faixaCreme}>
            <View style={[styles.container, isMobile && styles.containerMobile]}>
              <Pressable
                onPress={onVoltar}
                accessibilityRole="button"
                style={({ pressed }) => [styles.voltarBtn, pressed && styles.pressScale]}
              >
                <ArrowLeft size={16} color={theme.colors.dark} strokeWidth={2.5} />
                <Text style={styles.voltarTxt}>Voltar ao início</Text>
              </Pressable>

              <View style={styles.caixaCentro}>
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
            {/* BANDA 1: Cabeçalho do Perfil */}
            <View style={styles.faixaHeader}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <Pressable
                  onPress={onVoltar}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.voltarBtn, pressed && styles.pressScale]}
                >
                  <ArrowLeft size={16} color={theme.colors.dark} strokeWidth={2.5} />
                  <Text style={styles.voltarTxt}>Voltar ao início</Text>
                </Pressable>

                <View style={[styles.headerRow, !isDesktop && styles.headerRowStack]}>
                  <View style={[styles.headerTituloCol, !isDesktop && styles.colFullWidth]}>
                    <TituloSecao
                      tag="01 / MEU PERFIL"
                      corTag={theme.colors.primary}
                      corTextoTag={theme.colors.white}
                      titulo={usuario.apelido_anonimo}
                      subtitulo={usuario.email}
                    />
                  </View>

                  <View style={[styles.kpisRow, isMobile && styles.kpisRowMobile]}>
                    <View style={[styles.kpiBox, styles.kpiAmarelo, isMobile && styles.kpiBoxMobile]}>
                      <Text style={[styles.kpiValor, isMobile && styles.kpiValorMobile]}>U$ {saldoExibido}</Text>
                      <Text style={styles.kpiLabel}>UNBOOKINS</Text>
                    </View>
                    <View style={[styles.kpiBox, styles.kpiAzul, isMobile && styles.kpiBoxMobile]}>
                      <Text style={[styles.kpiValor, isMobile && styles.kpiValorMobile]}>{usuario.avaliacoes_count}</Text>
                      <Text style={styles.kpiLabel}>AVALIAÇÕES</Text>
                    </View>
                    <View style={[styles.kpiBox, styles.kpiVerde, isMobile && styles.kpiBoxMobile]}>
                      <Text style={[styles.kpiValor, isMobile && styles.kpiValorMobile]}>{usuario.semestre_ingresso || 'UnB'}</Text>
                      <Text style={styles.kpiLabel}>INGRESSO</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* BANDA 2: Caixa de Edição (Largura cheia, formato de caixas UnBook) */}
            <View style={styles.faixaBranca}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <View style={styles.caixaCartoon}>
                  <View style={styles.caixaHeaderBar}>
                    <Text style={styles.caixaHeaderTitle}>EDITAR SEUS DADOS E PRIVACIDADE</Text>
                    <View style={styles.saldoPillHeader}>
                      <Coins size={14} color={theme.colors.dark} strokeWidth={2.5} />
                      <Text style={styles.saldoPillHeaderTxt}>U$ {saldoExibido}</Text>
                    </View>
                  </View>

                  <View style={[styles.editGrid, !isDesktop && styles.editGridStack]}>
                    {/* Coluna esquerda: Formulário + Toggles */}
                    <View style={[styles.colForm, !isDesktop && styles.colFormStack]}>
                      <View style={styles.fieldGroup}>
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

                      <View style={styles.fieldGroup}>
                        <View style={styles.labelRow}>
                          <Text style={styles.fieldLabel}>E-mail institucional</Text>
                          <View style={styles.unbVerifiedPill}>
                            <Text style={styles.unbVerifiedTxt}>VERIFICADO UNB</Text>
                          </View>
                        </View>
                        <View style={styles.inputReadOnly}>
                          <Text style={styles.inputReadOnlyTxt} numberOfLines={1}>
                            {usuario.email}
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.twoFieldsRow, isMobile && styles.twoFieldsStack]}>
                        <View style={[styles.fieldGroup, isMobile ? styles.colFullWidth : styles.flexGrow]}>
                          <Text style={styles.fieldLabel}>Curso</Text>
                          <TextInput
                            value={curso}
                            onChangeText={(txt) => {
                              setCurso(txt);
                              setSucessoSalvar(false);
                            }}
                            placeholder="Ex.: Engenharia de Software"
                            placeholderTextColor="#9CA3AF"
                            style={styles.input}
                          />
                        </View>

                        <View style={[styles.fieldGroup, !isMobile && styles.semestreCol]}>
                          <Text style={styles.fieldLabel}>Semestre de ingresso</Text>
                          <TextInput
                            value={semestreIngresso}
                            onChangeText={(txt) => {
                              setSemestreIngresso(txt);
                              setSucessoSalvar(false);
                            }}
                            placeholder="2024.1"
                            placeholderTextColor="#9CA3AF"
                            maxLength={10}
                            style={styles.input}
                          />
                        </View>
                      </View>

                      <View style={styles.innerDivider} />

                      <View style={styles.toggleRow}>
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

                      <View style={styles.toggleRow}>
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

                    {/* Coluna direita: Avatar em destaque + seletor de stickers */}
                    <View
                      style={[
                        styles.colAvatar,
                        isDesktop ? styles.colAvatarBorderLeft : [styles.colAvatarBorderTop, styles.colFormStack],
                      ]}
                    >
                      <Text style={styles.avatarHeading}>SEU AVATAR</Text>
                      <Text style={styles.avatarSub}>
                        Escolha um sticker que representa sua jornada na UnB.
                      </Text>

                      <View
                        style={[
                          styles.avatarCircle,
                          { backgroundColor: obterCorAvatar(avatar) },
                        ]}
                      >
                        <Text style={styles.avatarEmojiGrande}>{obterEmojiAvatar(avatar)}</Text>
                      </View>

                      <Text style={styles.avatarName} numberOfLines={1}>
                        {apelido.trim() || usuario.apelido_anonimo}
                      </Text>
                      <Text style={styles.avatarCurso} numberOfLines={1}>
                        {curso.trim() || 'Estudante UnB'}
                      </Text>

                      <View style={styles.stickersGrid}>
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
                                styles.stickerChip,
                                { backgroundColor: selecionado ? item.bg : '#FAF9F5' },
                                selecionado && styles.stickerChipAtivo,
                                pressed && styles.pressScale,
                              ]}
                            >
                              <Text style={styles.stickerEmoji}>{item.emoji}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </View>

                  {/* Rodapé da caixa */}
                  <View style={[styles.caixaFooterBar, isMobile && styles.caixaFooterBarMobile]}>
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
                      ) : (
                        <Text style={styles.lastUpdatedTxt}>
                          Última atualização: {formatarDataPtBr(usuario.atualizado_em)}
                        </Text>
                      )}
                    </View>

                    <View style={styles.footerActions}>
                      <Pressable
                        onPress={handleSair}
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.btnGhostDanger, pressed && styles.pressScale]}
                      >
                        <LogOut size={14} color="#DC2626" strokeWidth={2.4} />
                        <Text style={styles.btnGhostDangerTxt}>Sair</Text>
                      </Pressable>

                      <Pressable
                        onPress={handleCancelar}
                        disabled={!temAlteracoes || salvando}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.btnOutlineCartoon,
                          (!temAlteracoes || salvando) && styles.btnDisabled,
                          pressed && temAlteracoes && styles.pressScale,
                        ]}
                      >
                        <Text style={styles.btnOutlineCartoonTxt}>Cancelar</Text>
                      </Pressable>

                      <View style={salvando ? styles.btnDisabled : undefined}>
                        <CartoonButton
                          variant="secondary"
                          size="sm"
                          onPress={handleSalvar}
                        >
                          {salvando ? 'Salvando...' : 'Salvar alterações'}
                        </CartoonButton>
                      </View>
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

            {/* BANDA 3: Extrato de UnBookins + Minhas Avaliações em largura cheia */}
            <View style={styles.faixaCreme}>
              <View style={[styles.container, isMobile && styles.containerMobile]}>
                <TituloSecao
                  tag="02 / ATIVIDADE REAL"
                  corTag={theme.colors.secondary}
                  corTextoTag={theme.colors.white}
                  titulo="UnBookins e Avaliações"
                  subtitulo="Acompanhe suas recompensas e todas as disciplinas que você já avaliou."
                />

                <View style={[styles.atividadeGrid, !isDesktop && styles.atividadeGridStack]}>
                  {/* Caixa Esquerda: Extrato de UnBookins */}
                  <View style={[styles.caixaCartoon, isDesktop ? styles.atividadeCol : styles.colFullWidth]}>
                    <View style={[styles.caixaHeaderBar, styles.headerAmarelo]}>
                      <View style={styles.sectionTitleGroup}>
                        <Coins size={18} color={theme.colors.dark} strokeWidth={2.5} />
                        <Text style={styles.caixaHeaderTitle}>EXTRATO DE UNBOOKINS</Text>
                      </View>
                      <View style={styles.badgePreto}>
                        <Text style={styles.badgePretoTxt}>U$ {saldoExibido}</Text>
                      </View>
                    </View>

                    <View style={styles.regrasStrip}>
                      <Text style={styles.regrasStripTxt}>
                        +10 U$ por avaliação · +15 U$ com comentário · +5 U$ ao comentar depois
                      </Text>
                    </View>

                    <View style={styles.caixaBody}>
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

                  {/* Caixa Direita: Minhas Avaliações */}
                  <View style={[styles.caixaCartoon, isDesktop ? styles.atividadeCol : styles.colFullWidth]}>
                    <View style={[styles.caixaHeaderBar, styles.headerAzul]}>
                      <View style={styles.sectionTitleGroup}>
                        <MessageSquareText size={18} color={theme.colors.dark} strokeWidth={2.5} />
                        <Text style={styles.caixaHeaderTitle}>MINHAS AVALIAÇÕES</Text>
                      </View>
                      <View style={styles.badgePreto}>
                        <Text style={styles.badgePretoTxt}>{avaliacoes.length}</Text>
                      </View>
                    </View>

                    <View style={styles.caixaBody}>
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
                        <View style={styles.listStack}>
                          {avaliacoes.map((av) => {
                            const nivelStyle = estiloNivelEnsino(av.nivel_de_ensino, av.materia_nome);
                            const status =
                              STATUS_BADGE[av.status_aprovacao] ?? STATUS_BADGE.passei;
                            return (
                              <View key={av.id} style={styles.avCard}>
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
                                  {onAbrirMateria ? (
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
            </View>
          </View>
        )}

        <Footer />
      </ScrollView>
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
  conteudo: {
    flex: 1,
  },
  faixaHeader: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    paddingVertical: 28,
  },
  faixaBranca: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingVertical: 36,
  },
  faixaCreme: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    paddingVertical: 42,
    borderTopWidth: 2.5,
    borderTopColor: theme.colors.dark,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    gap: 18,
  },
  containerMobile: {
    paddingHorizontal: 16,
  },
  voltarBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...sombra(3),
    ...transitionWeb('transform, background-color'),
  },
  voltarTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 24,
  },
  headerRowStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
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
    padding: 18,
  },
  headerTituloCol: {
    flex: 1,
  },
  kpisRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  kpisRowMobile: {
    width: '100%',
    gap: 8,
    flexWrap: 'nowrap',
  },
  kpiBox: {
    minWidth: 136,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    ...sombra(4),
  },
  kpiBoxMobile: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  kpiAmarelo: {
    backgroundColor: '#FEF08A',
  },
  kpiAzul: {
    backgroundColor: '#DBEAFE',
  },
  kpiVerde: {
    backgroundColor: '#D1FAE5',
  },
  kpiValor: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  kpiValorMobile: {
    fontSize: 16,
  },
  kpiLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
    marginTop: 2,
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
  saldoPillHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF08A',
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  saldoPillHeaderTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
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
  editGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  editGridStack: {
    flexDirection: 'column',
  },
  colForm: {
    flex: 1.5,
    padding: 26,
    gap: 16,
  },
  colAvatar: {
    flex: 1,
    padding: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FCFBF8',
  },
  colAvatarBorderLeft: {
    borderLeftWidth: 2,
    borderLeftColor: theme.colors.dark,
  },
  colAvatarBorderTop: {
    borderTopWidth: 2,
    borderTopColor: theme.colors.dark,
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
  avatarHeading: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.8,
  },
  avatarSub: {
    fontSize: 12.5,
    lineHeight: 18,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    maxWidth: 260,
    marginBottom: 8,
  },
  avatarCircle: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
    ...sombra(3),
  },
  avatarEmojiGrande: {
    fontSize: 54,
  },
  avatarName: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
    marginTop: 6,
  },
  avatarCurso: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text.secondary,
    marginBottom: 10,
  },
  stickersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  stickerChip: {
    width: 46,
    height: 46,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...transitionWeb('transform, background-color'),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  stickerChipAtivo: {
    transform: [{ scale: 1.08 }],
    ...sombra(3),
  },
  stickerEmoji: {
    fontSize: 22,
  },
  caixaFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderTopWidth: 2,
    borderTopColor: theme.colors.dark,
    backgroundColor: '#FAF9F5',
  },
  caixaFooterBarMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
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
  atividadeGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 24,
  },
  atividadeGridStack: {
    flexDirection: 'column',
  },
  atividadeCol: {
    flex: 1,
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
  regrasStripTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: '#78350F',
  },
  caixaBody: {
    padding: 20,
    flex: 1,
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
});
