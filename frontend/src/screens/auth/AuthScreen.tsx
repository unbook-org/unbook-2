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
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { NotebookBackground } from '../../components/NotebookBackground';
import { curva, curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ApiError } from '../../services/api';
import { sombra } from '../materia/estilos';

export type ModoAuth = 'login' | 'cadastro';

export interface AuthScreenProps {
  modoInicial: ModoAuth;
  onChangeModo?: (modo: ModoAuth) => void;
  onVoltar: () => void;
}

interface ErrosForm {
  nome?: string;
  email?: string;
  senha?: string;
  confirmarSenha?: string;
}

const transitionWeb = (props: string, ms = 160) =>
  Platform.OS === 'web'
    ? ({
        transitionProperty: props,
        transitionDuration: `${ms}ms`,
        transitionTimingFunction: curvaCss.saida,
      } as object)
    : {};

function ehEmailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function ehEmailInstitucional(email: string): boolean {
  const limpo = email.trim().toLowerCase();
  return limpo.endsWith('@aluno.unb.br') || limpo.endsWith('@unb.br');
}

interface CampoInputProps {
  label: string;
  valor: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  erro?: string;
  senha?: boolean;
  mostrarSenha?: boolean;
  onToggleSenha?: () => void;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words';
  autoComplete?: 'email' | 'password' | 'name' | 'off';
  onSubmitEditing?: () => void;
}

function CampoInput({
  label,
  valor,
  onChangeText,
  placeholder,
  erro,
  senha = false,
  mostrarSenha = false,
  onToggleSenha,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete = 'off',
  onSubmitEditing,
}: CampoInputProps) {
  const [focado, setFocado] = useState(false);

  return (
    <View style={styles.campoWrap}>
      <Text style={styles.campoLabel}>{label}</Text>
      <View
        style={[
          styles.inputBox,
          focado && styles.inputBoxFocado,
          focado &&
            Platform.OS === 'web' &&
            ({ boxShadow: `3px 3px 0px ${theme.colors.primary}` } as object),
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
      ) : null}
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
  const [email, setEmail] = useState('');
  const [curso, setCurso] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [lembrarMe, setLembrarMe] = useState(false);

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [erros, setErros] = useState<ErrosForm>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState<ModoAuth | null>(null);

  const [voltarHover, setVoltarHover] = useState(false);
  const [ctaHover, setCtaHover] = useState(false);

  const [formAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [checkAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (modoInicial !== ultimoModoInicial) {
    setUltimoModoInicial(modoInicial);
    setModo(modoInicial);
    setRecuperacaoAberta(false);
    setRecuperacaoEnviada(false);
    setSucesso(null);
    setErros({});
    setErroGeral(null);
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
    setRecuperacaoAberta(false);
    setRecuperacaoEnviada(false);
    setSucesso(null);
    setErros({});
    setErroGeral(null);
    onChangeModo?.(novoModo);
  };

  const limparErroCampo = (campo: keyof ErrosForm) => {
    setErros((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev));
  };

  const handleSubmit = async () => {
    if (enviando) return;
    setErroGeral(null);
    const novosErros: ErrosForm = {};
    const emailLimpo = email.trim();

    if (recuperacaoAberta) {
      if (!emailLimpo) {
        novosErros.email = 'Informe seu e-mail institucional.';
      } else if (!ehEmailValido(emailLimpo)) {
        novosErros.email = 'Digite um e-mail válido.';
      }
      setErros(novosErros);
      if (Object.keys(novosErros).length > 0) return;

      setEnviando(true);
      submitTimerRef.current = setTimeout(() => {
        setEnviando(false);
        setRecuperacaoEnviada(true);
      }, 600);
      return;
    }

    if (modo === 'cadastro' && nome.trim().length < 2) {
      novosErros.nome = 'Informe seu nome ou apelido (mín. 2 letras).';
    }

    if (!emailLimpo) {
      novosErros.email = 'Informe seu e-mail institucional.';
    } else if (!ehEmailValido(emailLimpo)) {
      novosErros.email = 'Digite um endereço de e-mail válido.';
    } else if (!ehEmailInstitucional(emailLimpo)) {
      novosErros.email = 'Use seu e-mail @aluno.unb.br ou @unb.br.';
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
    if (Object.keys(novosErros).length > 0) return;

    setEnviando(true);
    try {
      if (modo === 'login') {
        await entrar({ email: emailLimpo, senha }, lembrarMe);
      } else {
        await cadastrar({
          nome: nome.trim(),
          email: emailLimpo,
          senha,
          curso_nome: curso.trim(),
        });
      }
      setSucesso(modo);
    } catch (erro) {
      setErroGeral(
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível concluir a autenticação.',
      );
    } finally {
      setEnviando(false);
    }
  };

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

      {/* Botão discreto de retorno no canto superior esquerdo (desktop) */}
      {!isMobile ? (
        <Pressable
          onPress={onVoltar}
          onHoverIn={() => setVoltarHover(true)}
          onHoverOut={() => setVoltarHover(false)}
          accessibilityRole="button"
          accessibilityLabel="Voltar para o início"
          style={({ pressed }) => [
            styles.voltarFlutuante,
            voltarHover && styles.voltarHover,
            pressed && styles.pressScale,
          ]}
        >
          <ArrowLeft size={15} color={theme.colors.dark} strokeWidth={2.3} />
          <Text style={styles.voltarTxt}>Voltar</Text>
        </Pressable>
      ) : null}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollContentMobile,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {isMobile ? (
          <View style={styles.voltarMobileWrap}>
            <Pressable
              onPress={onVoltar}
              accessibilityRole="button"
              accessibilityLabel="Voltar para o início"
              style={({ pressed }) => [styles.voltarMobileBtn, pressed && styles.pressScale]}
            >
              <ArrowLeft size={15} color={theme.colors.dark} strokeWidth={2.3} />
              <Text style={styles.voltarTxt}>Voltar</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.card, isMobile && styles.cardMobile]}>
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
                    ? `Bem-vindo de volta, ${email.trim()}.`
                    : `Olá, ${nome.trim()}! Cadastro validado para ${email.trim()}.`}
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
                <View style={styles.formHeader}>
                  <Text style={styles.titulo}>Recuperar senha</Text>
                  <Text style={styles.subtitulo}>
                    Informe seu email institucional para receber as instruções.
                  </Text>
                </View>

                {recuperacaoEnviada ? (
                  <View style={styles.recuperacaoOkBox}>
                    <CheckCircle2 size={18} color="#065F46" strokeWidth={2.2} />
                    <Text style={styles.recuperacaoOkTxt}>
                      Link simulado enviado para {email.trim()}.
                    </Text>
                  </View>
                ) : (
                  <>
                    <CampoInput
                      label="Insira seu email institucional"
                      valor={email}
                      onChangeText={(v) => {
                        setEmail(v);
                        limparErroCampo('email');
                      }}
                      placeholder="seunome@aluno.unb.br"
                      erro={erros.email}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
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

                <Pressable
                  onPress={() => {
                    setRecuperacaoAberta(false);
                    setRecuperacaoEnviada(false);
                    setErros({});
                  }}
                  style={styles.rodapeTroca}
                >
                  <Text style={styles.linkAzul}>← Voltar para o login</Text>
                </Pressable>
              </View>
            ) : modo === 'login' ? (
              <View style={styles.camposStack}>
                <View style={styles.formHeader}>
                  <Text style={styles.titulo}>Entrar</Text>
                  <Text style={styles.subtitulo}>
                    Acesse sua conta para iniciar sessão no nosso site!
                  </Text>
                </View>

                <CampoInput
                  label="Insira seu email institucional"
                  valor={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    limparErroCampo('email');
                  }}
                  placeholder="seunome@aluno.unb.br"
                  erro={erros.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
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
                <View style={styles.formHeader}>
                  <Text style={styles.titulo}>Cadastre-se</Text>
                  <Text style={styles.subtitulo}>
                    Crie sua conta com seu e-mail institucional da UnB.
                  </Text>
                </View>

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
                />

                <CampoInput
                  label="Insira seu email institucional"
                  valor={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    limparErroCampo('email');
                  }}
                  placeholder="seunome@aluno.unb.br"
                  erro={erros.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />

                <CampoInput
                  label="Curso (opcional)"
                  valor={curso}
                  onChangeText={setCurso}
                  placeholder="Ex.: Engenharia de Software"
                />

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
                  }}
                  placeholder="Repita sua senha"
                  erro={erros.confirmarSenha}
                  senha
                  mostrarSenha={mostrarConfirmarSenha}
                  onToggleSenha={() => setMostrarConfirmarSenha((v) => !v)}
                  autoCapitalize="none"
                  onSubmitEditing={handleSubmit}
                />

                {erroGeral ? (
                  <View style={styles.erroGeralBox}>
                    <AlertCircle size={15} color="#DC2626" strokeWidth={2.2} />
                    <Text style={styles.erroTexto}>{erroGeral}</Text>
                  </View>
                ) : null}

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
                    {enviando ? 'Cadastrando...' : 'Cadastrar'}
                  </Text>
                </Pressable>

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
  voltarFlutuante: {
    position: 'absolute',
    top: 20,
    left: 24,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 7,
    ...sombra(3),
    ...transitionWeb('transform, box-shadow', 150),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  voltarHover: {
    transform: [{ translateY: -2 }],
    ...sombra(5),
  },
  voltarMobileWrap: {
    width: '100%',
    maxWidth: 460,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  voltarMobileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 7,
    ...sombra(2),
  },
  voltarTxt: {
    fontSize: 13,
    fontWeight: '700',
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
    maxWidth: 460,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 38,
    paddingVertical: 40,
    zIndex: 2,
    ...sombra(6),
  },
  cardMobile: {
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  camposStack: {
    gap: 16,
  },
  camposStackCadastro: {
    gap: 13,
  },
  formHeader: {
    gap: 4,
    marginBottom: 2,
  },
  titulo: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.5,
  },
  subtitulo: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#6B7280',
    lineHeight: 18,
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
  },
  campoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.dark,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    paddingHorizontal: 13,
    height: 44,
    gap: 8,
    ...sombra(3),
    ...transitionWeb('border-color, box-shadow, background-color', 150),
  },
  inputBoxFocado: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.white,
  },
  inputBoxErro: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  inputText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    color: theme.colors.dark,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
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
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    height: 48,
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
    fontSize: 15,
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
