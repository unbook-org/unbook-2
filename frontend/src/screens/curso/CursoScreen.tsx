import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  AlertCircle,
  ArrowLeft,
  Columns3,
  GitBranch,
  Layers,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react-native';
import { CartoonAnimationStyles } from '../../components/CartoonAnimationStyles';
import { CartoonButton } from '../../components/CartoonButton';
import { CubeTransition } from '../../components/CubeTransition';
import { Footer } from '../../components/Footer';
import { FluxogramaView } from '../../components/fluxograma';
import {
  calcularProgressoFluxo,
  construirDadosContextoFluxo,
} from '../../components/fluxograma/FluxogramaHelpers';
import { Navbar } from '../../components/Navbar';
import { SkeletonBlock } from '../../components/SkeletonLoader';
import { theme } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { buscarFluxogramaCursoApi } from '../../services/api';
import {
  buscarContextoAcademicoApi,
  type ContextoAcademico,
} from '../../services/auth';
import type { NivelEnsino } from '../../utils/nivelEnsino';
import { sombra } from '../materia/estilos';
import {
  CabecalhoCurso,
  DepartamentosMatrizSection,
  EstantesSemestresSection,
  FluxogramaPreviewSection,
  ProgressoPrazosSection,
  RitmoSemestreSection,
} from './sections';

export interface CursoScreenProps {
  cursoCodigo: string;
  cursoNomeInicial?: string;
  onVoltarCatalogo: () => void;
  onVoltarHome: () => void;
  onSelectMateria: (codigo: string, nivel?: NivelEnsino) => void;
  onNavigateGrade?: () => void;
  onNavigateComoFunciona?: () => void;
  onNavigateComoAjudar?: () => void;
  onNavigateLogin?: () => void;
  onNavigateCadastro?: () => void;
}

export function CursoScreen({
  cursoCodigo,
  cursoNomeInicial,
  onVoltarCatalogo,
  onVoltarHome,
  onSelectMateria,
  onNavigateGrade,
  onNavigateComoFunciona,
  onNavigateComoAjudar,
  onNavigateLogin,
  onNavigateCadastro,
}: CursoScreenProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 1024;
  const scrollRef = useRef<ScrollView>(null);

  const { autenticado, token, usuario, atualizarPerfil } = useAuth();
  const [retryKey, setRetryKey] = useState(0);
  const [contextoAluno, setContextoAluno] = useState<ContextoAcademico | null>(null);
  const [salvandoCurso, setSalvandoCurso] = useState(false);
  const [modalFluxoAberto, setModalFluxoAberto] = useState(false);
  const [modalAba, setModalAba] = useState<'obrigatorias' | 'optativas'>('obrigatorias');
  const [modalModoVis, setModalModoVis] = useState<'colunas' | 'fluxo'>('fluxo');
  const [semestreAlvo, setSemestreAlvo] = useState<{ numero: number; seq: number } | null>(null);

  const {
    dados: fluxo,
    carregando,
    erro,
  } = useConsulta(
    (sinal) =>
      buscarFluxogramaCursoApi(
        { codigo: cursoCodigo, nome: cursoNomeInicial },
        sinal,
      ),
    [cursoCodigo, cursoNomeInicial, retryKey],
  );

  // Rola para o topo quando trocar de curso
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [cursoCodigo]);

  // Busca contexto acadêmico do usuário logado para progresso nas matérias
  useEffect(() => {
    if (!autenticado || !token) return;
    const controller = new AbortController();
    let ativo = true;

    buscarContextoAcademicoApi(token, controller.signal)
      .then((ctx) => {
        if (ativo) setContextoAluno(ctx);
      })
      .catch(() => {
        // Silencioso: página continua utilizável sem contexto pessoal
      });

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [autenticado, token, cursoCodigo]);

  // Fecha o modal de fluxograma com ESC no web
  useEffect(() => {
    if (!modalFluxoAberto || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalFluxoAberto(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalFluxoAberto]);

  const contextoEfetivo = autenticado ? contextoAluno : null;

  const dadosContexto = useMemo(
    () => construirDadosContextoFluxo(contextoEfetivo),
    [contextoEfetivo],
  );

  const progresso = useMemo(
    () =>
      fluxo
        ? calcularProgressoFluxo(fluxo, dadosContexto)
        : {
            obrigFeitas: 0,
            obrigTotal: 0,
            optFeitas: 0,
            optTotal: 0,
            creditosObrigFeitos: 0,
            creditosObrigMeta: 0,
            creditosOptFeitos: 0,
            creditosOptMeta: 0,
            percentualObrig: 0,
          },
    [fluxo, dadosContexto],
  );

  const ehCursoDoUsuario = useMemo(() => {
    if (!autenticado || !fluxo) return false;
    const codUsuario = (usuario?.curso_codigo || contextoEfetivo?.curso_codigo || '').trim().toUpperCase();
    const codCurso = (fluxo.curso.codigo || '').trim().toUpperCase();
    if (codUsuario && codCurso && codUsuario === codCurso) return true;
    const nomeUsuario = (usuario?.curso_nome || contextoEfetivo?.curso_nome || '').trim().toLowerCase();
    const nomeCurso = (fluxo.curso.nome || '').trim().toLowerCase();
    return Boolean(nomeUsuario && nomeCurso && nomeUsuario === nomeCurso);
  }, [autenticado, fluxo, usuario, contextoEfetivo]);

  const handleDefinirMeuCurso = useCallback(async () => {
    if (!autenticado || !fluxo || salvandoCurso) return;
    setSalvandoCurso(true);
    try {
      await atualizarPerfil({
        curso_codigo: fluxo.curso.codigo,
        curso_nome: fluxo.curso.nome,
      });
    } catch {
      // erro tratado pelo serviço de auth
    } finally {
      setSalvandoCurso(false);
    }
  }, [autenticado, fluxo, salvandoCurso, atualizarPerfil]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <CartoonAnimationStyles />

      {/* Navbar fixa fora do ScrollView */}
      <View style={styles.navbarWrap}>
        <Navbar
          onPressLogo={onVoltarHome}
          onPressExplore={onVoltarHome}
          onPressCatalog={onVoltarCatalogo}
          onPressSchedule={onNavigateGrade}
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={onNavigateComoAjudar}
          onPressLogin={onNavigateLogin}
          onPressRegister={onNavigateCadastro}
        />
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {carregando && !fluxo ? (
          <View style={[styles.estadoContainer, isMobile && styles.estadoContainerMobile]}>
            <SkeletonBlock height={170} borderRadius={4} />
            <SkeletonBlock height={140} borderRadius={4} />
            <SkeletonBlock height={220} borderRadius={4} />
            <SkeletonBlock height={260} borderRadius={4} />
          </View>
        ) : erro && !fluxo ? (
          <View style={[styles.estadoContainer, isMobile && styles.estadoContainerMobile]}>
            <View style={styles.feedbackCard}>
              <AlertCircle size={32} color={theme.colors.danger} strokeWidth={2.4} />
              <Text style={styles.feedbackTitle}>Não foi possível carregar o curso</Text>
              <Text style={styles.feedbackDesc}>{erro}</Text>
              <View style={styles.feedbackActions}>
                <CartoonButton
                  variant="primary"
                  size="md"
                  leftIcon={<RefreshCw size={15} color={theme.colors.white} strokeWidth={2.6} />}
                  onPress={() => setRetryKey((k) => k + 1)}
                >
                  Tentar novamente
                </CartoonButton>
                <CartoonButton
                  variant="dark"
                  appearance="outline"
                  size="md"
                  leftIcon={<ArrowLeft size={15} color={theme.colors.dark} strokeWidth={2.6} />}
                  onPress={onVoltarCatalogo}
                >
                  Voltar ao catálogo
                </CartoonButton>
              </View>
            </View>
          </View>
        ) : !fluxo ? (
          <View style={[styles.estadoContainer, isMobile && styles.estadoContainerMobile]}>
            <View style={styles.feedbackCard}>
              <Text style={styles.feedbackTitle}>Curso não encontrado</Text>
              <Text style={styles.feedbackDesc}>
                Não localizamos a matriz curricular para o código {cursoCodigo}.
              </Text>
              <CartoonButton
                variant="dark"
                size="md"
                leftIcon={<ArrowLeft size={15} color={theme.colors.white} strokeWidth={2.6} />}
                onPress={onVoltarCatalogo}
              >
                Explorar catálogo de cursos
              </CartoonButton>
            </View>
          </View>
        ) : (
          <View style={styles.conteudo}>
            {/* Cabeçalho (#FAF9F5) */}
            <CabecalhoCurso
              curso={fluxo.curso}
              onVoltarCatalogo={onVoltarCatalogo}
              onAbrirFluxograma={() => setModalFluxoAberto(true)}
            />

            <CubeTransition
              color="#FAF9F5"
              targetBgColor="#1349EB"
              direction="down"
              flipX={false}
            />

            {/* 01 / Ritmo por semestre (#1349EB) */}
            <RitmoSemestreSection
              fluxo={fluxo}
              onAbrirFluxograma={() => setModalFluxoAberto(true)}
              onSelecionarSemestre={(numero) =>
                setSemestreAlvo((prev) => ({ numero, seq: (prev?.seq ?? 0) + 1 }))
              }
            />

            <CubeTransition
              color="#1349EB"
              targetBgColor="#FFFFFF"
              direction="down"
              flipX={true}
            />

            {/* 02 / Estantes por semestre (#FFFFFF branco) */}
            <EstantesSemestresSection
              fluxo={fluxo}
              dadosContexto={dadosContexto}
              autenticado={autenticado}
              semestreAlvo={semestreAlvo}
              onSelectMateria={onSelectMateria}
            />

            <CubeTransition
              color="#FFFFFF"
              targetBgColor={theme.colors.secondary}
              direction="down"
              flipX={false}
            />

            {/* 03 / Prazos & Progresso (verde UnBook) */}
            <ProgressoPrazosSection
              fluxo={fluxo}
              progresso={progresso}
              autenticado={autenticado}
              ehCursoDoUsuario={ehCursoDoUsuario}
              salvandoCurso={salvandoCurso}
              onDefinirMeuCurso={handleDefinirMeuCurso}
              onNavigateLogin={onNavigateLogin}
            />

            <CubeTransition
              color={theme.colors.secondary}
              targetBgColor="#FAF9F5"
              direction="down"
              flipX={true}
            />

            {/* 04 / Departamentos da Matriz (#FAF9F5) */}
            <DepartamentosMatrizSection fluxo={fluxo} />

            <CubeTransition
              color="#FAF9F5"
              targetBgColor={theme.colors.warning}
              direction="down"
              flipX={false}
            />

            {/* 05 / Preview do Fluxograma Interativo (amarelo UnBook) */}
            <FluxogramaPreviewSection
              fluxo={fluxo}
              onAbrirFluxograma={() => setModalFluxoAberto(true)}
            />

            <CubeTransition
              color={theme.colors.warning}
              targetBgColor={theme.colors.white}
              direction="down"
              flipX={true}
            />
          </View>
        )}

        <Footer
          onPressHowItWorks={onNavigateComoFunciona}
          onPressDonate={onNavigateComoAjudar}
        />
      </ScrollView>

      {/* Modal tela cheia real do Fluxograma Interativo (header único com controles) */}
      <Modal
        visible={modalFluxoAberto}
        animationType="fade"
        onRequestClose={() => setModalFluxoAberto(false)}
      >
        <SafeAreaView style={styles.modalSafeArea}>
          <View style={[styles.modalHeader, isMobile && styles.modalHeaderMobile]}>
            <View style={styles.modalHeaderEsq}>
              <View style={styles.modalTag}>
                <Text style={styles.modalTagTxt}>FLUXOGRAMA</Text>
              </View>
              <View style={styles.modalTituloWrap}>
                <Text style={styles.modalTitulo} numberOfLines={1}>
                  {fluxo?.curso.nome || cursoNomeInicial || `Matriz ${cursoCodigo}`}
                </Text>
                <Text style={styles.modalSub} numberOfLines={1}>
                  Matriz {fluxo?.curso.codigo || cursoCodigo}
                </Text>
              </View>
            </View>

            {/* Controles no header apenas no mobile/tablet (no desktop ficam no topo da lateral direita) */}
            {!isDesktop ? (
            <View style={[styles.modalControlsRow, isMobile && styles.modalControlsMobile]}>
              <View style={styles.modalAbasGroup}>
                <Pressable
                  onPress={() => setModalAba('obrigatorias')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: modalAba === 'obrigatorias' }}
                  style={[
                    styles.modalCtrlBtn,
                    modalAba === 'obrigatorias' && styles.modalCtrlBtnAtivo,
                  ]}
                >
                  <Layers
                    size={13}
                    color={modalAba === 'obrigatorias' ? theme.colors.white : theme.colors.dark}
                    strokeWidth={2.5}
                  />
                  <Text
                    style={[
                      styles.modalCtrlTxt,
                      modalAba === 'obrigatorias' && styles.modalCtrlTxtAtivo,
                    ]}
                  >
                    Obrigatórias ({progresso.obrigTotal})
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setModalAba('optativas')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: modalAba === 'optativas' }}
                  style={[
                    styles.modalCtrlBtn,
                    modalAba === 'optativas' && styles.modalCtrlBtnAtivoOpt,
                  ]}
                >
                  <Sparkles
                    size={13}
                    color={modalAba === 'optativas' ? theme.colors.white : theme.colors.dark}
                    strokeWidth={2.5}
                  />
                  <Text
                    style={[
                      styles.modalCtrlTxt,
                      modalAba === 'optativas' && styles.modalCtrlTxtAtivo,
                    ]}
                  >
                    Optativas ({progresso.optTotal})
                  </Text>
                </Pressable>
              </View>

              {modalAba === 'obrigatorias' && !isMobile ? (
                <View style={styles.modalModoGroup}>
                  <Pressable
                    onPress={() => setModalModoVis('colunas')}
                    accessibilityRole="button"
                    style={[
                      styles.modalModoBtn,
                      modalModoVis === 'colunas' && styles.modalModoBtnAtivo,
                    ]}
                  >
                    <Columns3
                      size={13}
                      color={modalModoVis === 'colunas' ? theme.colors.white : theme.colors.dark}
                      strokeWidth={2.5}
                    />
                    <Text
                      style={[
                        styles.modalCtrlTxt,
                        modalModoVis === 'colunas' && styles.modalCtrlTxtAtivo,
                      ]}
                    >
                      Colunas
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setModalModoVis('fluxo')}
                    accessibilityRole="button"
                    style={[
                      styles.modalModoBtn,
                      modalModoVis === 'fluxo' && styles.modalModoBtnAtivo,
                    ]}
                  >
                    <GitBranch
                      size={13}
                      color={modalModoVis === 'fluxo' ? theme.colors.white : theme.colors.dark}
                      strokeWidth={2.5}
                    />
                    <Text
                      style={[
                        styles.modalCtrlTxt,
                        modalModoVis === 'fluxo' && styles.modalCtrlTxtAtivo,
                      ]}
                    >
                      Fluxo
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
            ) : null}

            <View style={styles.modalHeaderDir}>
              {!isMobile ? (
                <View style={styles.escHint}>
                  <Text style={styles.escHintTxt}>ESC</Text>
                </View>
              ) : null}
              <Pressable
                onPress={() => setModalFluxoAberto(false)}
                accessibilityRole="button"
                accessibilityLabel="Fechar fluxograma"
                style={({ pressed }) => [styles.modalCloseBtn, pressed && styles.btnPress]}
              >
                <X size={16} color={theme.colors.dark} strokeWidth={2.7} />
                <Text style={styles.modalCloseTxt}>Fechar</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.modalBody}>
            {fluxo ? (
              <FluxogramaView
                modo="curso"
                fullBleed
                ocultarResumoHeader
                preencherAltura
                abaControlada={modalAba}
                onChangeAba={setModalAba}
                modoVisControlado={modalModoVis}
                onChangeModoVis={setModalModoVis}
                cursoInicialCodigo={fluxo.curso.codigo}
                cursoInicialNome={fluxo.curso.nome}
                onSelectMateria={(codigo, nivel) => {
                  setModalFluxoAberto(false);
                  onSelectMateria(codigo, nivel);
                }}
                onNavigateLogin={() => {
                  setModalFluxoAberto(false);
                  onNavigateLogin?.();
                }}
              />
            ) : null}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9F5',
    ...(Platform.OS === 'web'
      ? ({ height: '100vh', overflow: 'hidden' } as object)
      : {}),
  },
  navbarWrap: {
    width: '100%',
    zIndex: 999,
    ...(Platform.OS === 'web'
      ? ({ overflow: 'visible' } as object)
      : {}),
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    flexGrow: 1,
  },
  conteudo: {
    width: '100%',
  },
  estadoContainer: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 32,
    gap: 20,
    flexGrow: 1,
  },
  estadoContainerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  feedbackCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 32,
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    ...sombra(4),
  },
  feedbackTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  feedbackDesc: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#4B5563',
    textAlign: 'center',
    maxWidth: 460,
  },
  feedbackActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: 6,
  },
  modalSafeArea: {
    flex: 1,
    backgroundColor: '#FAF8F2',
    ...(Platform.OS === 'web'
      ? ({ height: '100vh', overflow: 'hidden' } as object)
      : {}),
  },
  modalHeader: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  modalHeaderMobile: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modalHeaderEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
    minWidth: 160,
    maxWidth: 360,
  },
  modalTag: {
    backgroundColor: '#F27121',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexShrink: 0,
  },
  modalTagTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.7,
  },
  modalTituloWrap: {
    flex: 1,
    minWidth: 0,
  },
  modalTitulo: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  modalSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  modalControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  modalControlsMobile: {
    width: '100%',
    ...(Platform.OS === 'web' ? ({ order: 3 } as object) : {}),
  },
  modalAbasGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalCtrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  modalCtrlBtnAtivo: {
    backgroundColor: theme.colors.dark,
  },
  modalCtrlBtnAtivoOpt: {
    backgroundColor: theme.colors.secondary,
  },
  modalCtrlTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  modalCtrlTxtAtivo: {
    color: theme.colors.white,
  },
  modalModoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: theme.colors.white,
  },
  modalModoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  modalModoBtnAtivo: {
    backgroundColor: theme.colors.primary,
  },
  modalHeaderDir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  escHint: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  escHintTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  modalCloseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...sombra(2),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  modalCloseTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  btnPress: {
    transform: [{ scale: 0.96 }],
  },
  modalBody: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#FAF8F2',
  },
});
