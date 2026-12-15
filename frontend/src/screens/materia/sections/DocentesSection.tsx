import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { CartoonButton } from '../../../components/CartoonButton';
import { theme } from '../../../constants/theme';
import { getProfessor } from '../../../services/api';
import type { Turma } from '../../../types/materia';
import type { ProfessorProfile } from '../../../types/professor';
import {
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
  obterIniciaisDocente,
} from '../../../utils/formatadorTexto';
import { semestreAtual } from '../../../utils/horario';
import { coresMateria, LARGURA_MAXIMA, sombra } from '../estilos';
import { detectarTurno, ESTILOS_TURNO, type TurnoGrupo } from '../turnos';
import { AvatarDocente } from './AvatarDocente';
import { TituloSecao } from './TituloSecao';

const DOCENTES_POR_PAGINA = 5;
const IMG_JOHN_TRAVOLTA = require('../../../../assets/john-travolta.gif');

interface DocenteAgregado {
  slug: string;
  nome: string;
  urlFoto?: string | null;
  turmas: string[];
  turnos: TurnoGrupo[];
}

interface DocentesSectionProps {
  turmas: Turma[];
  onAcessarProfessor?: (slugProfessor: string) => void;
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
  onSelecionarTurmasDocente,
}: DocentesSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [pagina, setPagina] = useState(0);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const [slideAnim] = useState(() => new Animated.Value(1));

  // Preview inline do docente clicado
  const [docenteSelecionadoSlug, setDocenteSelecionadoSlug] = useState<string | null>(null);
  const [perfisCache, setPerfisCache] = useState<Record<string, ProfessorProfile>>({});
  const [carregandoPerfil, setCarregandoPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [previewAnim] = useState(() => new Animated.Value(0));

  const { docentes, turmasSemDocente } = useMemo(() => {
    const mapa = new Map<string, DocenteAgregado>();
    const semDocente: string[] = [];

    for (const turma of turmas) {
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

      for (const prof of profsValidos) {
        const atual = mapa.get(prof.slug) ?? {
          slug: prof.slug,
          nome: formatarNomeProfessor(prof.nome_completo),
          urlFoto: prof.url_foto,
          turmas: [],
          turnos: [],
        };
        if (!atual.turmas.includes(turma.codigo_turma)) atual.turmas.push(turma.codigo_turma);
        const turno = detectarTurno(turma.horario_bruto);
        if (!atual.turnos.includes(turno)) atual.turnos.push(turno);
        if (!atual.urlFoto && prof.url_foto) atual.urlFoto = prof.url_foto;
        mapa.set(prof.slug, atual);
      }
    }

    return {
      docentes: [...mapa.values()].sort((a, b) => b.turmas.length - a.turmas.length),
      turmasSemDocente: semDocente,
    };
  }, [turmas]);

  const totalPaginas = Math.max(1, Math.ceil(docentes.length / DOCENTES_POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas - 1);
  const inicio = paginaSegura * DOCENTES_POR_PAGINA;
  const docentesPagina = docentes.slice(inicio, inicio + DOCENTES_POR_PAGINA);

  const docenteSelecionado = useMemo(
    () => docentes.find((d) => d.slug === docenteSelecionadoSlug) ?? null,
    [docentes, docenteSelecionadoSlug],
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const abrirOuFecharPreview = (slug: string) => {
    if (docenteSelecionadoSlug === slug) {
      setDocenteSelecionadoSlug(null);
      return;
    }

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

  const semestre = turmas[0]?.semestre || semestreAtual();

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
                  <Text style={styles.textoBotaoSeta}>←</Text>
                </Pressable>
              ) : null}

              <Animated.View
                style={[
                  styles.gradeDocentes,
                  { opacity: slideAnim, transform: [{ translateX }] },
                ]}
              >
                {docentesPagina.map((doc, idx) => (
                  <BolaDocente
                    key={doc.slug}
                    docente={doc}
                    indice={inicio + idx}
                    selecionado={docenteSelecionadoSlug === doc.slug}
                    onPressPerfil={() => abrirOuFecharPreview(doc.slug)}
                    onPressTurmas={
                      onSelecionarTurmasDocente
                        ? () => onSelecionarTurmasDocente(doc.nome)
                        : undefined
                    }
                  />
                ))}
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
                  <Text style={styles.textoBotaoSeta}>→</Text>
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

      {/* Overlay do Crachá UnBook sobrepondo os docentes */}
      {docenteSelecionado ? (
        <View style={styles.overlayBackdrop}>
          <Pressable
            style={styles.overlayDismissArea}
            onPress={() => setDocenteSelecionadoSlug(null)}
            accessibilityLabel="Fechar crachá do docente"
          />
          <Animated.View
            style={[
              styles.previewWrapper,
              { opacity: previewAnim, transform: [{ translateY: previewTranslateY }] },
            ]}
          >
            <PreviewDocenteCard
              docente={docenteSelecionado}
              perfil={perfisCache[docenteSelecionado.slug]}
              carregando={carregandoPerfil && !perfisCache[docenteSelecionado.slug]}
              erro={erroPerfil}
              isMobile={isMobile}
              onFechar={() => setDocenteSelecionadoSlug(null)}
              onVerTurmas={
                onSelecionarTurmasDocente
                  ? () => {
                      const nomeDoc = docenteSelecionado.nome;
                      setDocenteSelecionadoSlug(null);
                      onSelecionarTurmasDocente(nomeDoc);
                    }
                  : undefined
              }
              onAbrirPerfil={
                onAcessarProfessor
                  ? () => onAcessarProfessor(docenteSelecionado.slug)
                  : undefined
              }
            />
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

function PreviewDocenteCard({
  docente,
  perfil,
  carregando,
  erro,
  isMobile,
  onFechar,
  onVerTurmas,
  onAbrirPerfil,
}: {
  docente: DocenteAgregado;
  perfil?: ProfessorProfile;
  carregando: boolean;
  erro: string | null;
  isMobile: boolean;
  onFechar: () => void;
  onVerTurmas?: () => void;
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
    <View style={styles.crachaOuter}>
      {/* Presilha e furo do crachá no topo */}
      <View style={styles.crachaPresilha} />

      <View style={styles.previewCard}>
        {/* Faixa superior institucional do Crachá UnBook */}
        <View style={styles.crachaFaixaTopo}>
          <View style={styles.crachaFaixaEsquerda}>
            <View style={styles.crachaSeloUnb}>
              <Text style={styles.crachaSeloUnbTexto}>UNB</Text>
            </View>
            <Text style={styles.crachaTituloInstitucional}>
              UNBOOK • CREDENCIAL DOCENTE
            </Text>
          </View>

          <Pressable
            onPress={onFechar}
            style={styles.botaoFecharPreview}
            accessibilityRole="button"
            accessibilityLabel="Fechar crachá do docente"
          >
            <Text style={styles.textoFecharPreview}>✕</Text>
          </Pressable>
        </View>

        {/* Furo horizontal do crachá */}
        <View style={styles.crachaFuro} />

        {/* Corpo em estilo documento de identidade (Foto 3x4 à esquerda + Dados à direita) */}
        <View style={[styles.crachaCorpo, isMobile && styles.crachaCorpoMobile]}>
          {/* Coluna da foto quadrada inteira */}
          <View style={[styles.crachaColunaFoto, isMobile && styles.crachaColunaFotoMobile]}>
            <FotoQuadradaCracha
              nome={docente.nome}
              urlFoto={perfil?.url_foto ?? docente.urlFoto}
              corBordaTurno={corBordaTurno}
              tamanho={isMobile ? 96 : 118}
            />
            <View style={[styles.crachaSeloTurno, { backgroundColor: estiloTurno.forte }]}>
              <Text style={[styles.crachaSeloTurnoTexto, { color: estiloTurno.textoForte }]}>
                {estiloTurno.label}
              </Text>
            </View>
          </View>

          {/* Coluna de dados */}
          <View style={styles.crachaColunaDados}>
            <View style={styles.crachaCampo}>
              <Text style={styles.crachaLabel}>DOCENTE</Text>
              <Text style={styles.previewNome}>{docente.nome}</Text>
              <Text style={styles.previewDepto}>
                {perfil?.titulo_academico ? `${perfil.titulo_academico} • ` : ''}
                {perfil?.departamento
                  ? `${perfil.departamento.codigo}${deptoNome ? ` - ${deptoNome}` : ''}`
                  : 'Universidade de Brasília'}
              </Text>
            </View>

            {badges.length > 0 ? (
              <View style={styles.previewBadges}>
                {badges.slice(0, 4).map((b) => (
                  <View key={b} style={styles.previewBadgeItem}>
                    <Text style={styles.previewBadgeTexto}>{b}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {carregando ? (
              <View style={styles.previewEstado}>
                <ActivityIndicator color={theme.colors.secondary} size="small" />
                <Text style={styles.previewEstadoTexto}>
                  Carregando opiniões e resumo do docente...
                </Text>
              </View>
            ) : erro ? (
              <Text style={styles.previewResumo}>{resumoTexto}</Text>
            ) : (
              <View style={styles.previewCorpo}>
                <Text style={styles.previewResumo} numberOfLines={3}>
                  {resumoTexto}
                </Text>

                <View style={styles.previewMetricas}>
                  <View style={styles.previewMetricaBox}>
                    <Text style={styles.previewMetricaValor}>
                      {didatica != null ? `${didatica.toFixed(1)}/5` : '—'}
                    </Text>
                    <Text style={styles.previewMetricaLabel}>Didática</Text>
                  </View>
                  <View style={styles.previewMetricaBox}>
                    <Text style={styles.previewMetricaValor}>
                      {dificuldade != null ? `${dificuldade.toFixed(1)}/5` : '—'}
                    </Text>
                    <Text style={styles.previewMetricaLabel}>Dificuldade</Text>
                  </View>
                  <View style={styles.previewMetricaBox}>
                    <Text style={styles.previewMetricaValor}>
                      {presenca != null ? `${Math.round(presenca)}%` : '—'}
                    </Text>
                    <Text style={styles.previewMetricaLabel}>Presença</Text>
                  </View>
                  <View style={styles.previewMetricaBox}>
                    <Text style={styles.previewMetricaValor}>{totalAvaliacoes}</Text>
                    <Text style={styles.previewMetricaLabel}>Avaliações</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Rodapé do crachá com código de barras + SIAPE e botões */}
        <View style={[styles.previewAcoes, isMobile && styles.previewAcoesMobile]}>
          {!isMobile ? (
            <View style={styles.crachaBarcodeArea}>
              <View style={styles.crachaBarcode} aria-hidden>
                {[3, 1, 2, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 2].map((w, i) => (
                  <View key={i} style={[styles.crachaBarcodeLine, { width: w }]} />
                ))}
              </View>
              <Text style={styles.crachaRegistro}>
                {perfil?.siape ? `SIAPE ${perfil.siape}` : formatarListaTurmas(docente.turmas)}
              </Text>
            </View>
          ) : null}

          <View style={styles.previewBotoesGrupo}>
            {onVerTurmas ? (
              <CartoonButton variant="secondary" size="sm" onPress={onVerTurmas}>
                VER TURMAS ↘
              </CartoonButton>
            ) : null}
            {onAbrirPerfil ? (
              <CartoonButton variant="primary" size="sm" showSlideArrow onPress={onAbrirPerfil}>
                PERFIL COMPLETO
              </CartoonButton>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

function FotoQuadradaCracha({
  nome,
  urlFoto,
  corBordaTurno,
  tamanho,
}: {
  nome: string;
  urlFoto?: string | null;
  corBordaTurno: string;
  tamanho: number;
}) {
  const [falhou, setFalhou] = useState(false);
  const mostrarFoto = Boolean(urlFoto) && !falhou;

  return (
    <View
      style={[
        styles.crachaMolduraFoto,
        {
          width: tamanho,
          height: tamanho,
          borderColor: corBordaTurno,
          backgroundColor: coresMateria.avatares[0],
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
            corBorda={corBordaTurno}
            espessuraBorda={5}
            rotuloSuperior="DOCENTE"
          />
          <View style={[styles.badgeTurno, { backgroundColor: estiloTurno.forte }]}>
            <Text style={[styles.textoBadgeTurno, { color: estiloTurno.textoForte }]}>
              {estiloTurno.label}
            </Text>
          </View>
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
  bolaWrapper: {
    width: 164,
    alignItems: 'center',
    gap: 8,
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
    borderRadius: 72,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.dark,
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
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.15s ease, background-color 0.15s ease' } as object)
      : {}),
  },
  botaoSetaMobile: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  botaoSetaPressed: {
    transform: [{ scale: 0.94 }],
    backgroundColor: theme.colors.surface.cardWarm,
  },
  botaoPaginaDesabilitado: {
    opacity: 0.35,
  },
  textoBotaoSeta: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 20,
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
    backgroundColor: '#FAF9F5',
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
    backgroundColor: theme.colors.secondary,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    paddingHorizontal: 18,
    paddingVertical: 10,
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
    padding: 20,
    gap: 20,
  },
  crachaCorpoMobile: {
    flexDirection: 'column',
    padding: 16,
    gap: 14,
  },
  crachaColunaFoto: {
    width: 142,
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 12,
  },
  crachaColunaFotoMobile: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  crachaMolduraFoto: {
    borderRadius: 4,
    borderWidth: 3,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 10,
  },
  crachaCampo: {
    gap: 2,
  },
  crachaLabel: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 1,
  },
  previewNome: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 26,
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
    gap: 14,
  },
  previewResumo: {
    fontSize: 14.5,
    lineHeight: 22,
    color: theme.colors.text.primary,
  },
  previewMetricas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  previewMetricaBox: {
    flex: 1,
    minWidth: 110,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 2,
  },
  previewMetricaValor: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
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
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
  },
  previewBotoesGrupo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginLeft: 'auto',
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
    height: 170,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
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
});
