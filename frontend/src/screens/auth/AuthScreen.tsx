import React, { useEffect, useRef, useState } from 'react';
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
  Eye,
  EyeOff,
  Info,
  X,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { NotebookBackground } from '../../components/NotebookBackground';
import { SeletorCurso } from '../../components/SeletorCurso';
import { curva, curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ApiError } from '../../services/api';
import {
  ehSemestreValido,
  formatarEntradaSemestre,
  semestreAtual,
} from '../../utils/horario';
import { sombra } from '../materia/estilos';

export type ModoAuth = 'login' | 'cadastro';

export interface AuthScreenProps {
  modoInicial: ModoAuth;
  onChangeModo?: (modo: ModoAuth) => void;
  onVoltar: () => void;
}

interface ErrosForm {
  nome?: string;
  matricula?: string;
  semestreIngresso?: string;
  senha?: string;
  confirmarSenha?: string;
}

const DOMINIO_ALUNO_UNB = '@aluno.unb.br';
const TAMANHO_MATRICULA = 9;

const ETAPAS_CADASTRO = [
  { curto: 'Acesso' },
  { curto: 'Perfil' },
  { curto: 'Senha' },
] as const;

const transitionWeb = (props: string, ms = 160) =>
  Platform.OS === 'web'
    ? ({
        transitionProperty: props,
        transitionDuration: `${ms}ms`,
        transitionTimingFunction: curvaCss.saida,
      } as object)
    : {};

function limparMatricula(valor: string): string {
  const parteLocal = (valor || '').split('@')[0] ?? '';
  return parteLocal.replace(/\D/g, '').slice(0, TAMANHO_MATRICULA);
}

function montarEmailMatricula(matricula: string): string {
  return `${limparMatricula(matricula)}${DOMINIO_ALUNO_UNB}`;
}

function validarMatricula(matricula: string): string | undefined {
  const limpos = limparMatricula(matricula);
  if (!limpos) {
    return 'Informe o número da sua matrícula da UnB.';
  }
  if (limpos.length !== TAMANHO_MATRICULA) {
    return 'A matrícula da UnB deve ter 9 números (ex.: 221008451).';
  }
  return undefined;
}

interface CampoInputProps {
  label: string;
  valor: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  dica?: string;
  erro?: string;
  senha?: boolean;
  mostrarSenha?: boolean;
  onToggleSenha?: () => void;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words';
  autoComplete?: 'email' | 'password' | 'name' | 'off';
  maxLength?: number;
  onSubmitEditing?: () => void;
}

function CampoInput({
  label,
  valor,
  onChangeText,
  placeholder,
  dica,
  erro,
  senha = false,
  mostrarSenha = false,
  onToggleSenha,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete = 'off',
  maxLength,
  onSubmitEditing,
}: CampoInputProps) {
  const [focado, setFocado] = useState(false);
  const [hover, setHover] = useState(false);

  return (
    <View style={styles.campoWrap}>
      <Text style={styles.campoLabel}>{label}</Text>
      <View
        onPointerEnter={Platform.OS === 'web' ? () => setHover(true) : undefined}
        onPointerLeave={Platform.OS === 'web' ? () => setHover(false) : undefined}
        style={[
          styles.inputBox,
          hover && !focado && !erro && styles.inputBoxHover,
          focado && styles.inputBoxFocado,
          erro ? styles.inputBoxErro : null,
        ]}
      >
        <TextInput
          value={valor}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#6B7280"
          secureTextEntry={senha && !mostrarSenha}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          autoComplete={autoComplete}
          maxLength={maxLength}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          onSubmitEditing={onSubmitEditing}
          style={styles.inputText}
        />
        {senha && onToggleSenha ? (
          <Pressable
            onPress={onToggleSenha}
            accessibilityRole="button"
            accessibilityLabel={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
            style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressScale]}
          >
            {mostrarSenha ? (
              <EyeOff size={17} color="#4B5563" strokeWidth={2} />
            ) : (
              <Eye size={17} color="#4B5563" strokeWidth={2} />
            )}
          </Pressable>
        ) : null}
      </View>

      {erro ? (
        <View style={styles.erroRow}>
          <AlertCircle size={13} color="#DC2626" strokeWidth={2.2} />
          <Text style={styles.erroTexto}>{erro}</Text>
        </View>
      ) : dica ? (
        <Text style={styles.dicaTxt}>{dica}</Text>
      ) : null}
    </View>
  );
}

interface CampoMatriculaProps {
  label?: string;
  valor: string;
  onChangeText: (matriculaLimpa: string) => void;
  erro?: string;
  reducedMotion: boolean;
  onSubmitEditing?: () => void;
}

function CampoMatricula({
  label = 'Matrícula UnB',
  valor,
  onChangeText,
  erro,
  reducedMotion,
  onSubmitEditing,
}: CampoMatriculaProps) {
  const [focado, setFocado] = useState(false);
  const [hover, setHover] = useState(false);
  const [infoFixado, setInfoFixado] = useState(false);
  const [infoHover, setInfoHover] = useState(false);
  const [popoverAnim] = useState(() => new Animated.Value(0));

  const popoverVisivel = infoFixado || infoHover;
  const matriculaLimpa = limparMatricula(valor);

  useEffect(() => {
    if (!popoverVisivel) {
      popoverAnim.setValue(0);
      return;
    }
    if (reducedMotion) {
      popoverAnim.setValue(1);
      return;
    }
    popoverAnim.setValue(0);
    Animated.timing(popoverAnim, {
      toValue: 1,
      duration: 180,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [popoverVisivel, popoverAnim, reducedMotion]);

  return (
    <View style={[styles.campoWrap, popoverVisivel && styles.campoWrapTopo]}>
      <View style={styles.labelInfoWrap}>
        <View style={styles.labelInfoRow}>
          <Text style={styles.campoLabel}>{label}</Text>
          <Pressable
            onPress={() => setInfoFixado((prev) => !prev)}
            onHoverIn={() => setInfoHover(true)}
            onHoverOut={() => setInfoHover(false)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Por que pedir a matrícula?"
            accessibilityState={{ expanded: popoverVisivel }}
            style={({ pressed }) => [
              styles.infoBtn,
              pressed && styles.pressScale,
            ]}
          >
            <Info
              size={15}
              color={popoverVisivel ? theme.colors.dark : '#6B7280'}
              strokeWidth={2.2}
            />
          </Pressable>
        </View>

        {popoverVisivel ? (
          <Animated.View
            onPointerEnter={Platform.OS === 'web' ? () => setInfoHover(true) : undefined}
            onPointerLeave={Platform.OS === 'web' ? () => setInfoHover(false) : undefined}
            accessibilityRole="alert"
            style={[
              styles.popoverBox,
              {
                opacity: popoverAnim,
                transform: [
                  {
                    translateY: popoverAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [reducedMotion ? 0 : -4, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.popoverHeader}>
              <Text style={styles.popoverTitulo}>Por que pedir a matrícula?</Text>
              <Pressable
                onPress={() => {
                  setInfoFixado(false);
                  setInfoHover(false);
                }}
                accessibilityRole="button"
                accessibilityLabel="Fechar explicação"
                style={({ pressed }) => [styles.popoverFechar, pressed && styles.pressScale]}
              >
                <X size={13} color={theme.colors.dark} strokeWidth={2.5} />
              </Pressable>
            </View>
            <Text style={styles.popoverCorpo}>
              Usamos sua matrícula para montar o e-mail @aluno.unb.br e confirmar que você é
              estudante da UnB. Nas avaliações públicas só aparece seu apelido — sua matrícula
              nunca é exibida.
            </Text>
          </Animated.View>
        ) : null}
      </View>

      <View
        onPointerEnter={Platform.OS === 'web' ? () => setHover(true) : undefined}
        onPointerLeave={Platform.OS === 'web' ? () => setHover(false) : undefined}
        style={[
          styles.inputBox,
          styles.inputBoxMatricula,
          hover && !focado && !erro && styles.inputBoxHover,
          focado && styles.inputBoxFocado,
          erro ? styles.inputBoxErro : null,
        ]}
      >
        <TextInput
          value={valor}
          onChangeText={(txt) => onChangeText(limparMatricula(txt))}
          placeholder="221008451"
          placeholderTextColor="#6B7280"
          keyboardType="number-pad"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          maxLength={TAMANHO_MATRICULA}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          onSubmitEditing={onSubmitEditing}
          style={[styles.inputText, styles.inputTextMatricula]}
        />
        <View
          style={[
            styles.sufixoEmailBox,
            focado && !erro && styles.sufixoEmailBoxFocado,
            erro ? styles.sufixoEmailBoxErro : null,
          ]}
        >
          <Text style={styles.sufixoEmailTxt}>{DOMINIO_ALUNO_UNB}</Text>
        </View>
      </View>

      {erro ? (
        <View style={styles.erroRow}>
          <AlertCircle size={13} color="#DC2626" strokeWidth={2.2} />
          <Text style={styles.erroTexto}>{erro}</Text>
        </View>
      ) : (
        <Text style={styles.dicaTxt}>
          {matriculaLimpa ? (
            <>
              E-mail institucional:{' '}
              <Text style={styles.dicaDestaque}>
                {matriculaLimpa}
                {DOMINIO_ALUNO_UNB}
              </Text>
            </>
          ) : (
            `Já inclui automaticamente ${DOMINIO_ALUNO_UNB}`
          )}
        </Text>
      )}
    </View>
  );
}

export function AuthScreen({ modoInicial, onChangeModo, onVoltar }: AuthScreenProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const reducedMotion = useReducedMotion();
  const { entrar, cadastrar } = useAuth();

  const [modo, setModo] = useState<ModoAuth>(modoInicial);
  const [ultimoModoInicial, setUltimoModoInicial] = useState<ModoAuth>(modoInicial);
  const [recuperacaoAberta, setRecuperacaoAberta] = useState(false);
  const [recuperacaoEnviada, setRecuperacaoEnviada] = useState(false);

  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [curso, setCurso] = useState('');
  const [semestreIngresso, setSemestreIngresso] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [lembrarMe, setLembrarMe] = useState(false);

  const [etapaCadastro, setEtapaCadastro] = useState<0 | 1 | 2>(0);
  const [direcaoSlide, setDirecaoSlide] = useState<1 | -1>(1);

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [erros, setErros] = useState<ErrosForm>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [erroStatus, setErroStatus] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState<ModoAuth | null>(null);

  const [voltarHover, setVoltarHover] = useState(false);
  const [ctaHover, setCtaHover] = useState(false);

  const [formAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [slideAnim] = useState(() => new Animated.Value(1));
  const [checkAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (modoInicial !== ultimoModoInicial) {
    setUltimoModoInicial(modoInicial);
    setModo(modoInicial);
    setEtapaCadastro(0);
    setDirecaoSlide(1);
    setRecuperacaoAberta(false);
    setRecuperacaoEnviada(false);
    setSucesso(null);
    setErros({});
    setErroGeral(null);
    setErroStatus(null);
  }

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      formAnim.setValue(1);
      return;
    }
    formAnim.setValue(0);
    Animated.timing(formAnim, {
      toValue: 1,
      duration: 200,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [modo, recuperacaoAberta, sucesso, formAnim, reducedMotion]);

  useEffect(() => {
    if (modo !== 'cadastro') return;
    if (reducedMotion) {
      slideAnim.setValue(1);
      return;
    }
    slideAnim.setValue(0);
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 240,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [modo, etapaCadastro, direcaoSlide, slideAnim, reducedMotion]);

  useEffect(() => {
    if (!sucesso) return;
    if (reducedMotion) {
      checkAnim.setValue(1);
      return;
    }
    checkAnim.setValue(0);
    Animated.spring(checkAnim, {
      toValue: 1,
      friction: 6,
      tension: 110,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [sucesso, checkAnim, reducedMotion]);

  const trocarModo = (novoModo: ModoAuth) => {
    if (enviando) return;
    setModo(novoModo);
    setEtapaCadastro(0);
    setDirecaoSlide(1);
    setRecuperacaoAberta(false);
    setRecuperacaoEnviada(false);
    setSucesso(null);
    setErros({});
    setErroGeral(null);
    setErroStatus(null);
    onChangeModo?.(novoModo);
  };

  const limparErroCampo = (campo: keyof ErrosForm) => {
    setErros((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev));
  };

  const irParaEtapaCadastro = (novaEtapa: 0 | 1 | 2) => {
    if (novaEtapa === etapaCadastro) return;
    setDirecaoSlide(novaEtapa > etapaCadastro ? 1 : -1);
    setErroGeral(null);
    setErroStatus(null);
    setEtapaCadastro(novaEtapa);
  };

  const avancarEtapa = () => {
    if (enviando) return;
    const novosErros: ErrosForm = {};

    if (etapaCadastro === 0) {
      const errMatricula = validarMatricula(matricula);
      if (errMatricula) novosErros.matricula = errMatricula;
      if (nome.trim().length < 2) {
        novosErros.nome = 'Informe seu nome ou apelido (mín. 2 letras).';
      }
      setErros((prev) => ({
        ...prev,
        matricula: novosErros.matricula,
        nome: novosErros.nome,
      }));
      if (Object.keys(novosErros).length > 0) return;
      irParaEtapaCadastro(1);
      return;
    }

    if (etapaCadastro === 1) {
      const semLimpo = semestreIngresso.trim();
      if (semLimpo && !ehSemestreValido(semLimpo)) {
        novosErros.semestreIngresso = 'Use o formato AAAA.S (ex.: 2026.1).';
      }
      setErros((prev) => ({
        ...prev,
        semestreIngresso: novosErros.semestreIngresso,
      }));
      if (Object.keys(novosErros).length > 0) return;
      irParaEtapaCadastro(2);
    }
  };

  const emailCompleto = montarEmailMatricula(matricula);

  const handleSubmit = async () => {
    if (enviando) return;
    setErroGeral(null);
    setErroStatus(null);
    const novosErros: ErrosForm = {};

    if (recuperacaoAberta) {
      const errMatricula = validarMatricula(matricula);
      if (errMatricula) novosErros.matricula = errMatricula;
      setErros(novosErros);
      if (Object.keys(novosErros).length > 0) return;

      setEnviando(true);
      submitTimerRef.current = setTimeout(() => {
        setEnviando(false);
        setRecuperacaoEnviada(true);
      }, 600);
      return;
    }

    const errMatricula = validarMatricula(matricula);
    if (errMatricula) novosErros.matricula = errMatricula;

    if (modo === 'cadastro') {
      if (nome.trim().length < 2) {
        novosErros.nome = 'Informe seu nome ou apelido (mín. 2 letras).';
      }
      if (semestreIngresso.trim() && !ehSemestreValido(semestreIngresso)) {
        novosErros.semestreIngresso = 'Use o formato AAAA.S (ex.: 2026.1).';
      }
    }

    if (!senha) {
      novosErros.senha = 'Informe sua senha.';
    } else if (senha.length < 6) {
      novosErros.senha = 'A senha deve ter pelo menos 6 caracteres.';
    }

    if (modo === 'cadastro') {
      if (!confirmarSenha) {
        novosErros.confirmarSenha = 'Confirme sua senha.';
      } else if (confirmarSenha !== senha) {
        novosErros.confirmarSenha = 'As senhas não coincidem.';
      }
    }

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      if (modo === 'cadastro') {
        if (novosErros.matricula || novosErros.nome) {
          irParaEtapaCadastro(0);
        } else if (novosErros.semestreIngresso) {
          irParaEtapaCadastro(1);
        }
      }
      return;
    }

    setEnviando(true);
    try {
      if (modo === 'login') {
        await entrar({ email: emailCompleto, senha }, lembrarMe);
      } else {
        await cadastrar({
          nome: nome.trim(),
          email: emailCompleto,
          senha,
          curso_nome: curso.trim(),
          semestre_ingresso: semestreIngresso.trim(),
        });
      }
      setSucesso(modo);
    } catch (erro) {
      if (erro instanceof ApiError) {
        setErroGeral(erro.message);
        setErroStatus(erro.status);
      } else {
        setErroGeral('Não foi possível concluir a autenticação.');
        setErroStatus(null);
      }
    } finally {
      setEnviando(false);
    }
  };

  const primeiroNome = nome.trim().split(/\s+/)[0] ?? '';
  const cabecalhoCadastro =
    etapaCadastro === 0
      ? {
          titulo: 'Cadastre-se',
          subtitulo: 'Comece com sua matrícula da UnB e como quer ser chamado.',
        }
      : etapaCadastro === 1
        ? {
            titulo: primeiroNome ? `Bem-vindo, ${primeiroNome}!` : 'Bem-vindo!',
            subtitulo: 'Qual curso você faz e quando entrou na UnB? (opcional)',
          }
        : {
            titulo: 'Proteja sua conta',
            subtitulo: primeiroNome
              ? `Falta pouco, ${primeiroNome}. Crie uma senha segura para acessar o UnBook.`
              : 'Crie uma senha segura para proteger sua conta.',
          };

  const renderBotaoVoltar = (
    onPress: () => void,
    accessibilityLabel: string,
    disabled = false,
  ) => (
    <Pressable
      onPress={() => {
        setVoltarHover(false);
        onPress();
      }}
      onHoverIn={() => {
        if (!disabled) setVoltarHover(true);
      }}
      onHoverOut={() => setVoltarHover(false)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.voltarInlineBtn,
        voltarHover && !disabled && !reducedMotion && styles.voltarInlineBtnHover,
        disabled && styles.ctaBtnDisabled,
        pressed && !disabled && styles.voltarInlineBtnPress,
      ]}
    >
      <ArrowLeft
        size={15}
        color={voltarHover && !disabled ? theme.colors.dark : '#4B5563'}
        strokeWidth={2.4}
      />
      <Text
        style={[
          styles.voltarInlineTxt,
          voltarHover && !disabled && styles.voltarInlineTxtHover,
        ]}
      >
        Voltar
      </Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <CartoonAnimationStyles />

      {/* Fundo de caderno pautado fiel à referência */}
      <View style={styles.fundoAbsoluto} pointerEvents="none">
        <NotebookBackground
          patternId="auth-caderno"
          backgroundColor="#FAF9EF"
          lineSpacing={48}
          lineColor="rgba(160, 174, 156, 0.22)"
          marginColor="rgba(235, 110, 110, 0.28)"
          marginPosition={isMobile ? 24 : 140}
          style={styles.notebookFill}
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollContentMobile,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
            !isMobile && styles.cardDesktop,
            isMobile && styles.cardMobile,
          ]}
        >
          <Animated.View
            style={{
              opacity: formAnim,
              transform: [
                {
                  translateY: formAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [reducedMotion ? 0 : 10, 0],
                  }),
                },
              ],
            }}
          >
            {sucesso ? (
              <View style={styles.sucessoWrap}>
                <Animated.View
                  style={[
                    styles.sucessoIconeWrap,
                    { transform: [{ scale: checkAnim }] },
                  ]}
                >
                  <CheckCircle2 size={38} color={theme.colors.white} strokeWidth={2.3} />
                </Animated.View>

                <Text style={styles.tituloCentro}>
                  {sucesso === 'login' ? 'Sessão iniciada!' : 'Conta criada!'}
                </Text>
                <Text style={styles.subtituloCentro}>
                  {sucesso === 'login'
                    ? `Bem-vindo de volta, ${emailCompleto}.`
                    : `Olá, ${nome.trim()}! Cadastro validado para ${emailCompleto}.`}
                </Text>

                <View style={styles.demoAvisoBox}>
                  <Text style={styles.demoAvisoTxt}>
                    Sessão iniciada com sucesso no UnBook. Seu perfil e UnBookins já estão prontos!
                  </Text>
                </View>

                <Pressable
                  onPress={onVoltar}
                  onHoverIn={() => setCtaHover(true)}
                  onHoverOut={() => setCtaHover(false)}
                  style={({ pressed }) => [
                    styles.ctaBtn,
                    styles.ctaFull,
                    ctaHover && styles.ctaBtnHover,
                    pressed && styles.ctaBtnPress,
                  ]}
                >
                  <Text style={styles.ctaBtnTxt}>Ir para o início</Text>
                </Pressable>
              </View>
            ) : recuperacaoAberta ? (
              <View style={styles.camposStack}>
                {renderBotaoVoltar(
                  () => {
                    setRecuperacaoAberta(false);
                    setRecuperacaoEnviada(false);
                    setErros({});
                  },
                  'Voltar para o login',
                )}

                <View style={styles.formHeader}>
                  <Text style={styles.titulo}>Recuperar senha</Text>
                  <Text style={styles.subtitulo}>
                    Informe sua matrícula para receber as instruções em @aluno.unb.br.
                  </Text>
                </View>

                {recuperacaoEnviada ? (
                  <View style={styles.recuperacaoOkBox}>
                    <CheckCircle2 size={18} color="#065F46" strokeWidth={2.2} />
                    <Text style={styles.recuperacaoOkTxt}>
                      Link simulado enviado para {emailCompleto}.
                    </Text>
                  </View>
                ) : (
                  <>
                    <CampoMatricula
                      valor={matricula}
                      onChangeText={(v) => {
                        setMatricula(v);
                        limparErroCampo('matricula');
                      }}
                      erro={erros.matricula}
                      reducedMotion={reducedMotion}
                      onSubmitEditing={handleSubmit}
                    />

                    <Pressable
                      onPress={handleSubmit}
                      onHoverIn={() => setCtaHover(true)}
                      onHoverOut={() => setCtaHover(false)}
                      disabled={enviando}
                      style={({ pressed }) => [
                        styles.ctaBtn,
                        ctaHover && !enviando && styles.ctaBtnHover,
                        enviando && styles.ctaBtnDisabled,
                        pressed && !enviando && styles.ctaBtnPress,
                      ]}
                    >
                      {enviando ? (
                        <ActivityIndicator color={theme.colors.white} size="small" />
                      ) : null}
                      <Text style={styles.ctaBtnTxt}>
                        {enviando ? 'Enviando...' : 'Enviar link'}
                      </Text>
                    </Pressable>
                  </>
                )}
              </View>
            ) : modo === 'login' ? (
              <View style={styles.camposStack}>
                {renderBotaoVoltar(onVoltar, 'Voltar para a página anterior')}

                <View style={styles.formHeader}>
                  <Text style={styles.titulo}>Entrar</Text>
                  <Text style={styles.subtitulo}>
                    Acesse sua conta com sua matrícula da UnB.
                  </Text>
                </View>

                <CampoMatricula
                  valor={matricula}
                  onChangeText={(v) => {
                    setMatricula(v);
                    limparErroCampo('matricula');
                    setErroGeral(null);
                    setErroStatus(null);
                  }}
                  erro={erros.matricula}
                  reducedMotion={reducedMotion}
                />

                <CampoInput
                  label="Insira sua senha"
                  valor={senha}
                  onChangeText={(v) => {
                    setSenha(v);
                    limparErroCampo('senha');
                    setErroGeral(null);
                  }}
                  placeholder="Sua senha"
                  erro={erros.senha}
                  senha
                  mostrarSenha={mostrarSenha}
                  onToggleSenha={() => setMostrarSenha((v) => !v)}
                  autoCapitalize="none"
                  autoComplete="password"
                  onSubmitEditing={handleSubmit}
                />

                {erroGeral ? (
                  <View style={styles.erroGeralBox}>
                    <AlertCircle size={15} color="#DC2626" strokeWidth={2.2} />
                    <Text style={styles.erroTexto}>{erroGeral}</Text>
                  </View>
                ) : null}

                <View style={styles.opcoesLinha}>
                  <Pressable
                    onPress={() => setLembrarMe((v) => !v)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: lembrarMe }}
                    style={styles.lembrarRow}
                  >
                    <View
                      style={[
                        styles.checkboxBox,
                        lembrarMe && styles.checkboxBoxAtivo,
                      ]}
                    >
                      {lembrarMe ? (
                        <Check size={12} color={theme.colors.white} strokeWidth={3} />
                      ) : null}
                    </View>
                    <Text style={styles.lembrarTxt}>Lembrar-me</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setRecuperacaoAberta(true);
                      setRecuperacaoEnviada(false);
                      setErros({});
                    }}
                  >
                    <Text style={styles.esqueceuTxt}>Esqueceu sua senha?</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={handleSubmit}
                  onHoverIn={() => setCtaHover(true)}
                  onHoverOut={() => setCtaHover(false)}
                  disabled={enviando}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.ctaBtn,
                    ctaHover && !enviando && styles.ctaBtnHover,
                    enviando && styles.ctaBtnDisabled,
                    pressed && !enviando && styles.ctaBtnPress,
                  ]}
                >
                  {enviando ? (
                    <ActivityIndicator color={theme.colors.white} size="small" />
                  ) : null}
                  <Text style={styles.ctaBtnTxt}>
                    {enviando ? 'Entrando...' : 'Entrar'}
                  </Text>
                </Pressable>

                <View style={styles.rodapeTroca}>
                  <Text style={styles.rodapeTrocaTxt}>Não possui uma conta? </Text>
                  <Pressable onPress={() => trocarModo('cadastro')}>
                    <Text style={styles.linkAzul}>Cadastre-se</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.camposStackCadastro}>
                {renderBotaoVoltar(
                  etapaCadastro === 0
                    ? onVoltar
                    : () => irParaEtapaCadastro((etapaCadastro - 1) as 0 | 1 | 2),
                  etapaCadastro === 0
                    ? 'Voltar para a página anterior'
                    : 'Voltar para a etapa anterior',
                  etapaCadastro > 0 && enviando,
                )}

                <Animated.View
                  style={[
                    styles.formHeader,
                    {
                      opacity: slideAnim,
                      transform: [
                        {
                          translateY: slideAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [reducedMotion ? 0 : 6, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <View style={styles.cadastroTopoRow}>
                    <Text style={[styles.titulo, styles.tituloCadastro]}>
                      {cabecalhoCadastro.titulo}
                    </Text>
                    <View style={styles.etapaBadge}>
                      <Text style={styles.etapaBadgeTxt}>
                        Etapa {etapaCadastro + 1} de 3
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.subtitulo}>
                    {cabecalhoCadastro.subtitulo}
                  </Text>
                </Animated.View>

                <View style={styles.wizardViewport}>
                  <Animated.View
                    style={[
                      styles.wizardEtapaWrap,
                      {
                        opacity: slideAnim,
                        transform: [
                          {
                            translateX: slideAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [reducedMotion ? 0 : direcaoSlide * 40, 0],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    {etapaCadastro === 0 ? (
                      <>
                        <CampoMatricula
                          valor={matricula}
                          onChangeText={(v) => {
                            setMatricula(v);
                            limparErroCampo('matricula');
                            setErroGeral(null);
                            setErroStatus(null);
                          }}
                          erro={erros.matricula}
                          reducedMotion={reducedMotion}
                        />

                        <CampoInput
                          label="Nome ou apelido"
                          valor={nome}
                          onChangeText={(v) => {
                            setNome(v);
                            limparErroCampo('nome');
                          }}
                          placeholder="Como quer ser chamado"
                          erro={erros.nome}
                          autoCapitalize="words"
                          autoComplete="name"
                          onSubmitEditing={avancarEtapa}
                        />
                      </>
                    ) : etapaCadastro === 1 ? (
                      <>
                        <SeletorCurso
                          label="Qual é o seu curso? (opcional)"
                          valor={curso}
                          onSelecionar={setCurso}
                          placeholder="Selecione seu curso da UnB"
                          allowClear
                        />

                        <CampoInput
                          label="Em que semestre entrou? (opcional)"
                          valor={semestreIngresso}
                          onChangeText={(v) => {
                            setSemestreIngresso(formatarEntradaSemestre(v));
                            limparErroCampo('semestreIngresso');
                          }}
                          placeholder={`Ex.: ${semestreAtual()}`}
                          dica="Digite ex.: 20261 — formatamos para 2026.1 automaticamente."
                          erro={erros.semestreIngresso}
                          keyboardType="number-pad"
                          autoCapitalize="none"
                          maxLength={6}
                          onSubmitEditing={avancarEtapa}
                        />
                      </>
                    ) : (
                      <>
                        <CampoInput
                          label="Crie sua senha"
                          valor={senha}
                          onChangeText={(v) => {
                            setSenha(v);
                            limparErroCampo('senha');
                          }}
                          placeholder="Mínimo 6 caracteres"
                          erro={erros.senha}
                          senha
                          mostrarSenha={mostrarSenha}
                          onToggleSenha={() => setMostrarSenha((v) => !v)}
                          autoCapitalize="none"
                        />

                        <CampoInput
                          label="Confirme sua senha"
                          valor={confirmarSenha}
                          onChangeText={(v) => {
                            setConfirmarSenha(v);
                            limparErroCampo('confirmarSenha');
                            setErroGeral(null);
                            setErroStatus(null);
                          }}
                          placeholder="Repita sua senha"
                          erro={erros.confirmarSenha}
                          senha
                          mostrarSenha={mostrarConfirmarSenha}
                          onToggleSenha={() => setMostrarConfirmarSenha((v) => !v)}
                          autoCapitalize="none"
                          onSubmitEditing={handleSubmit}
                        />
                      </>
                    )}
                  </Animated.View>
                </View>

                {erroGeral ? (
                  <View style={styles.erroGeralBox}>
                    <AlertCircle size={15} color="#DC2626" strokeWidth={2.2} />
                    <View style={styles.erroGeralConteudo}>
                      <Text style={styles.erroTexto}>{erroGeral}</Text>
                      {erroStatus === 409 ? (
                        <Pressable
                          onPress={() => irParaEtapaCadastro(0)}
                          accessibilityRole="button"
                          style={styles.corrigirLinkBtn}
                        >
                          <Text style={styles.corrigirLinkTxt}>Corrigir matrícula</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ) : null}

                <Pressable
                  onPress={etapaCadastro < 2 ? avancarEtapa : handleSubmit}
                  onHoverIn={() => setCtaHover(true)}
                  onHoverOut={() => setCtaHover(false)}
                  disabled={enviando}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.ctaBtn,
                    ctaHover && !enviando && styles.ctaBtnHover,
                    enviando && styles.ctaBtnDisabled,
                    pressed && !enviando && styles.ctaBtnPress,
                  ]}
                >
                  {enviando ? (
                    <ActivityIndicator color={theme.colors.white} size="small" />
                  ) : null}
                  <Text style={styles.ctaBtnTxt}>
                    {etapaCadastro < 2
                      ? 'Continuar'
                      : enviando
                        ? 'Criando...'
                        : 'Criar conta'}
                  </Text>
                  {etapaCadastro < 2 ? (
                    <ArrowRight size={17} color={theme.colors.white} strokeWidth={2.5} />
                  ) : null}
                </Pressable>

                <View style={styles.progressoRow}>
                  {ETAPAS_CADASTRO.map((etapa, idx) => {
                    const ativa = idx === etapaCadastro;
                    const concluida = idx < etapaCadastro;
                    const podeClicar = concluida && !enviando;
                    return (
                      <Pressable
                        key={etapa.curto}
                        disabled={!podeClicar}
                        onPress={() => irParaEtapaCadastro(idx as 0 | 1 | 2)}
                        accessibilityRole={podeClicar ? 'button' : 'none'}
                        accessibilityLabel={`Etapa ${idx + 1}: ${etapa.curto}`}
                        style={styles.progressoItem}
                      >
                        <View
                          style={[
                            styles.progressoBarra,
                            (ativa || concluida) && styles.progressoBarraAtiva,
                          ]}
                        />
                        <Text
                          style={[
                            styles.progressoLabel,
                            ativa && styles.progressoLabelAtiva,
                            concluida && styles.progressoLabelConcluida,
                          ]}
                        >
                          {idx + 1}. {etapa.curto}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.rodapeTroca}>
                  <Text style={styles.rodapeTrocaTxt}>Já possui uma conta? </Text>
                  <Pressable onPress={() => trocarModo('login')}>
                    <Text style={styles.linkAzul}>Entrar</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9EF',
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ minHeight: '100vh' } as object) : null),
  },
  fundoAbsoluto: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 0,
  },
  notebookFill: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  voltarInlineBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
    marginBottom: -4,
    ...transitionWeb('transform, opacity', 150),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  voltarInlineBtnHover: {
    transform: [{ translateX: -2 }],
  },
  voltarInlineBtnPress: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  voltarInlineTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
  },
  voltarInlineTxtHover: {
    color: theme.colors.dark,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  scrollContentMobile: {
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 46,
    paddingVertical: 46,
    justifyContent: 'center',
    zIndex: 2,
    ...sombra(6),
  },
  cardDesktop: {
    minHeight: 540,
  },
  cardMobile: {
    paddingHorizontal: 24,
    paddingVertical: 30,
  },
  camposStack: {
    gap: 18,
  },
  camposStackCadastro: {
    gap: 18,
  },
  cadastroTopoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  etapaBadge: {
    flexShrink: 0,
    marginTop: 4,
    backgroundColor: '#E6F4EE',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 9,
    paddingVertical: 3,
    ...sombra(2),
  },
  etapaBadgeTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: '#065F46',
  },
  progressoRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  progressoItem: {
    flex: 1,
    gap: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  progressoBarra: {
    height: 7,
    backgroundColor: '#E5E7EB',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  progressoBarraAtiva: {
    backgroundColor: '#009A5E',
  },
  progressoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  progressoLabelAtiva: {
    color: theme.colors.dark,
    fontWeight: '800',
  },
  progressoLabelConcluida: {
    color: '#065F46',
    fontWeight: '700',
  },
  wizardViewport: {
    overflow: 'hidden',
    paddingBottom: 4,
    paddingRight: 4,
    marginRight: -4,
  },
  wizardEtapaWrap: {
    gap: 14,
  },
  formHeader: {
    gap: 4,
    marginBottom: 2,
  },
  titulo: {
    fontSize: 32,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.5,
  },
  tituloCadastro: {
    flex: 1,
    fontSize: 29,
    lineHeight: 35,
  },
  subtitulo: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 20,
  },
  tituloCentro: {
    fontSize: 26,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  subtituloCentro: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 20,
  },
  campoWrap: {
    gap: 7,
    position: 'relative',
  },
  campoWrapTopo: {
    zIndex: 30,
  },
  labelInfoWrap: {
    position: 'relative',
    zIndex: 40,
  },
  labelInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 6,
  },
  infoBtn: {
    padding: 2,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    ...transitionWeb('opacity, transform', 150),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  popoverBox: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 6,
    zIndex: 60,
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 5,
    ...sombra(4),
  },
  popoverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  popoverTitulo: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  popoverFechar: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  popoverCorpo: {
    fontSize: 11.5,
    fontWeight: '500',
    color: theme.colors.darkCharcoal,
    lineHeight: 16.5,
  },
  campoLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 15,
    height: 52,
    gap: 8,
    ...transitionWeb('border-color, background-color', 150),
  },
  inputBoxMatricula: {
    paddingHorizontal: 0,
    gap: 0,
    overflow: 'hidden',
  },
  inputBoxHover: {
    backgroundColor: '#F9FAFB',
    borderColor: theme.colors.dark,
  },
  inputBoxFocado: {
    borderColor: theme.colors.secondary,
    backgroundColor: theme.colors.white,
  },
  inputBoxErro: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.dark,
    paddingVertical: 10,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as object) : {}),
  },
  inputTextMatricula: {
    minWidth: 0,
    paddingHorizontal: 15,
  },
  sufixoEmailBox: {
    borderLeftWidth: 1.5,
    borderLeftColor: theme.colors.dark,
    backgroundColor: '#E6F4EE',
    paddingHorizontal: 12,
    height: '100%',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sufixoEmailBoxFocado: {
    borderLeftColor: theme.colors.secondary,
  },
  sufixoEmailBoxErro: {
    borderLeftColor: '#DC2626',
  },
  sufixoEmailTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#065F46',
  },
  dicaTxt: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#4B5563',
    lineHeight: 16,
  },
  dicaDestaque: {
    fontWeight: '800',
    color: '#065F46',
  },
  eyeBtn: {
    padding: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  erroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  erroGeralBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  erroGeralConteudo: {
    flex: 1,
    gap: 4,
  },
  corrigirLinkBtn: {
    alignSelf: 'flex-start',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  corrigirLinkTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
  erroTexto: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
  },
  opcoesLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  lembrarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  checkboxBox: {
    width: 17,
    height: 17,
    borderRadius: 0,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxAtivo: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.dark,
  },
  lembrarTxt: {
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  esqueceuTxt: {
    fontSize: 13.5,
    fontWeight: '500',
    color: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  ctaBtn: {
    height: 54,
    borderRadius: 0,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: '#009A5E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
    ...sombra(4),
    ...transitionWeb('transform, box-shadow, opacity', 160),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  ctaFull: {
    width: '100%',
  },
  ctaBtnHover: {
    transform: [{ translateY: -2 }],
    ...sombra(6),
  },
  ctaBtnPress: {
    transform: [{ translateY: 1 }, { scale: 0.97 }],
    ...sombra(1),
  },
  ctaBtnDisabled: {
    opacity: 0.72,
    ...(Platform.OS === 'web' ? ({ cursor: 'wait' } as object) : {}),
  },
  ctaBtnTxt: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.white,
  },
  pressScale: {
    transform: [{ scale: 0.97 }],
  },
  rodapeTroca: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 6,
  },
  rodapeTrocaTxt: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  linkAzul: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primary,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  recuperacaoOkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#059669',
    borderRadius: 0,
    padding: 12,
  },
  recuperacaoOkTxt: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#065F46',
  },
  sucessoWrap: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
  },
  sucessoIconeWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#009A5E',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra(4),
  },
  demoAvisoBox: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: '100%',
  },
  demoAvisoTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
  },
});
