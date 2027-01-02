import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  RotateCcw,
  Search,
  Sparkles,
  UserPlus,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { CircularRevealModal } from '../../../components/CircularRevealModal';
import { curva } from '../../../constants/motion';
import { theme } from '../../../constants/theme';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import {
  buscarAutocomplete,
  type AutocompleteProfessorItem,
} from '../../../services/api';
import type { MateriaDetalhe } from '../../../types/materia';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { formatarEntradaSemestre } from '../../../utils/horario';
import { sombra } from '../estilos';
import { AvatarDocente } from './AvatarDocente';

type EtapaModal =
  | 'escolher-docente'
  | 'acao-docente-listado'
  | 'outro-buscar-docente'
  | 'outro-semestre';

interface DocenteListado {
  slug: string;
  nome: string;
  urlFoto?: string | null;
  turmas: string[];
  primeiraTurmaId: string | null;
}

const SEMESTRES_RAPIDOS = ['2026.2', '2026.1', '2025.2', '2025.1', '2024.2', '2024.1'];

function CascadeItem({
  index,
  reducedMotion,
  style,
  children,
}: {
  index: number;
  reducedMotion: boolean;
  style?: object | (object | false | null | undefined)[];
  children: React.ReactNode;
}) {
  const [anim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(1);
      return;
    }
    const task = Animated.timing(anim, {
      toValue: 1,
      duration: 240,
      delay: Math.min(index, 8) * 50,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    });
    task.start();
    return () => task.stop();
  }, [anim, index, reducedMotion]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [reducedMotion ? 0 : 14, 0],
              }),
            },
            {
              scale: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [reducedMotion ? 1 : 0.97, 1],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export interface ModalJaFizMateriaProps {
  visible: boolean;
  materia: MateriaDetalhe;
  autenticado: boolean;
  jaAvaliouMateria: boolean;
  concluidaManual: boolean;
  salvandoCursada: boolean;
  onMarcarCursadaSemDocente: () => Promise<void> | void;
  onAbrirTurmaDocente: (
    professorSlug: string,
    opts: {
      abrirAvaliacao: boolean;
      semestreInicial?: string | null;
      turmaId?: string | null;
    },
  ) => void;
  onNavigateLogin?: () => void;
  onClose: () => void;
}

export function ModalJaFizMateria({
  visible,
  materia,
  autenticado,
  jaAvaliouMateria,
  concluidaManual,
  salvandoCursada,
  onMarcarCursadaSemDocente,
  onAbrirTurmaDocente,
  onNavigateLogin,
  onClose,
}: ModalJaFizMateriaProps) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const isMobile = width < 680;
  const isTablet = width >= 560 && width < 840;

  const [etapa, setEtapa] = useState<EtapaModal>('escolher-docente');
  const [stepAnim] = useState(() => new Animated.Value(1));
  const [selecaoSlug, setSelecaoSlug] = useState<string | null>(null);
  const [termoBusca, setTermoBusca] = useState('');
  const [resultadosProf, setResultadosProf] = useState<AutocompleteProfessorItem[]>([]);
  const [buscandoProf, setBuscandoProf] = useState(false);
  const [erroBuscaProf, setErroBuscaProf] = useState<string | null>(null);
  const [profExterno, setProfExterno] = useState<AutocompleteProfessorItem | null>(null);
  const [semestreOutro, setSemestreOutro] = useState('2026.2');
  const [hoverVerAval, setHoverVerAval] = useState(false);
  const [hoverFazerAval, setHoverFazerAval] = useState(false);

  const irParaEtapa = useCallback(
    (novaEtapa: EtapaModal) => {
      setEtapa(novaEtapa);
      if (reducedMotion) {
        stepAnim.setValue(1);
        return;
      }
      stepAnim.setValue(0);
      Animated.timing(stepAnim, {
        toValue: 1,
        duration: 220,
        easing: curva.saida,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    },
    [reducedMotion, stepAnim],
  );

  const docentesListados = useMemo<DocenteListado[]>(() => {
    const mapa = new Map<string, DocenteListado>();
    for (const turma of materia.turmas ?? []) {
      const lista =
        turma.professores && turma.professores.length > 0
          ? turma.professores
          : turma.professor
            ? [turma.professor]
            : [];
      for (const p of lista) {
        if (!p?.slug) continue;
        const atual = mapa.get(p.slug);
        if (atual) {
          if (!atual.turmas.includes(turma.codigo_turma)) {
            atual.turmas.push(turma.codigo_turma);
          }
          if (!atual.urlFoto && p.url_foto) atual.urlFoto = p.url_foto;
        } else {
          mapa.set(p.slug, {
            slug: p.slug,
            nome: formatarNomeProfessor(p.nome_completo),
            urlFoto: p.url_foto,
            turmas: [turma.codigo_turma],
            primeiraTurmaId: turma.id,
          });
        }
      }
    }
    return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome));
  }, [materia.turmas]);

  const docenteSelecionado = useMemo(
    () =>
      selecaoSlug
        ? docentesListados.find((d) => d.slug === selecaoSlug) ?? null
        : null,
    [docentesListados, selecaoSlug],
  );

  const limparEstado = () => {
    setEtapa('escolher-docente');
    stepAnim.setValue(1);
    setSelecaoSlug(null);
    setTermoBusca('');
    setResultadosProf([]);
    setBuscandoProf(false);
    setErroBuscaProf(null);
    setProfExterno(null);
    setSemestreOutro('2026.2');
    setHoverVerAval(false);
    setHoverFazerAval(false);
  };

  const fechar = () => {
    limparEstado();
    onClose();
  };

  useEffect(() => {
    if (!visible || etapa !== 'outro-buscar-docente') return;
    const limpo = termoBusca.trim();
    if (limpo.length < 2) {
      return;
    }

    const controller = new AbortController();
    let ativo = true;
    const timer = setTimeout(() => {
      if (!ativo) return;
      setBuscandoProf(true);
      setErroBuscaProf(null);
      buscarAutocomplete<AutocompleteProfessorItem>(
        { termo: limpo, tipo: 'docentes', limit: 6 },
        controller.signal,
      )
        .then((res) => {
          if (!ativo) return;
          setResultadosProf(res.items ?? []);
          setBuscandoProf(false);
        })
        .catch((err) => {
          if (!ativo || controller.signal.aborted) return;
          setErroBuscaProf(
            err instanceof Error ? err.message : 'Erro ao buscar docentes.',
          );
          setBuscandoProf(false);
        });
    }, 240);

    return () => {
      ativo = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, etapa, termoBusca]);

  const resultadosVisiveis = termoBusca.trim().length >= 2 ? resultadosProf : [];
  const nomeMateria = formatarNomeProfessor(materia.nome);

  const handleMarcarSemDocente = () => {
    if (!autenticado) {
      fechar();
      onNavigateLogin?.();
      return;
    }
    void onMarcarCursadaSemDocente();
  };

  const handleAbrirAvaliacao = (
    profSlug: string,
    abrirAvaliacao: boolean,
    semestreInicial?: string | null,
    turmaId?: string | null,
  ) => {
    if (abrirAvaliacao && !autenticado) {
      fechar();
      onNavigateLogin?.();
      return;
    }
    limparEstado();
    onAbrirTurmaDocente(profSlug, {
      abrirAvaliacao,
      semestreInicial: semestreInicial ?? null,
      turmaId: turmaId ?? null,
    });
  };

  return (
    <CircularRevealModal
      visible={visible}
      color={theme.colors.secondary}
      patternColor="#006840"
      contentAnimation="fade"
      contentMaxWidth={960}
      headerLabel="HISTÓRICO DA DISCIPLINA"
      onClose={fechar}
    >
      <Animated.View
        style={[
          styles.canvas,
          {
            opacity: stepAnim,
            transform: [
              {
                scale: stepAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [reducedMotion ? 1 : 0.985, 1],
                }),
              },
            ],
          },
        ]}
      >
        {/* ETAPA 1: Lista 3 colunas + Outro professor centralizado */}
        {etapa === 'escolher-docente' ? (
          <View key="step-1" style={styles.stepWrap}>
            <View style={styles.headerCenter}>
              <View style={styles.pillsRow}>
                <View style={styles.codigoPill}>
                  <Text style={styles.codigoTxt}>{materia.codigo_materia}</Text>
                </View>
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillTxt}>JÁ FIZ ESTA MATÉRIA</Text>
                </View>
              </View>
              <Text style={[styles.heroTitle, isMobile && styles.heroTitleMobile]}>
                Com quem você cursou {nomeMateria}?
              </Text>
              <Text style={styles.heroSub}>
                Escolha o docente abaixo para ver relatos da turma ou registrar sua avaliação.
              </Text>
            </View>

            <View style={styles.docentesFlexGrid}>
              {docentesListados.map((doc, idx) => (
                <CascadeItem
                  key={doc.slug}
                  index={idx}
                  reducedMotion={reducedMotion}
                  style={[
                    styles.docenteGridItem,
                    isTablet && styles.docenteGridItemTablet,
                    isMobile && styles.docenteGridItemMobile,
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      setSelecaoSlug(doc.slug);
                      irParaEtapa('acao-docente-listado');
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.docenteCard,
                      pressed && styles.pressScale,
                    ]}
                  >
                    <AvatarDocente
                      nome={doc.nome}
                      urlFoto={doc.urlFoto}
                      tamanho={56}
                      corBorda={theme.colors.dark}
                      espessuraBorda={2}
                    />
                    <View style={styles.docenteInfo}>
                      <Text style={styles.docenteNome} numberOfLines={2}>
                        {doc.nome}
                      </Text>
                      <Text style={styles.docenteMeta} numberOfLines={1}>
                        {doc.turmas.length === 1
                          ? `Turma ${doc.turmas[0]}`
                          : `Turmas ${doc.turmas.slice(0, 3).join(', ')}${doc.turmas.length > 3 ? '…' : ''}`}
                      </Text>
                    </View>
                    <ArrowRight size={18} color={theme.colors.dark} strokeWidth={2.5} />
                  </Pressable>
                </CascadeItem>
              ))}

              <CascadeItem
                index={docentesListados.length}
                reducedMotion={reducedMotion}
                style={[
                  styles.docenteGridItem,
                  isTablet && styles.docenteGridItemTablet,
                  isMobile && styles.docenteGridItemMobile,
                ]}
              >
                <Pressable
                  onPress={() => {
                    setSelecaoSlug(null);
                    irParaEtapa('outro-buscar-docente');
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.docenteCard,
                    pressed && styles.pressScale,
                  ]}
                >
                  <View style={styles.outroIconBox}>
                    <UserPlus size={22} color={theme.colors.dark} strokeWidth={2.4} />
                  </View>
                  <View style={styles.docenteInfo}>
                    <Text style={styles.docenteNome}>
                      Outro professor (não está na lista)
                    </Text>
                    <Text style={styles.docenteMeta}>
                      Pesquisar docente ou só marcar como cursada
                    </Text>
                  </View>
                  <ArrowRight size={18} color={theme.colors.dark} strokeWidth={2.5} />
                </Pressable>
              </CascadeItem>
            </View>

            {autenticado && !jaAvaliouMateria && !concluidaManual ? (
              <View style={styles.quickMarkFooter}>
                <Pressable
                  disabled={salvandoCursada}
                  onPress={handleMarcarSemDocente}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.quickMarkLink,
                    pressed && styles.pressScale,
                  ]}
                >
                  {salvandoCursada ? (
                    <ActivityIndicator size="small" color={theme.colors.white} />
                  ) : (
                    <Text style={styles.quickMarkTxt}>
                      Só marcar como cursada sem escolher docente
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* ETAPA 2A: Docente listado -> Banner escuro igual à página de turmas do docente */}
        {etapa === 'acao-docente-listado' && docenteSelecionado ? (
          <View key={`step-2a-${docenteSelecionado.slug}`} style={styles.stepWrap}>
            <View style={styles.headerCenter}>
              <View style={styles.pillsRow}>
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillTxt}>{materia.codigo_materia}</Text>
                </View>
                <View style={styles.codigoPill}>
                  <Text style={styles.codigoTxt}>DOCENTE SELECIONADO</Text>
                </View>
              </View>
              <Text style={[styles.heroTitle, isMobile && styles.heroTitleMobile]}>
                O que você quer fazer agora?
              </Text>
            </View>

            <CascadeItem index={0} reducedMotion={reducedMotion}>
              <Pressable
                onPress={() => irParaEtapa('escolher-docente')}
                accessibilityRole="button"
                accessibilityLabel="Voltar para trocar o docente"
                style={({ pressed }) => [
                  styles.docenteBannerEscuro,
                  isMobile && styles.docenteBannerEscuroMobile,
                  pressed && styles.docenteBannerEscuroPressed,
                ]}
              >
                <View style={[styles.docenteBannerLeft, isMobile && styles.docenteBannerLeftMobile]}>
                  <View style={styles.docenteBannerBackBox}>
                    <ArrowLeft size={16} color={theme.colors.dark} strokeWidth={2.6} />
                  </View>
                  <AvatarDocente
                    nome={docenteSelecionado.nome}
                    urlFoto={docenteSelecionado.urlFoto}
                    tamanho={42}
                    corBorda={theme.colors.white}
                    espessuraBorda={2}
                  />
                  <View style={styles.docenteBannerTextos}>
                    <Text style={styles.docenteBannerLabel}>DOCENTE • TROCAR DOCENTE</Text>
                    <Text style={styles.docenteBannerNome} numberOfLines={1}>
                      {docenteSelecionado.nome}
                    </Text>
                  </View>
                </View>
                <View style={[styles.docenteBannerRight, isMobile && styles.docenteBannerRightMobile]}>
                  <Text style={styles.docenteBannerCount}>
                    {docenteSelecionado.turmas.length}{' '}
                    {docenteSelecionado.turmas.length === 1
                      ? 'TURMA OFERTADA'
                      : 'TURMAS OFERTADAS'}
                  </Text>
                  {docenteSelecionado.turmas.length > 0 ? (
                    <Text style={styles.docenteBannerTurmas}>
                      {docenteSelecionado.turmas.slice(0, 4).join(' • ')}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            </CascadeItem>

            <View style={[styles.choicesRow, isMobile && styles.choicesRowMobile]}>
              <CascadeItem
                index={1}
                reducedMotion={reducedMotion}
                style={isMobile ? styles.choiceFullMobile : styles.choiceFlex}
              >
                <Pressable
                  onPress={() =>
                    handleAbrirAvaliacao(
                      docenteSelecionado.slug,
                      false,
                      null,
                      docenteSelecionado.primeiraTurmaId,
                    )
                  }
                  onHoverIn={() => setHoverVerAval(true)}
                  onHoverOut={() => setHoverVerAval(false)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.bigChoiceBtn,
                    !isMobile && styles.bigChoiceBtnDesktop,
                    isMobile && styles.bigChoiceBtnMobile,
                    styles.bigChoiceWhite,
                    hoverVerAval && styles.bigChoiceHover,
                    pressed && styles.bigChoicePressed,
                  ]}
                >
                  <View style={styles.choiceTopRow}>
                    <View style={[styles.choiceIconBox, styles.choiceIconCream]}>
                      <Eye size={21} color={theme.colors.dark} strokeWidth={2.5} />
                    </View>
                    <ArrowRight size={21} color={theme.colors.dark} strokeWidth={2.6} />
                  </View>
                  <View style={styles.choiceTextBlock}>
                    <Text style={[styles.choiceTitle, styles.choiceTitleDark]}>
                      Ver avaliações e turmas
                    </Text>
                    <Text style={[styles.choiceSubtitle, styles.choiceSubtitleDark]}>
                      Avaliações gerais e horários com {docenteSelecionado.nome} para montar sua grade
                    </Text>
                  </View>
                </Pressable>
              </CascadeItem>

              <CascadeItem
                index={2}
                reducedMotion={reducedMotion}
                style={isMobile ? styles.choiceFullMobile : styles.choiceFlex}
              >
                <Pressable
                  onPress={() =>
                    handleAbrirAvaliacao(
                      docenteSelecionado.slug,
                      true,
                      null,
                      docenteSelecionado.primeiraTurmaId,
                    )
                  }
                  onHoverIn={() => setHoverFazerAval(true)}
                  onHoverOut={() => setHoverFazerAval(false)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.bigChoiceBtn,
                    !isMobile && styles.bigChoiceBtnDesktop,
                    isMobile && styles.bigChoiceBtnMobile,
                    styles.bigChoiceDark,
                    hoverFazerAval && styles.bigChoiceHover,
                    pressed && styles.bigChoicePressed,
                  ]}
                >
                  <View style={styles.choiceTopRow}>
                    <View style={[styles.choiceIconBox, styles.choiceIconYellow]}>
                      {jaAvaliouMateria ? (
                        <RotateCcw size={20} color={theme.colors.dark} strokeWidth={2.5} />
                      ) : (
                        <Sparkles size={20} color={theme.colors.dark} strokeWidth={2.4} />
                      )}
                    </View>
                    <View style={styles.choiceRightMeta}>
                      <View style={styles.recomendadoPill}>
                        <Text style={styles.recomendadoTxt}>RECOMENDADO</Text>
                      </View>
                      <ArrowRight size={21} color={theme.colors.white} strokeWidth={2.6} />
                    </View>
                  </View>
                  <View style={styles.choiceTextBlock}>
                    <Text style={styles.choiceTitle}>
                      {jaAvaliouMateria ? 'Refazer avaliação agora' : 'Fazer uma avaliação agora'}
                    </Text>
                    <Text style={styles.choiceSubtitle}>
                      Conte se passou ou reprovou e ganhe +10 U$
                    </Text>
                  </View>
                </Pressable>
              </CascadeItem>
            </View>
          </View>
        ) : null}

        {/* ETAPA 2B-1: Somente input de busca + resultados com FOTO no fundo verde */}
        {etapa === 'outro-buscar-docente' ? (
          <View key="step-2b-search" style={styles.stepWrap}>
            <View style={styles.backRow}>
              <Pressable
                onPress={() => irParaEtapa('escolher-docente')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.backBtn, pressed && styles.pressScale]}
              >
                <ArrowLeft size={15} color={theme.colors.dark} strokeWidth={2.6} />
                <Text style={styles.backBtnTxt}>Voltar para a lista</Text>
              </Pressable>
            </View>

            <View style={styles.headerCenter}>
              <View style={styles.pillsRow}>
                <View style={styles.codigoPill}>
                  <Text style={styles.codigoTxt}>{materia.codigo_materia}</Text>
                </View>
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillTxt}>PASSO 1 DE 2 • DOCENTE</Text>
                </View>
              </View>
              <Text style={[styles.heroTitle, isMobile && styles.heroTitleMobile]}>
                Pesquise quem deu a aula
              </Text>
              <Text style={styles.heroSub}>
                Digite parte do nome — a foto ajuda a reconhecer o professor.
              </Text>
            </View>

            <View style={styles.soloSearchWrap}>
              <View style={styles.soloSearchInputBox}>
                <Search size={20} color="#4B5563" strokeWidth={2.5} />
                <TextInput
                  value={termoBusca}
                  onChangeText={setTermoBusca}
                  placeholder="Ex.: Carla, Alberto, Silva..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.soloSearchInput}
                  autoCorrect={false}
                  autoFocus
                />
                {buscandoProf ? (
                  <ActivityIndicator size="small" color={theme.colors.secondary} />
                ) : null}
              </View>

              {erroBuscaProf ? (
                <Text style={styles.erroTxtLight}>{erroBuscaProf}</Text>
              ) : null}

              {termoBusca.trim().length >= 2 &&
              !buscandoProf &&
              resultadosVisiveis.length === 0 &&
              !erroBuscaProf ? (
                <Text style={styles.vazioBuscaTxtLight}>
                  Nenhum docente encontrado para “{termoBusca.trim()}”. Você pode marcar como cursada sem docente abaixo.
                </Text>
              ) : null}
            </View>

            {resultadosVisiveis.length > 0 ? (
              <View style={styles.docentesFlexGrid}>
                {resultadosVisiveis.map((prof, idx) => {
                  const nomeProf = formatarNomeProfessor(prof.nome_completo);
                  return (
                    <CascadeItem
                      key={prof.id}
                      index={idx}
                      reducedMotion={reducedMotion}
                      style={[
                        styles.searchResultItem,
                        isMobile && styles.docenteGridItemMobile,
                      ]}
                    >
                      <Pressable
                        onPress={() => {
                          setProfExterno(prof);
                          irParaEtapa('outro-semestre');
                        }}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.docenteCard,
                          pressed && styles.pressScale,
                        ]}
                      >
                        <AvatarDocente
                          nome={nomeProf}
                          urlFoto={prof.url_foto}
                          tamanho={52}
                          corBorda={theme.colors.dark}
                          espessuraBorda={2}
                        />
                        <View style={styles.docenteInfo}>
                          <Text style={styles.docenteNome} numberOfLines={2}>
                            {nomeProf}
                          </Text>
                          {prof.departamento?.codigo ? (
                            <Text style={styles.docenteDeptoBadge}>
                              {prof.departamento.codigo}
                            </Text>
                          ) : (
                            <Text style={styles.docenteMeta}>Docente UnB</Text>
                          )}
                        </View>
                        <ArrowRight size={18} color={theme.colors.dark} strokeWidth={2.5} />
                      </Pressable>
                    </CascadeItem>
                  );
                })}
              </View>
            ) : null}

            <View style={[styles.semDocenteBox, isMobile && styles.semDocenteBoxMobile]}>
              <View style={styles.semDocenteTextos}>
                <Text style={styles.semDocenteTitle}>
                  Prefere não procurar o docente agora?
                </Text>
                <Text style={styles.semDocenteSub}>
                  Marque a matéria como cursada para liberar os avisos de pré-requisitos.
                </Text>
              </View>
              <CartoonButton
                variant={concluidaManual ? 'white' : 'warning'}
                size="sm"
                loading={salvandoCursada}
                disabled={concluidaManual}
                leftIcon={
                  concluidaManual ? (
                    <CheckCircle2 size={14} color="#065F46" strokeWidth={2.5} />
                  ) : (
                    <Check size={14} color={theme.colors.dark} strokeWidth={2.8} />
                  )
                }
                onPress={handleMarcarSemDocente}
                style={isMobile ? styles.btnFull : undefined}
              >
                {concluidaManual
                  ? 'Já marcada como cursada'
                  : 'Só marcar matéria como cursada'}
              </CartoonButton>
            </View>
          </View>
        ) : null}

        {/* ETAPA 2B-2: Semestre depois de escolher o docente */}
        {etapa === 'outro-semestre' && profExterno ? (
          <View key={`step-2b-sem-${profExterno.id}`} style={styles.stepWrap}>
            <View style={styles.headerCenter}>
              <View style={styles.pillsRow}>
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillTxt}>{materia.codigo_materia}</Text>
                </View>
                <View style={styles.codigoPill}>
                  <Text style={styles.codigoTxt}>PASSO 2 DE 2 • SEMESTRE</Text>
                </View>
              </View>
              <Text style={[styles.heroTitle, isMobile && styles.heroTitleMobile]}>
                Em qual semestre você cursou?
              </Text>
            </View>

            <CascadeItem index={0} reducedMotion={reducedMotion}>
              <Pressable
                onPress={() => irParaEtapa('outro-buscar-docente')}
                accessibilityRole="button"
                accessibilityLabel="Voltar para trocar o docente"
                style={({ pressed }) => [
                  styles.docenteBannerEscuro,
                  isMobile && styles.docenteBannerEscuroMobile,
                  pressed && styles.docenteBannerEscuroPressed,
                ]}
              >
                <View style={[styles.docenteBannerLeft, isMobile && styles.docenteBannerLeftMobile]}>
                  <View style={styles.docenteBannerBackBox}>
                    <ArrowLeft size={16} color={theme.colors.dark} strokeWidth={2.6} />
                  </View>
                  <AvatarDocente
                    nome={formatarNomeProfessor(profExterno.nome_completo)}
                    urlFoto={profExterno.url_foto}
                    tamanho={42}
                    corBorda={theme.colors.white}
                    espessuraBorda={2}
                  />
                  <View style={styles.docenteBannerTextos}>
                    <Text style={styles.docenteBannerLabel}>DOCENTE • TROCAR DOCENTE</Text>
                    <Text style={styles.docenteBannerNome} numberOfLines={1}>
                      {formatarNomeProfessor(profExterno.nome_completo)}
                    </Text>
                  </View>
                </View>
                {profExterno.departamento?.codigo ? (
                  <View style={[styles.docenteBannerRight, isMobile && styles.docenteBannerRightMobile]}>
                    <Text style={styles.docenteBannerCount}>
                      {profExterno.departamento.codigo}
                    </Text>
                    <Text style={styles.docenteBannerTurmas}>DEPARTAMENTO</Text>
                  </View>
                ) : null}
              </Pressable>
            </CascadeItem>

            <View style={styles.semestresGrid}>
              {SEMESTRES_RAPIDOS.map((sem, idx) => {
                const ativo = semestreOutro === sem;
                return (
                  <CascadeItem key={sem} index={idx + 1} reducedMotion={reducedMotion}>
                    <Pressable
                      onPress={() => setSemestreOutro(sem)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: ativo }}
                      style={({ pressed }) => [
                        styles.semestreChipLarge,
                        ativo && styles.semestreChipAtivo,
                        pressed && styles.pressScale,
                      ]}
                    >
                      {ativo ? (
                        <Check size={15} color={theme.colors.dark} strokeWidth={3} />
                      ) : null}
                      <Text
                        style={[
                          styles.semestreChipTxtLarge,
                          ativo && styles.semestreChipTxtAtivo,
                        ]}
                      >
                        {sem}
                      </Text>
                    </Pressable>
                  </CascadeItem>
                );
              })}
            </View>

            <View style={styles.semestreCustomWrap}>
              <TextInput
                value={semestreOutro}
                onChangeText={(txt) => setSemestreOutro(formatarEntradaSemestre(txt))}
                placeholder="Ou digite outro semestre (ex.: 2023.2)"
                placeholderTextColor="#9CA3AF"
                style={styles.semestreInputLarge}
                maxLength={6}
              />
            </View>

            <View style={[styles.choicesRow, isMobile && styles.choicesRowMobile]}>
              <CascadeItem
                index={7}
                reducedMotion={reducedMotion}
                style={isMobile ? styles.choiceFullMobile : styles.choiceFlex}
              >
                <CartoonButton
                  variant="white"
                  size="lg"
                  fullWidth
                  leftIcon={<Eye size={17} color={theme.colors.dark} strokeWidth={2.4} />}
                  onPress={() =>
                    handleAbrirAvaliacao(
                      profExterno.slug,
                      false,
                      semestreOutro.trim() || null,
                    )
                  }
                >
                  Ver avaliações
                </CartoonButton>
              </CascadeItem>

              <CascadeItem
                index={8}
                reducedMotion={reducedMotion}
                style={isMobile ? styles.choiceFullMobile : styles.choiceFlex}
              >
                <CartoonButton
                  variant="dark"
                  size="lg"
                  fullWidth
                  showSlideArrow
                  onPress={() =>
                    handleAbrirAvaliacao(
                      profExterno.slug,
                      true,
                      semestreOutro.trim() || null,
                    )
                  }
                >
                  {jaAvaliouMateria ? 'Refazer avaliação' : 'Avaliar este docente'}
                </CartoonButton>
              </CascadeItem>
            </View>
          </View>
        ) : null}
      </Animated.View>
    </CircularRevealModal>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: '100%',
  },
  stepWrap: {
    width: '100%',
    gap: 20,
  },
  headerCenter: {
    alignItems: 'center',
    gap: 10,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  codigoPill: {
    backgroundColor: theme.colors.dark,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 3,
  },
  codigoTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  metaPill: {
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 3,
  },
  metaPillTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.white,
    textAlign: 'center',
    lineHeight: 36,
    maxWidth: 740,
  },
  heroTitleMobile: {
    fontSize: 22,
    lineHeight: 28,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 620,
  },
  docentesFlexGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
  },
  docenteGridItem: {
    width: '31.5%',
    minWidth: 260,
    maxWidth: 304,
  },
  docenteGridItemTablet: {
    width: '48%',
    minWidth: 240,
    maxWidth: 340,
  },
  docenteGridItemMobile: {
    width: '100%',
    minWidth: 0,
    maxWidth: undefined,
  },
  searchResultItem: {
    width: '48%',
    minWidth: 250,
    maxWidth: 390,
  },
  docenteBannerEscuro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    backgroundColor: 'rgba(6, 56, 36, 0.72)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'background-color 0.15s ease' } as object)
      : {}),
  },
  docenteBannerEscuroPressed: {
    backgroundColor: 'rgba(6, 56, 36, 0.9)',
  },
  docenteBannerEscuroMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  docenteBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
    minWidth: 0,
  },
  docenteBannerLeftMobile: {
    flex: 1,
    width: '100%',
  },
  docenteBannerBackBox: {
    width: 34,
    height: 34,
    borderRadius: 4,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  docenteBannerTextos: {
    flexShrink: 1,
    minWidth: 0,
  },
  docenteBannerLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#A7F3D0',
    letterSpacing: 0.5,
  },
  docenteBannerNome: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.white,
  },
  docenteBannerRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  docenteBannerRightMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.16)',
  },
  docenteBannerCount: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  docenteBannerTurmas: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A7F3D0',
  },
  docenteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 16,
    minHeight: 88,
    ...sombra(3),
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, background-color, border-color, box-shadow',
          transitionDuration: '160ms',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        } as object)
      : {}),
  },
  outroIconBox: {
    width: 56,
    height: 56,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  docenteInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  docenteNome: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 20,
  },
  docenteMeta: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  docenteDeptoBadge: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '900',
    color: '#065F46',
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    marginTop: 2,
  },
  quickMarkFooter: {
    width: '100%',
    alignItems: 'center',
    marginTop: 2,
  },
  quickMarkLink: {
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  quickMarkTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.white,
    textDecorationLine: 'underline',
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 11,
    paddingVertical: 6,
    ...sombra(2),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  backBtnTxt: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  choicesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
    marginTop: 4,
  },
  choicesRowMobile: {
    flexDirection: 'column',
    gap: 12,
  },
  choiceFlex: {
    flex: 1,
  },
  choiceFullMobile: {
    width: '100%',
  },
  bigChoiceBtn: {
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 22,
    gap: 18,
    justifyContent: 'space-between',
    ...sombra(5),
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, box-shadow',
          transitionDuration: '160ms',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        } as object)
      : {}),
  },
  bigChoiceBtnDesktop: {
    flex: 1,
  },
  bigChoiceBtnMobile: {
    width: '100%',
    padding: 16,
    gap: 12,
  },
  bigChoiceWhite: {
    backgroundColor: theme.colors.white,
  },
  bigChoiceDark: {
    backgroundColor: theme.colors.dark,
  },
  bigChoiceHover: {
    transform: [{ translateY: -3 }],
    ...sombra(7),
  },
  bigChoicePressed: {
    transform: [{ translateY: 2 }],
    ...sombra(2),
  },
  choiceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  choiceIconBox: {
    width: 44,
    height: 44,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceIconCream: {
    backgroundColor: theme.colors.cream,
  },
  choiceIconYellow: {
    backgroundColor: theme.colors.warning,
  },
  choiceRightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recomendadoPill: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  recomendadoTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  choiceTextBlock: {
    gap: 5,
  },
  choiceTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: theme.colors.white,
  },
  choiceTitleDark: {
    color: theme.colors.dark,
  },
  choiceSubtitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 19,
  },
  choiceSubtitleDark: {
    color: '#4B5563',
  },
  soloSearchWrap: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 10,
  },
  soloSearchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 56,
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingHorizontal: 16,
    ...sombra(4),
  },
  soloSearchInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  erroTxtLight: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FEE2E2',
    textAlign: 'center',
  },
  vazioBuscaTxtLight: {
    fontSize: 13.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
  },
  semestresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    maxWidth: 620,
    alignSelf: 'center',
  },
  semestreChipLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 11,
    ...sombra(3),
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, background-color',
          transitionDuration: '150ms',
        } as object)
      : {}),
  },
  semestreChipAtivo: {
    backgroundColor: theme.colors.warning,
    transform: [{ translateY: -2 }],
    ...sombra(4),
  },
  semestreChipTxtLarge: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  semestreChipTxtAtivo: {
    fontWeight: '900',
  },
  semestreCustomWrap: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
  },
  semestreInputLarge: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
    ...sombra(3),
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  semDocenteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  semDocenteBoxMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  semDocenteTextos: {
    flex: 1,
    gap: 2,
  },
  semDocenteTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  semDocenteSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.88)',
  },
  btnFull: {
    width: '100%',
  },
  pressScale: {
    transform: [{ scale: 0.96 }],
  },
});
