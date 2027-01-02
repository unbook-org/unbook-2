import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight, User } from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { CircularRevealModal } from '../../../components/CircularRevealModal';
import { SkeletonBlock } from '../../../components/SkeletonLoader';
import { SwipeSnapCarousel } from '../../../components/SwipeSnapCarousel';
import { theme } from '../../../constants/theme';
import { getProfessor } from '../../../services/api';
import type { Turma } from '../../../types/materia';
import type { ProfessorProfile } from '../../../types/professor';
import {
  ehFotoDocenteValida,
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
  obterIniciaisDocente,
} from '../../../utils/formatadorTexto';
import { estruturarHorario, semestreAtual } from '../../../utils/horario';
import { coresMateria, LARGURA_MAXIMA, sombra } from '../estilos';
import { detectarTurno, ESTILOS_TURNO, type TurnoGrupo } from '../turnos';
import { AvatarDocente } from './AvatarDocente';
import { TituloSecao } from './TituloSecao';
import { CartaoTurma } from './TurmasSection';

const DOCENTES_POR_PAGINA = 5;
const IMG_JOHN_TRAVOLTA = require('../../../../assets/john-travolta.gif');

interface DocenteAgregado {
  slug: string;
  nome: string;
  urlFoto?: string | null;
  turmas: string[];
  turnos: TurnoGrupo[];
}

interface DocenteGrupo {
  key: string;
  membros: DocenteAgregado[];
  turmas: string[];
  turnos: TurnoGrupo[];
}

interface DocentesSectionProps {
  turmas: Turma[];
  onAcessarProfessor?: (slugProfessor: string) => void;
  onAcessarTurma?: (turma: Turma) => void;
  onSelecionarTurmasDocente?: (nomeProfessor: string) => void;
}

function formatarListaTurmas(codigos: string[]): string {
  if (codigos.length === 0) return '';
  if (codigos.length === 1) return `Turma ${codigos[0]}`;
  if (codigos.length === 2) return `Turmas ${codigos[0]} e ${codigos[1]}`;
  return `Turmas ${codigos.slice(0, -1).join(', ')} e ${codigos[codigos.length - 1]}`;
}

export function DocentesSection({
  turmas,
  onAcessarProfessor,
  onAcessarTurma,
  onSelecionarTurmasDocente,
}: DocentesSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [pagina, setPagina] = useState(0);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const [slideAnim] = useState(() => new Animated.Value(1));

  // Preview inline do docente clicado
  const [docenteSelecionadoSlug, setDocenteSelecionadoSlug] = useState<string | null>(null);
  const [docenteSelecionadoIndice, setDocenteSelecionadoIndice] = useState(0);
  const [perfisCache, setPerfisCache] = useState<Record<string, ProfessorProfile>>({});
  const [carregandoPerfil, setCarregandoPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [previewAnim] = useState(() => new Animated.Value(0));

  const semestre = useMemo(() => {
    const semestres = [...new Set(turmas.map((t) => t.semestre).filter(Boolean))].sort().reverse();
    return semestres[0] || semestreAtual();
  }, [turmas]);

  const turmasDoSemestre = useMemo(
    () => (turmas.some((t) => t.semestre === semestre) ? turmas.filter((t) => t.semestre === semestre) : turmas),
    [turmas, semestre],
  );

  const { docentes, gruposDocentes, turmasSemDocente } = useMemo(() => {
    const mapa = new Map<string, DocenteAgregado>();
    const gruposMapa = new Map<string, { slugs: string[]; turmas: string[]; turnos: TurnoGrupo[] }>();
    const semDocente: string[] = [];

    for (const turma of turmasDoSemestre) {
      const listaProfs =
        turma.professores && turma.professores.length > 0
          ? turma.professores
          : turma.professor
            ? [turma.professor]
            : [];

      const profsValidos = listaProfs.filter((p) => Boolean(p?.slug));
      if (profsValidos.length === 0) {
        semDocente.push(turma.codigo_turma);
        continue;
      }

      const turno = detectarTurno(turma.horario_bruto);
      const slugsUnicos: string[] = [];

      for (const prof of profsValidos) {
        const atual = mapa.get(prof.slug) ?? {
          slug: prof.slug,
          nome: formatarNomeProfessor(prof.nome_completo),
          urlFoto: prof.url_foto,
          turmas: [],
          turnos: [],
        };
        if (!atual.turmas.includes(turma.codigo_turma)) atual.turmas.push(turma.codigo_turma);
        if (!atual.turnos.includes(turno)) atual.turnos.push(turno);
        if (!atual.urlFoto && prof.url_foto) atual.urlFoto = prof.url_foto;
        mapa.set(prof.slug, atual);
        if (!slugsUnicos.includes(prof.slug)) slugsUnicos.push(prof.slug);
      }

      const grupoKey = [...slugsUnicos].sort().join('|');
      const grupoAtual = gruposMapa.get(grupoKey) ?? {
        slugs: slugsUnicos,
        turmas: [],
        turnos: [],
      };
      if (!grupoAtual.turmas.includes(turma.codigo_turma)) {
        grupoAtual.turmas.push(turma.codigo_turma);
      }
      if (!grupoAtual.turnos.includes(turno)) {
        grupoAtual.turnos.push(turno);
      }
      gruposMapa.set(grupoKey, grupoAtual);
    }

    const grupos: DocenteGrupo[] = [...gruposMapa.entries()]
      .map(([key, g]) => ({
        key,
        membros: g.slugs.map((s) => mapa.get(s)!).filter(Boolean),
        turmas: g.turmas,
        turnos: g.turnos,
      }))
      .sort((a, b) => b.turmas.length - a.turmas.length);

    return {
      docentes: [...mapa.values()].sort((a, b) => b.turmas.length - a.turmas.length),
      gruposDocentes: grupos,
      turmasSemDocente: semDocente,
    };
  }, [turmasDoSemestre]);

  const docentesPorPagina = isMobile ? 2 : DOCENTES_POR_PAGINA;
  const totalPaginas = Math.max(1, Math.ceil(gruposDocentes.length / docentesPorPagina));
  const paginaSegura = Math.min(pagina, totalPaginas - 1);
  const inicio = paginaSegura * docentesPorPagina;
  const docentesPagina = gruposDocentes.slice(inicio, inicio + docentesPorPagina);
  const paginasGrupos = useMemo(() => {
    const chunks: DocenteGrupo[][] = [];
    for (let i = 0; i < gruposDocentes.length; i += docentesPorPagina) {
      chunks.push(gruposDocentes.slice(i, i + docentesPorPagina));
    }
    return chunks;
  }, [gruposDocentes, docentesPorPagina]);

  const docenteSelecionado = useMemo(
    () => docentes.find((d) => d.slug === docenteSelecionadoSlug) ?? null,
    [docentes, docenteSelecionadoSlug],
  );

  const turmasDoDocenteSelecionado = useMemo(() => {
    if (!docenteSelecionado) return [];
    return turmasDoSemestre.filter((t) => {
      const lista =
        t.professores && t.professores.length > 0
          ? t.professores
          : t.professor
            ? [t.professor]
            : [];
      return lista.some((p) => p.slug === docenteSelecionado.slug);
    });
  }, [docenteSelecionado, turmasDoSemestre]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const abrirOuFecharPreview = (slug: string, indiceDocente = 0) => {
    if (docenteSelecionadoSlug === slug) {
      setDocenteSelecionadoSlug(null);
      return;
    }

    setDocenteSelecionadoIndice(indiceDocente);
    setDocenteSelecionadoSlug(slug);
    setErroPerfil(null);
    previewAnim.setValue(0);
    Animated.timing(previewAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    if (perfisCache[slug]) {
      setCarregandoPerfil(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setCarregandoPerfil(true);

    getProfessor(slug, controller.signal)
      .then((perfil) => {
        if (controller.signal.aborted) return;
        setPerfisCache((prev) => ({ ...prev, [slug]: perfil }));
        setCarregandoPerfil(false);
      })
      .catch((erro) => {
        if (controller.signal.aborted) return;
        setErroPerfil(erro instanceof Error ? erro.message : 'Não foi possível carregar os detalhes.');
        setCarregandoPerfil(false);
      });
  };

  const mudarPagina = (novaPagina: number) => {
    setDirecao(novaPagina > paginaSegura ? 1 : -1);
    slideAnim.setValue(0);
    setPagina(novaPagina);
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [direcao * 28, 0],
  });

  const previewTranslateY = previewAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <View style={styles.faixaAmarela}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <TituloSecao
          tag="04 / DOCENTES"
          corTag={theme.colors.white}
          titulo="Quem dá essa matéria?"
          subtitulo={`Conheça os docentes identificados na listagem de ${semestre}. Clique em um docente para ver o resumo aqui mesmo.`}
          centralizado
        />

        {docentes.length === 0 ? (
          <View style={styles.vazio}>
            <Image
              source={IMG_JOHN_TRAVOLTA}
              style={styles.gifTravolta}
              resizeMode="contain"
              accessibilityLabel="Nenhum docente cadastrado para esta matéria"
            />
            <Text style={styles.tituloVazio}>Cadê os professores?</Text>
            <Text style={styles.textoVazio}>
              Nenhum docente foi vinculado às turmas desta matéria no SIGAA até agora.
            </Text>
          </View>
        ) : isMobile ? (
          <>
            <SwipeSnapCarousel
              count={totalPaginas}
              activeIndex={paginaSegura}
              onIndexChange={setPagina}
              renderSlide={(pageIdx) => {
                const startIdx = pageIdx * docentesPorPagina;
                const slice = paginasGrupos[pageIdx] ?? [];
                return (
                  <View style={styles.gradeDocentesMobile}>
                    {slice.map((grupo, idx) =>
                      grupo.membros.length === 1 ? (
                        <BolaDocente
                          key={grupo.key}
                          docente={grupo.membros[0]}
                          indice={startIdx + idx}
                          selecionado={docenteSelecionadoSlug === grupo.membros[0].slug}
                          onPressPerfil={() =>
                            abrirOuFecharPreview(grupo.membros[0].slug, startIdx + idx)
                          }
                          onPressTurmas={
                            onSelecionarTurmasDocente
                              ? () => onSelecionarTurmasDocente(grupo.membros[0].nome)
                              : undefined
                          }
                        />
                      ) : (
                        <BolaGrupoDocentes
                          key={grupo.key}
                          grupo={grupo}
                          indice={startIdx + idx}
                          slugSelecionado={docenteSelecionadoSlug}
                          onPressDocente={(slug, indiceMembro) =>
                            abrirOuFecharPreview(slug, indiceMembro)
                          }
                          onPressTurmas={
                            onSelecionarTurmasDocente
                              ? () => onSelecionarTurmasDocente(grupo.membros[0].nome)
                              : undefined
                          }
                        />
                      ),
                    )}
                  </View>
                );
              }}
            />

            {totalPaginas > 1 ? (
              <View style={styles.mobileControlsRow}>
                <Pressable
                  disabled={paginaSegura === 0}
                  onPress={() => setPagina(Math.max(0, paginaSegura - 1))}
                  style={({ pressed }) => [
                    styles.botaoSeta,
                    styles.botaoSetaMobile,
                    paginaSegura === 0 && styles.botaoPaginaDesabilitado,
                    pressed && styles.botaoSetaPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Docentes anteriores"
                >
                  <ChevronLeft size={18} color={theme.colors.dark} strokeWidth={2.6} />
                </Pressable>

                <View style={styles.mobileDotsWrap}>
                  {paginasGrupos.map((_, i) => (
                    <Pressable
                      key={`doc-dot-${i}`}
                      onPress={() => setPagina(i)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ir para página ${i + 1} de ${totalPaginas}`}
                      style={[
                        styles.mobileDot,
                        i === paginaSegura && styles.mobileDotAtivo,
                      ]}
                    />
                  ))}
                  <Text style={styles.indicadorPaginaMobile}>
                    {paginaSegura + 1} / {totalPaginas}
                  </Text>
                </View>

                <Pressable
                  disabled={paginaSegura >= totalPaginas - 1}
                  onPress={() => setPagina(Math.min(totalPaginas - 1, paginaSegura + 1))}
                  style={({ pressed }) => [
                    styles.botaoSeta,
                    styles.botaoSetaMobile,
                    paginaSegura >= totalPaginas - 1 && styles.botaoPaginaDesabilitado,
                    pressed && styles.botaoSetaPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Próximos docentes"
                >
                  <ChevronRight size={18} color={theme.colors.dark} strokeWidth={2.6} />
                </Pressable>
              </View>
            ) : null}
          </>
        ) : (
          <>
            <View style={styles.carrosselLinha}>
              {totalPaginas > 1 ? (
                <Pressable
                  disabled={paginaSegura === 0}
                  onPress={() => mudarPagina(Math.max(0, paginaSegura - 1))}
                  style={({ pressed }) => [
                    styles.botaoSeta,
                    isMobile && styles.botaoSetaMobile,
                    paginaSegura === 0 && styles.botaoPaginaDesabilitado,
                    pressed && styles.botaoSetaPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Docentes anteriores"
                >
                  <ChevronLeft size={20} color={theme.colors.dark} strokeWidth={2.6} />
                </Pressable>
              ) : null}

              <Animated.View
                style={[
                  styles.gradeDocentes,
                  { opacity: slideAnim, transform: [{ translateX }] },
                ]}
              >
                {docentesPagina.map((grupo, idx) =>
                  grupo.membros.length === 1 ? (
                    <BolaDocente
                      key={grupo.key}
                      docente={grupo.membros[0]}
                      indice={inicio + idx}
                      selecionado={docenteSelecionadoSlug === grupo.membros[0].slug}
                      onPressPerfil={() => abrirOuFecharPreview(grupo.membros[0].slug, inicio + idx)}
                      onPressTurmas={
                        onSelecionarTurmasDocente
                          ? () => onSelecionarTurmasDocente(grupo.membros[0].nome)
                          : undefined
                      }
                    />
                  ) : (
                    <BolaGrupoDocentes
                      key={grupo.key}
                      grupo={grupo}
                      indice={inicio + idx}
                      slugSelecionado={docenteSelecionadoSlug}
                      onPressDocente={(slug, indiceMembro) =>
                        abrirOuFecharPreview(slug, indiceMembro)
                      }
                      onPressTurmas={
                        onSelecionarTurmasDocente
                          ? () => onSelecionarTurmasDocente(grupo.membros[0].nome)
                          : undefined
                      }
                    />
                  ),
                )}
              </Animated.View>

              {totalPaginas > 1 ? (
                <Pressable
                  disabled={paginaSegura >= totalPaginas - 1}
                  onPress={() => mudarPagina(Math.min(totalPaginas - 1, paginaSegura + 1))}
                  style={({ pressed }) => [
                    styles.botaoSeta,
                    isMobile && styles.botaoSetaMobile,
                    paginaSegura >= totalPaginas - 1 && styles.botaoPaginaDesabilitado,
                    pressed && styles.botaoSetaPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Próximos docentes"
                >
                  <ChevronRight size={20} color={theme.colors.dark} strokeWidth={2.6} />
                </Pressable>
              ) : null}
            </View>

            {totalPaginas > 1 ? (
              <Text style={styles.indicadorPagina}>
                Página {paginaSegura + 1} de {totalPaginas}
              </Text>
            ) : null}
          </>
        )}

        {turmasSemDocente.length > 0 && docentes.length > 0 ? (
          <Text style={styles.notaSemDocente}>
            {turmasSemDocente.length === 1
              ? `A Turma ${turmasSemDocente[0]} ainda está com docente a definir.`
              : `${turmasSemDocente.length} turmas ainda estão com docente a definir.`}
          </Text>
        ) : null}
      </View>

      {/* Overlay circular expansivo com transição suave */}
      <CircularRevealModal
        visible={Boolean(docenteSelecionado)}
        color={theme.colors.warning}
        patternColor="#BA8E00"
        contentAnimation="fade"
        contentMaxWidth={980}
        headerLabel="PRÉVIA DO DOCENTE"
        onClose={() => {
          setDocenteSelecionadoSlug(null);
        }}
      >
        {docenteSelecionado ? (
          <PreviewDocenteCard
            docente={docenteSelecionado}
            indice={docenteSelecionadoIndice}
            perfil={perfisCache[docenteSelecionado.slug]}
            turmasDoDocente={turmasDoDocenteSelecionado}
            carregando={carregandoPerfil && !perfisCache[docenteSelecionado.slug]}
            erro={erroPerfil}
            isMobile={isMobile}
            onFechar={() => {
              setDocenteSelecionadoSlug(null);
            }}
            onAbrirTurma={(turmaAlvo) => {
              const nomeDoc = docenteSelecionado.nome;
              setDocenteSelecionadoSlug(null);
              if (turmaAlvo && onAcessarTurma) {
                onAcessarTurma(turmaAlvo);
              } else {
                onSelecionarTurmasDocente?.(nomeDoc);
              }
            }}
            onAbrirPerfil={
              onAcessarProfessor
                ? () => {
                    const slugDoc = docenteSelecionado.slug;
                    setDocenteSelecionadoSlug(null);
                    onAcessarProfessor(slugDoc);
                  }
                : undefined
            }
          />
        ) : null}
      </CircularRevealModal>
    </View>
  );
}

function PreviewDocenteCard({
  docente,
  indice,
  perfil,
  turmasDoDocente,
  carregando,
  erro,
  isMobile,
  onFechar: _onFechar,
  onAbrirTurma,
  onAbrirPerfil,
}: {
  docente: DocenteAgregado;
  indice: number;
  perfil?: ProfessorProfile;
  turmasDoDocente: Turma[];
  carregando: boolean;
  erro: string | null;
  isMobile: boolean;
  onFechar: () => void;
  onAbrirTurma?: (turma?: Turma) => void;
  onAbrirPerfil?: () => void;
}) {
  const turnoPrincipal = docente.turnos.find((t) => t !== 'OUTRO') ?? 'OUTRO';
  const estiloTurno = ESTILOS_TURNO[turnoPrincipal];
  const corBordaTurno = turnoPrincipal === 'OUTRO' ? theme.colors.dark : estiloTurno.forte;

  const deptoNome = formatarNomeDepartamentoLimpo(perfil?.departamento?.nome);
  const resumoTexto =
    perfil?.resumo_ia?.resumo_executivo ||
    perfil?.resumo_didatica?.resumo_executivo ||
    `Docente responsável por ${formatarListaTurmas(docente.turmas)} nesta disciplina.`;

  const badges = (perfil?.resumo_ia?.badges?.length
    ? perfil.resumo_ia.badges
    : perfil?.resumo_didatica?.badges) ?? [];

  const totalAvaliacoes = perfil?.resumo_didatica?.total_avaliacoes ?? 0;
  const didatica = perfil?.resumo_didatica?.media_didatica;
  const dificuldade = perfil?.resumo_didatica?.media_dificuldade;
  const presenca = perfil?.resumo_didatica?.cobra_presenca_percentual;

  return (
    <View style={styles.modalPreviewContainer}>
      {/* Cabeçalho centralizado */}
      <View style={styles.modalCenteredHeader}>
        <View style={styles.modalHeaderPillWhite}>
          <Text style={styles.modalHeaderPillDarkTxt}>IDENTIDADE ACADÊMICA</Text>
        </View>
        <Text style={[styles.modalHeaderTitleDark, isMobile && styles.modalHeaderTitleMobile]}>
          Crachá do docente
        </Text>
        <Text style={styles.modalHeaderSubDark}>
          Consulte o perfil e as turmas do docente sem sair do catálogo.
        </Text>
      </View>

      {/* Cartão do Crachá conforme mockup */}
      <View style={styles.crachaOuter}>
        <View style={styles.previewCard}>
          {/* Faixa superior laranja */}
          <View style={styles.crachaFaixaTopo}>
            <View style={styles.crachaFaixaEsquerda}>
              <View style={styles.crachaSeloUnb}>
                <Text style={styles.crachaSeloUnbTexto}>UNB</Text>
              </View>
              <Text style={styles.crachaTituloInstitucional}>CREDENCIAL DOCENTE</Text>
            </View>
            <View style={styles.crachaFuroLaranja} />
          </View>

          {/* Corpo: no mobile foto à esquerda + nome/depto à direita e demais blocos abaixo; no desktop 2 colunas compactas */}
          <View style={[styles.crachaCorpo, isMobile && styles.crachaCorpoMobile]}>
            {isMobile ? (
              <View style={styles.crachaMobileTopoRow}>
                <FotoQuadradaCracha
                  nome={docente.nome}
                  urlFoto={perfil?.url_foto ?? docente.urlFoto}
                  indice={indice}
                  tamanho={86}
                />
                <View style={styles.crachaMobileTopoInfo}>
                  <Text style={styles.crachaLabel}>DOCENTE</Text>
                  <Text style={[styles.previewNome, styles.previewNomeMobile]} numberOfLines={2}>
                    {docente.nome}
                  </Text>
                  <Text style={styles.previewDepto} numberOfLines={2}>
                    {perfil?.departamento
                      ? `${perfil.departamento.codigo}${deptoNome ? ` · ${deptoNome}` : ''}`
                      : 'Universidade de Brasília'}
                  </Text>
                  <View style={styles.crachaSiapeInline}>
                    <Text style={styles.crachaSiapeLabel}>SIAPE</Text>
                    <Text style={styles.crachaSiapeValor}>
                      {perfil?.siape || '—'}
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.crachaColunaEsquerda}>
                <View style={styles.crachaColunaFoto}>
                  <FotoQuadradaCracha
                    nome={docente.nome}
                    urlFoto={perfil?.url_foto ?? docente.urlFoto}
                    indice={indice}
                    preencherPai
                    tamanho={210}
                  />
                </View>
                <View style={styles.crachaSiapeBox}>
                  <Text style={styles.crachaSiapeLabel}>SIAPE</Text>
                  <Text style={styles.crachaSiapeValor}>
                    {perfil?.siape || '—'}
                  </Text>
                </View>
              </View>
            )}

            {/* Coluna Direita (ou bloco abaixo da foto no mobile) */}
            <View style={[styles.crachaColunaDados, isMobile && styles.crachaColunaDadosMobile]}>
              {!isMobile ? (
                <View style={styles.crachaCampo}>
                  <Text style={styles.crachaLabel}>DOCENTE</Text>
                  <Text style={styles.previewNome}>
                    {docente.nome}
                  </Text>
                  <Text style={styles.previewDepto}>
                    {perfil?.departamento
                      ? `${perfil.departamento.codigo}${deptoNome ? ` · ${deptoNome}` : ''}`
                      : 'Universidade de Brasília'}
                  </Text>
                </View>
              ) : null}

              {/* Faixa bege: Turmas nesta disciplina */}
              <View style={styles.crachaTurmasStrip}>
                <Text style={styles.crachaTurmasStripLabel}>
                  Turmas nesta disciplina (clique para abrir avaliações)
                </Text>
                <View style={styles.crachaTurmasPills}>
                  {turmasDoDocente.length > 0
                    ? turmasDoDocente.map((turmaItem) => (
                        <Pressable
                          key={turmaItem.id}
                          onPress={() => onAbrirTurma?.(turmaItem)}
                          accessibilityRole="button"
                          style={({ pressed }) => [
                            styles.crachaTurmaPill,
                            Platform.OS === 'web'
                              ? ({ cursor: 'pointer' } as object)
                              : null,
                            pressed && { transform: [{ scale: 0.96 }] },
                          ]}
                        >
                          <Text style={styles.crachaTurmaPillTxt}>
                            TURMA {turmaItem.codigo_turma} ↗
                          </Text>
                        </Pressable>
                      ))
                    : docente.turmas.map((cod) => (
                        <View key={cod} style={styles.crachaTurmaPill}>
                          <Text style={styles.crachaTurmaPillTxt}>TURMA {cod}</Text>
                        </View>
                      ))}
                </View>
              </View>

              {carregando ? (
                <View style={styles.previewEstado}>
                  <SkeletonBlock width="100%" height={24} />
                  <SkeletonBlock width="85%" height={56} />
                  <SkeletonBlock width="70%" height={20} />
                </View>
              ) : (
                <View style={[styles.previewCorpo, isMobile && styles.previewCorpoMobile]}>
                  <View style={styles.avaliacoesHeaderRow}>
                    <Text style={styles.crachaLabel}>AVALIAÇÕES DOS ESTUDANTES</Text>
                    <Text style={styles.avaliacoesCountSub}>
                      {totalAvaliacoes > 0
                        ? `${totalAvaliacoes} ${totalAvaliacoes === 1 ? 'avaliação' : 'avaliações'}`
                        : 'Sem avaliações ainda'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.previewMetricas,
                      isMobile &&
                        (Platform.OS === 'web'
                          ? ({
                              display: 'grid',
                              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                              gap: '8px',
                            } as object)
                          : styles.previewMetricasMobileNative),
                    ]}
                  >
                    <View style={[styles.previewMetricaBox, isMobile && styles.previewMetricaBoxMobile, !isMobile && styles.previewMetricaBoxDesktop]}>
                      <Text style={[styles.previewMetricaValor, isMobile && styles.previewMetricaValorMobile]}>
                        {didatica != null ? `${didatica.toFixed(1)}/5` : '—'}
                      </Text>
                      <Text style={styles.previewMetricaLabel}>Didática</Text>
                    </View>
                    <View style={[styles.previewMetricaBox, isMobile && styles.previewMetricaBoxMobile, !isMobile && styles.previewMetricaBoxDesktop]}>
                      <Text style={[styles.previewMetricaValor, isMobile && styles.previewMetricaValorMobile]}>
                        {dificuldade != null ? `${dificuldade.toFixed(1)}/5` : '—'}
                      </Text>
                      <Text style={styles.previewMetricaLabel}>Dificuldade</Text>
                    </View>
                    <View style={[styles.previewMetricaBox, isMobile && styles.previewMetricaBoxMobile, !isMobile && styles.previewMetricaBoxDesktop]}>
                      <Text style={[styles.previewMetricaValor, isMobile && styles.previewMetricaValorMobile]}>
                        {presenca != null ? `${Math.round(presenca)}%` : '—'}
                      </Text>
                      <Text style={styles.previewMetricaLabel}>Presença</Text>
                    </View>
                    <View style={[styles.previewMetricaBox, isMobile && styles.previewMetricaBoxMobile, !isMobile && styles.previewMetricaBoxDesktop]}>
                      <Text style={[styles.previewMetricaValor, isMobile && styles.previewMetricaValorMobile]}>
                        {totalAvaliacoes}
                      </Text>
                      <Text style={styles.previewMetricaLabel}>Avaliações</Text>
                    </View>
                  </View>

                  {!erro && badges.length > 0 ? (
                    <View style={styles.previewBadges}>
                      {badges.slice(0, 4).map((b) => (
                        <View key={b} style={styles.previewBadgeItem}>
                          <Text style={styles.previewBadgeTexto}>{b}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              )}
            </View>
          </View>

          {/* Rodapé do crachá: ACESSO RÁPIDO + botões */}
          <View style={[styles.previewAcoes, isMobile && styles.previewAcoesMobile]}>
            <Text style={styles.crachaAcessoRapidoLabel}>ACESSO RÁPIDO</Text>

            <View style={[styles.previewBotoesGrupo, isMobile && styles.previewBotoesGrupoMobile]}>
              {onAbrirPerfil ? (
                <CartoonButton
                  variant="white"
                  appearance="outline"
                  size={isMobile ? 'md' : 'sm'}
                  fullWidth={isMobile}
                  leftIcon={<User size={14} color={theme.colors.dark} strokeWidth={2.4} />}
                  onPress={onAbrirPerfil}
                >
                  Perfil completo
                </CartoonButton>
              ) : null}
              {onAbrirTurma ? (
                <CartoonButton
                  variant="secondary"
                  size={isMobile ? 'md' : 'sm'}
                  fullWidth={isMobile}
                  leftIcon={<CalendarDays size={14} color={theme.colors.white} strokeWidth={2.4} />}
                  showSlideArrow
                  onPress={() => onAbrirTurma(turmasDoDocente[0])}
                >
                  Ver avaliações e turmas
                </CartoonButton>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function FotoQuadradaCracha({
  nome,
  urlFoto,
  indice = 0,
  tamanho,
  preencherPai = false,
}: {
  nome: string;
  urlFoto?: string | null;
  indice?: number;
  tamanho: number;
  preencherPai?: boolean;
}) {
  const [falhou, setFalhou] = useState(false);
  const mostrarFoto = ehFotoDocenteValida(urlFoto) && !falhou;
  const corFundo = coresMateria.avatares[indice % coresMateria.avatares.length];

  return (
    <View
      style={[
        styles.crachaMolduraFoto,
        preencherPai
          ? styles.crachaMolduraFotoFull
          : {
              width: tamanho,
              height: tamanho,
            },
        {
          borderColor: theme.colors.dark,
          backgroundColor: corFundo,
        },
      ]}
    >
      {mostrarFoto ? (
        <Image
          source={{ uri: urlFoto as string }}
          style={styles.crachaFotoQuadrada}
          resizeMode="cover"
          onError={() => setFalhou(true)}
          accessibilityLabel={`Foto de ${nome}`}
        />
      ) : (
        <Text style={[styles.crachaFotoIniciais, { fontSize: Math.round(tamanho * 0.34) }]}>
          {obterIniciaisDocente(nome)}
        </Text>
      )}
    </View>
  );
}

function BolaDocente({
  docente,
  indice,
  selecionado,
  onPressPerfil,
  onPressTurmas,
}: {
  docente: DocenteAgregado;
  indice: number;
  selecionado: boolean;
  onPressPerfil?: () => void;
  onPressTurmas?: () => void;
}) {
  const [hoverPerfil, setHoverPerfil] = useState(false);
  const [hoverTurma, setHoverTurma] = useState(false);
  const turnoPrincipal = docente.turnos.find((t) => t !== 'OUTRO') ?? 'OUTRO';
  const estiloTurno = ESTILOS_TURNO[turnoPrincipal];
  const corBordaTurno = turnoPrincipal === 'OUTRO' ? theme.colors.dark : estiloTurno.forte;

  return (
    <View style={styles.bolaWrapper}>
      <Pressable
        disabled={!onPressPerfil}
        onPress={onPressPerfil}
        onHoverIn={() => setHoverPerfil(true)}
        onHoverOut={() => setHoverPerfil(false)}
        style={({ pressed }) => [
          styles.areaPerfil,
          hoverPerfil && styles.bolaHover,
          pressed && styles.bolaPressionada,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Ver resumo de ${docente.nome}`}
        accessibilityState={{ expanded: selecionado }}
      >
        <View style={[styles.avatarBordaPreta, selecionado && styles.avatarSelecionado]}>
          <AvatarDocente
            nome={docente.nome}
            urlFoto={docente.urlFoto}
            tamanho={126}
            indice={indice}
            corBorda={theme.colors.dark}
            espessuraBorda={4}
            rotuloSuperior="DOCENTE"
          />
        </View>

        <Text style={[styles.nome, hoverPerfil && styles.nomeHover]} numberOfLines={2}>
          {docente.nome}
        </Text>

        <Text style={styles.ctaPerfil}>
          {selecionado ? 'Ocultar resumo ↑' : 'Ver resumo ↓'}
        </Text>
      </Pressable>

      <Pressable
        disabled={!onPressTurmas}
        onPress={onPressTurmas}
        onHoverIn={() => setHoverTurma(true)}
        onHoverOut={() => setHoverTurma(false)}
        style={({ pressed }) => [
          styles.pilulaTurma,
          hoverTurma && styles.pilulaTurmaHover,
          pressed && styles.pilulaTurmaPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${formatarListaTurmas(docente.turmas)} na seção de turmas`}
      >
        <Text style={styles.textoPilulaTurma} numberOfLines={1}>
          {formatarListaTurmas(docente.turmas)} ↗
        </Text>
      </Pressable>
    </View>
  );
}

function BolaGrupoDocentes({
  grupo,
  indice,
  slugSelecionado,
  onPressDocente,
  onPressTurmas,
}: {
  grupo: DocenteGrupo;
  indice: number;
  slugSelecionado: string | null;
  onPressDocente: (slug: string, indiceMembro: number) => void;
  onPressTurmas?: () => void;
}) {
  const [hoverTurma, setHoverTurma] = useState(false);
  const turnoPrincipal = grupo.turnos.find((t) => t !== 'OUTRO') ?? 'OUTRO';
  const estiloTurno = ESTILOS_TURNO[turnoPrincipal];
  const corBordaTurno = turnoPrincipal === 'OUTRO' ? theme.colors.dark : estiloTurno.forte;
  const ehDupla = grupo.membros.length === 2;

  return (
    <View style={styles.bolaGrupoWrapper}>
      {ehDupla ? (
        <View style={styles.duplaCirculosContainer}>
          <Pressable
            onPress={() => onPressDocente(grupo.membros[0].slug, indice)}
            style={({ pressed }) => [
              styles.areaPerfil,
              pressed && styles.bolaPressionada,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Ver resumo de ${grupo.membros[0].nome}`}
          >
            <View
              style={[
                styles.avatarBordaPreta,
                slugSelecionado === grupo.membros[0].slug && styles.avatarSelecionado,
              ]}
            >
              <AvatarDocente
                nome={grupo.membros[0].nome}
                urlFoto={grupo.membros[0].urlFoto}
                tamanho={106}
                indice={indice}
                corBorda={corBordaTurno}
                espessuraBorda={4}
                rotuloSuperior="DOCENTE"
              />
            </View>
          </Pressable>

          <Pressable
            onPress={() => onPressDocente(grupo.membros[1].slug, indice + 1)}
            style={({ pressed }) => [
              styles.segundoCirculoDupla,
              pressed && styles.bolaPressionada,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Ver resumo de ${grupo.membros[1].nome}`}
          >
            <View
              style={[
                styles.avatarBordaPreta,
                slugSelecionado === grupo.membros[1].slug && styles.avatarSelecionado,
              ]}
            >
              <AvatarDocente
                nome={grupo.membros[1].nome}
                urlFoto={grupo.membros[1].urlFoto}
                tamanho={68}
                indice={indice + 1}
                corBorda={corBordaTurno}
                espessuraBorda={3.5}
              />
            </View>
          </Pressable>
        </View>
      ) : (
        <View style={styles.grupoCirculosCluster}>
          {grupo.membros.map((membro, mIdx) => (
            <Pressable
              key={membro.slug}
              onPress={() => onPressDocente(membro.slug, indice + mIdx)}
              style={({ pressed }) => [
                styles.areaPerfil,
                pressed && styles.bolaPressionada,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Ver resumo de ${membro.nome}`}
            >
              <View
                style={[
                  styles.avatarBordaPreta,
                  slugSelecionado === membro.slug && styles.avatarSelecionado,
                ]}
              >
                <AvatarDocente
                  nome={membro.nome}
                  urlFoto={membro.urlFoto}
                  tamanho={58}
                  indice={indice + mIdx}
                  corBorda={corBordaTurno}
                  espessuraBorda={3}
                />
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.grupoNomesLista}>
        {grupo.membros.map((membro, mIdx) => {
          const ativo = slugSelecionado === membro.slug;
          return (
            <Pressable
              key={membro.slug}
              onPress={() => onPressDocente(membro.slug, indice + mIdx)}
              accessibilityRole="button"
              accessibilityLabel={`Ver resumo de ${membro.nome}`}
            >
              <Text
                style={[styles.nomeGrupoItem, ativo && styles.nomeGrupoItemAtivo]}
                numberOfLines={1}
              >
                {membro.nome}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        disabled={!onPressTurmas}
        onPress={onPressTurmas}
        onHoverIn={() => setHoverTurma(true)}
        onHoverOut={() => setHoverTurma(false)}
        style={({ pressed }) => [
          styles.pilulaTurma,
          hoverTurma && styles.pilulaTurmaHover,
          pressed && styles.pilulaTurmaPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${formatarListaTurmas(grupo.turmas)} na seção de turmas`}
      >
        <Text style={styles.textoPilulaTurma} numberOfLines={1}>
          {formatarListaTurmas(grupo.turmas)} ↗
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  faixaAmarela: {
    width: '100%',
    position: 'relative',
    backgroundColor: theme.colors.warning,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: theme.colors.dark,
    paddingVertical: 52,
  },
  container: {
    width: '100%',
    maxWidth: LARGURA_MAXIMA,
    alignSelf: 'center',
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  containerMobile: {
    paddingHorizontal: 16,
  },
  carrosselLinha: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  gradeDocentes: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 28,
    paddingVertical: 10,
  },
  gradeDocentesMobile: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  mobileControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 10,
    paddingHorizontal: 4,
  },
  mobileDotsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
  },
  mobileDotAtivo: {
    width: 18,
    backgroundColor: theme.colors.dark,
  },
  indicadorPaginaMobile: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
    marginLeft: 4,
  },
  bolaWrapper: {
    width: 164,
    alignItems: 'center',
    gap: 8,
    borderRadius: 10
  },
  bolaGrupoWrapper: {
    width: 196,
    alignItems: 'center',
    gap: 8,
  },
  duplaCirculosContainer: {
    width: 142,
    height: 132,
    alignItems: 'center',
    justifyContent: 'flex-start',
    position: 'relative',
  },
  segundoCirculoDupla: {
    position: 'absolute',
    right: 4,
    bottom: 6,
    zIndex: 2,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.18s ease' } as object)
      : {}),
  },
  badgeTurnoGrupo: {
    position: 'absolute',
    bottom: 0,
    left: 12,
    zIndex: 3,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  grupoCirculosCluster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    maxWidth: 190,
    paddingVertical: 4,
  },
  grupoNomesLista: {
    width: '100%',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
  nomeGrupoItem: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    lineHeight: 18,
  },
  nomeGrupoItemAtivo: {
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
  areaPerfil: {
    alignItems: 'center',
    gap: 8,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.18s ease' } as object)
      : {}),
  },
  bolaHover: {
    transform: [{ translateY: -4 }],
  },
  bolaPressionada: {
    transform: [{ translateY: 1 }],
  },
  avatarBordaPreta: {
    position: 'relative',
    borderRadius: 9999,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.dark,
    overflow: 'hidden',
  },
  avatarSelecionado: {
    borderWidth: 3.5,
    borderColor: theme.colors.primary,
  },
  badgeTurno: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  textoBadgeTurno: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  nome: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
  },
  nomeHover: {
    textDecorationLine: 'underline',
  },
  ctaPerfil: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  pilulaTurma: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.15s ease, background-color 0.15s ease' } as object)
      : {}),
  },
  pilulaTurmaHover: {
    backgroundColor: theme.colors.surface.cardWarm,
    transform: [{ translateY: -2 }],
  },
  pilulaTurmaPressed: {
    transform: [{ translateY: 1 }],
  },
  textoPilulaTurma: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  botaoSeta: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...sombra(3),
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.15s ease, background-color 0.15s ease' } as object)
      : {}),
  },
  botaoSetaMobile: {
    width: 38,
    height: 38,
    borderRadius: 4,
  },
  botaoSetaPressed: {
    transform: [{ scale: 0.94 }],
    backgroundColor: theme.colors.surface.cardWarm,
  },
  botaoPaginaDesabilitado: {
    opacity: 0.35,
  },
  indicadorPagina: {
    marginTop: 12,
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  overlayBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 40,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  overlayDismissArea: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  previewWrapper: {
    width: '100%',
    maxWidth: 780,
    zIndex: 2,
    ...(Platform.OS === 'web'
      ? ({
          animationName: 'overlaySpringIn',
          animationDuration: '0.28s',
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        } as object)
      : null),
  },
  modalPreviewContainer: {
    width: '100%',
    gap: 20,
  },
  turmasModalBarraTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  turmasModalCartoesGrid: {
    width: '100%',
    gap: 16,
  },
  turmasModalCartoesGridMobile: {
    gap: 14,
  },
  turmasModalVazioBox: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
  },
  crachaOuter: {
    width: '100%',
    alignItems: 'center',
  },
  crachaPresilha: {
    width: 44,
    height: 14,
    backgroundColor: theme.colors.darkCharcoal,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    marginBottom: -2,
    zIndex: 2,
  },
  previewCard: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    overflow: 'hidden',
    ...sombra(6),
  },
  crachaFaixaTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FF5B24',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  crachaFaixaEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  crachaSeloUnb: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  crachaSeloUnbTexto: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  crachaTituloInstitucional: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 1,
  },
  crachaFuro: {
    alignSelf: 'center',
    width: 56,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    marginTop: 10,
  },
  crachaCorpo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 26,
    gap: 24,
  },
  crachaCorpoMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    padding: 16,
    gap: 14,
  },
  crachaMobileTopoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    width: '100%',
  },
  crachaMobileTopoInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  crachaSiapeInline: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  crachaColunaFoto: {
    width: '100%',
    height: 210,
    minHeight: 210,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 0,
    overflow: 'hidden',
  },
  crachaColunaFotoMobile: {
    width: '100%',
    minHeight: 140,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  crachaMolduraFoto: {
    borderRadius: 4,
    borderWidth: 2.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crachaMolduraFotoFull: {
    flex: 1,
    width: '100%',
    height: '100%',
    borderRadius: 0,
    borderWidth: 0,
  },
  crachaFotoQuadrada: {
    width: '100%',
    height: '100%',
  },
  crachaFotoIniciais: {
    fontWeight: '900',
    color: theme.colors.dark,
  },
  crachaBarcodeArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  crachaSeloTurno: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  crachaSeloTurnoTexto: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  crachaRegistro: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.text.secondary,
    textAlign: 'center',
  },
  crachaColunaDados: {
    flex: 1,
    minWidth: 0,
    gap: 14,
    justifyContent: 'flex-start',
  },
  crachaColunaDadosMobile: {
    width: '100%',
    gap: 12,
  },
  crachaCampo: {
    gap: 3,
  },
  crachaLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 1,
  },
  previewNome: {
    fontSize: 25,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 30,
  },
  previewDepto: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  previewBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  previewBadgeItem: {
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  previewBadgeTexto: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  botaoFecharPreview: {
    width: 32,
    height: 32,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  textoFecharPreview: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  previewEstado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  previewEstadoTexto: {
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  previewCorpo: {
    gap: 12,
  },
  previewCorpoMobile: {
    gap: 10,
  },
  previewResumo: {
    fontSize: 15,
    lineHeight: 23,
    minHeight: 68,
    color: theme.colors.text.primary,
  },
  previewMetricas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  previewMetricasMobileNative: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  previewMetricaBox: {
    justifyContent: 'center',
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 3,
  },
  previewMetricaBoxDesktop: {
    flex: 1,
    minWidth: 110,
    minHeight: 68,
  },
  previewMetricaBoxMobile: {
    minWidth: 0,
    minHeight: 54,
    paddingHorizontal: 10,
    paddingVertical: 10,
    width: Platform.OS === 'web' ? '100%' : '47%',
  },
  previewMetricaValor: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  previewMetricaValorMobile: {
    fontSize: 17,
  },
  previewMetricaLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  previewAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: theme.colors.white,
    borderTopWidth: 2,
    borderTopColor: theme.colors.lightGray,
  },
  previewAcoesMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  previewBotoesGrupo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginLeft: 'auto',
  },
  previewBotoesGrupoMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    width: '100%',
    marginLeft: 0,
    gap: 8,
  },
  crachaBarcode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 22,
    opacity: 0.7,
  },
  crachaBarcodeLine: {
    height: '100%',
    backgroundColor: theme.colors.dark,
  },
  notaSemDocente: {
    marginTop: 18,
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  vazio: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  gifTravolta: {
    width: 620,
    maxWidth: '100%',
    height: 260,
  },
  tituloVazio: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  textoVazio: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.dark,
    textAlign: 'center',
    maxWidth: 420,
  },
  turmasModalCard: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 12,
    overflow: 'hidden',
    ...sombra(6),
  },
  turmasModalTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  turmasModalTopoEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  turmasModalVoltarBtn: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.white,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  turmasModalVoltarTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turmasModalCorpoGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 24,
    gap: 24,
  },
  turmasModalCorpoGridMobile: {
    flexDirection: 'column',
    padding: 16,
    gap: 16,
  },
  turmasModalColunaDocente: {
    width: 215,
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 18,
    gap: 14,
  },
  turmasModalColunaDocenteMobile: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  turmasModalDocenteTextos: {
    width: '100%',
    alignItems: 'center',
    gap: 6,
  },
  turmasModalDepto: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text.secondary,
    textAlign: 'center',
  },
  turmasModalBadgeSem: {
    alignSelf: 'center',
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  turmasModalBadgeSemTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  turmasModalColunaLista: {
    flex: 1,
    gap: 12,
  },
  turmasModalRotulo: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.secondary,
    letterSpacing: 0.8,
  },
  turmasModalNome: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
  turmasModalLista: {
    gap: 14,
  },
  turmasModalVazio: {
    padding: 20,
    alignItems: 'center',
  },
  turmasModalVazioTxt: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
  },
  turmasModalItem: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    overflow: 'hidden',
    ...sombra(3),
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  turmasModalItemPressed: {
    transform: [{ translateY: 1 }],
  },
  turmasModalItemFaixa: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  turmasModalCodigoBadge: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
  },
  turmasModalCodigoTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  turmasModalTurnoPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
  },
  turmasModalTurnoTxt: {
    fontSize: 10.5,
    fontWeight: '900',
  },
  turmasModalItemCorpo: {
    padding: 16,
    gap: 14,
  },
  turmasModalTilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  turmasModalTileHorario: {
    flex: 1.2,
    minWidth: 190,
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 12,
    gap: 4,
  },
  turmasModalTileLocal: {
    flex: 1,
    minWidth: 170,
    backgroundColor: '#EB9765',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 12,
    gap: 4,
  },
  turmasModalTileVagas: {
    flex: 1,
    minWidth: 170,
    backgroundColor: '#FAE100',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 12,
    gap: 6,
  },
  turmasModalTileRotulo: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
    opacity: 0.85,
  },
  turmasModalTileValor: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turmasModalTileSub: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  turmasModalVagasBar: {
    height: 6,
    backgroundColor: 'rgba(31, 31, 31, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  turmasModalVagasBarFill: {
    height: '100%',
    backgroundColor: theme.colors.dark,
  },
  turmasModalBotaoFull: {
    width: '100%',
  },
  modalTopOverlayBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTopOverlayRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalPreviaLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
    opacity: 0.85,
  },
  modalCenteredHeader: {
    alignItems: 'center',
    gap: 8,
  },
  modalHeaderPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalHeaderPillWhite: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  modalHeaderPillDark: {
    backgroundColor: theme.colors.dark,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  modalHeaderPillDarkTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  modalHeaderPillWhiteTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.7,
  },
  modalHeaderTitleDark: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  modalHeaderTitleLight: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.white,
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  modalHeaderTitleMobile: {
    fontSize: 25,
  },
  modalHeaderSubDark: {
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
    textAlign: 'center',
  },
  crachaFuroLaranja: {
    width: 34,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.warning,
  },
  crachaColunaEsquerda: {
    width: 210,
    gap: 10,
  },
  crachaColunaEsquerdaMobile: {
    width: '100%',
  },
  crachaSiapeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  crachaSiapeLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.6,
  },
  crachaSiapeValor: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  previewNomeMobile: {
    fontSize: 19,
    lineHeight: 23,
  },
  crachaTurmasStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: '#E5D98B',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  crachaTurmasStripLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  crachaTurmasPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  crachaTurmaPill: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  crachaTurmaPillTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  avaliacoesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avaliacoesCountSub: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  crachaAcessoRapidoLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.8,
  },
  turmasDocenteBanner: {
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
    paddingVertical: 10,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'background-color 0.15s ease' } as object)
      : {}),
  },
  turmasDocenteBannerPressed: {
    backgroundColor: 'rgba(6, 56, 36, 0.9)',
  },
  turmasDocenteBackArrowBox: {
    width: 32,
    height: 32,
    borderRadius: 4,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turmasDocenteBackArrowTxt: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 18,
  },
  turmasDocenteBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  turmasDocenteMiniAvatar: {
    width: 38,
    height: 38,
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: theme.colors.white,
  },
  turmasDocenteBannerLabel: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#A7F3D0',
    letterSpacing: 0.7,
  },
  turmasDocenteBannerNome: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.white,
  },
  turmasDocenteBannerCount: {
    fontSize: 11,
    fontWeight: '900',
    color: '#D1FAE5',
    letterSpacing: 0.6,
  },
  turmaMockCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    overflow: 'hidden',
    flex: 1,
    ...(Platform.OS === 'web'
      ? ({ height: '100%', display: 'flex', flexDirection: 'column', cursor: 'pointer' } as object)
      : {}),
    ...sombra(5),
  },
  turmaMockCardPressed: {
    transform: [{ translateY: 1 }],
  },
  turmaMockFaixa: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF5D8',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  turmaMockFaixaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  turmaMockNumeroBox: {
    width: 36,
    height: 36,
    borderRadius: 4,
    backgroundColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turmaMockNumeroTxt: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.white,
  },
  turmaMockCodigoLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.6,
  },
  turmaMockSigaaCode: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turmaMockTurnoPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  turmaMockTurnoTxt: {
    fontSize: 10.5,
    fontWeight: '900',
  },
  turmaMockCorpo: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  turmaMockRodapeFixo: {
    marginTop: 'auto',
    gap: 12,
    paddingTop: 4,
  },
  turmaMockMiniLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.7,
  },
  turmaMockHorariosLista: {
    gap: 6,
  },
  turmaMockHorarioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F5F4',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  turmaMockDiasRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  turmaMockDiaChip: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: '#D6D3D1',
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  turmaMockDiaTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turmaMockHoraTxt: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turmaMockLocalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F5F4',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  turmaMockLocalLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.6,
  },
  turmaMockLocalValor: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turmaMockVagasBlock: {
    gap: 5,
  },
  turmaMockVagasTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  turmaMockVagasLivres: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  turmaMockVagasOcupadas: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  turmaMockVagasBar: {
    height: 6,
    backgroundColor: '#E7E5E4',
    borderRadius: 3,
    overflow: 'hidden',
  },
  turmaMockVagasBarFill: {
    height: '100%',
    backgroundColor: theme.colors.secondary,
  },
  turmaMockBotaoFull: {
    width: '100%',
  },
});
