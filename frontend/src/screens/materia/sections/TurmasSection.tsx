import React, { useMemo, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { theme } from '../../../constants/theme';
import type { Turma } from '../../../types/materia';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { estruturarHorario, semestreAtual } from '../../../utils/horario';
import { IconeBusca, IconeLocal } from '../icones';
import { detectarTurno, ESTILOS_TURNO } from '../turnos';
import { AvatarDocente } from './AvatarDocente';
import { TituloSecao } from './TituloSecao';

const URL_TURMAS_SIGAA = 'https://sigaa.unb.br/sigaa/public/turmas/listar.jsf';
const DIAS_SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const ORDEM_TURNO = { M: 0, T: 1, N: 2, OUTRO: 3 } as const;

export type TurnoFiltro = 'todos' | 'M' | 'T' | 'N';

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

interface TurmasSectionProps {
  turmas: Turma[];
  filtroProfessor?: { nome: string; chave: number } | null;
  onAcessarTurma?: (turma: Turma) => void;
  onAcessarProfessor?: (slugProfessor: string) => void;
}

export function TurmasSection({
  turmas,
  filtroProfessor = null,
  onAcessarTurma,
  onAcessarProfessor,
}: TurmasSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const colunas = width >= 1060 ? 4 : width >= 800 ? 3 : width >= 540 ? 2 : 1;

  const semestres = useMemo(() => {
    const unicos = [...new Set(turmas.map((turma) => turma.semestre))];
    return unicos.length > 0 ? unicos.sort().reverse() : [semestreAtual()];
  }, [turmas]);

  const [termo, setTermo] = useState('');
  const [semestre, setSemestre] = useState(semestres[0]);
  const [turnoFiltro, setTurnoFiltro] = useState<TurnoFiltro>('todos');
  const [apenasComVagas, setApenasComVagas] = useState(false);
  const [ultimoFiltroChave, setUltimoFiltroChave] = useState<number | null>(null);

  if (filtroProfessor && filtroProfessor.chave !== ultimoFiltroChave) {
    setUltimoFiltroChave(filtroProfessor.chave);
    setTermo(filtroProfessor.nome);
    setTurnoFiltro('todos');
    setApenasComVagas(false);
  }

  const semestreSelecionado = semestres.includes(semestre) ? semestre : semestres[0];

  const turmasDoSemestre = useMemo(
    () =>
      turmas
        .filter((t) => t.semestre === semestreSelecionado)
        .sort(
          (a, b) =>
            ORDEM_TURNO[detectarTurno(a.horario_bruto)] - ORDEM_TURNO[detectarTurno(b.horario_bruto)] ||
            a.codigo_turma.localeCompare(b.codigo_turma),
        ),
    [turmas, semestreSelecionado],
  );

  const contagens = useMemo(() => {
    const c = { todos: turmasDoSemestre.length, M: 0, T: 0, N: 0 };
    for (const t of turmasDoSemestre) {
      const turno = detectarTurno(t.horario_bruto);
      if (turno !== 'OUTRO') c[turno] += 1;
    }
    return c;
  }, [turmasDoSemestre]);

  const turmasFiltradas = useMemo(() => {
    const busca = normalizar(termo.trim());
    return turmasDoSemestre.filter((turma) => {
      if (turnoFiltro !== 'todos' && detectarTurno(turma.horario_bruto) !== turnoFiltro) return false;
      if (apenasComVagas && turma.vagas_ofertadas > 0 && turma.vagas_ofertadas - turma.vagas_ocupadas <= 0) {
        return false;
      }
      if (!busca) return true;
      const nomesDocentes = (
        turma.professores && turma.professores.length > 0
          ? turma.professores
          : turma.professor
            ? [turma.professor]
            : []
      )
        .map((p) => p.nome_completo)
        .join(' ');
      const alvo = normalizar(
        `${nomesDocentes} turma ${turma.codigo_turma} ${turma.local_sala ?? ''} ${turma.horario_bruto}`,
      );
      return alvo.includes(busca);
    });
  }, [turmasDoSemestre, termo, turnoFiltro, apenasComVagas]);

  const temFiltroAtivo = termo.trim().length > 0 || turnoFiltro !== 'todos' || apenasComVagas;

  const limparFiltros = () => {
    setTermo('');
    setTurnoFiltro('todos');
    setApenasComVagas(false);
  };

  const filtros: { id: TurnoFiltro; label: string; count: number; cor: string }[] = [
    { id: 'todos', label: 'Todos', count: contagens.todos, cor: theme.colors.dark },
    { id: 'M', label: 'Manhã', count: contagens.M, cor: ESTILOS_TURNO.M.forte },
    { id: 'T', label: 'Tarde', count: contagens.T, cor: ESTILOS_TURNO.T.forte },
    { id: 'N', label: 'Noite', count: contagens.N, cor: ESTILOS_TURNO.N.forte },
  ];

  return (
    <View style={styles.faixaExterna}>
      <View style={[styles.secao, isMobile && styles.secaoMobile]}>
        {/* Cabeçalho sobre o verde com título branco */}
        <View style={styles.cabecalhoBloco}>
          <TituloSecao
            tag="TURMAS"
            corTag={theme.colors.white}
            titulo="Escolha sua turma"
            subtitulo={`${turmasDoSemestre.length} ${turmasDoSemestre.length === 1 ? 'turma ofertada' : 'turmas ofertadas'} em ${semestreSelecionado}. Compare docente, horário e vagas.`}
            corTitulo={theme.colors.white}
            corSubtitulo="rgba(255, 255, 255, 0.9)"
            acessorio={
              <SeletorSemestre opcoes={semestres} valor={semestreSelecionado} onChange={setSemestre} />
            }
          />

          <View style={styles.divisorCabecalho} />

          <View style={[styles.barraFiltros, isMobile && styles.barraFiltrosMobile]}>
            <View style={styles.campoBusca}>
              <IconeBusca />
              <TextInput
                value={termo}
                onChangeText={setTermo}
                placeholder="Buscar por professor, turma (ex: 01) ou sala..."
                placeholderTextColor={theme.colors.gray}
                style={styles.inputBusca}
                returnKeyType="search"
                accessibilityLabel="Buscar turma por professor, código ou sala"
              />
              {termo.length > 0 && (
                <Pressable
                  onPress={() => setTermo('')}
                  style={styles.botaoLimparInput}
                  accessibilityRole="button"
                  accessibilityLabel="Limpar busca"
                >
                  <Text style={styles.limpar}>✕</Text>
                </Pressable>
              )}
            </View>

            <View style={styles.chips}>
              {filtros.map((f) => {
                const ativo = turnoFiltro === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setTurnoFiltro(f.id)}
                    style={[styles.chip, ativo && styles.chipAtivo]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: ativo }}
                  >
                    {f.id !== 'todos' && <View style={[styles.ponto, { backgroundColor: f.cor }]} />}
                    <Text style={[styles.textoChip, ativo && styles.textoChipAtivo]}>{f.label}</Text>
                    <View style={[styles.badgeChipCount, ativo && styles.badgeChipCountAtivo]}>
                      <Text style={[styles.textoChipCount, ativo && styles.textoChipCountAtivo]}>
                        {f.count}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}

              <Pressable
                onPress={() => setApenasComVagas((v) => !v)}
                style={[styles.chip, apenasComVagas && styles.chipVagasAtivo]}
                accessibilityRole="switch"
                accessibilityState={{ checked: apenasComVagas }}
              >
                <Text style={[styles.textoChip, apenasComVagas && styles.textoChipVagasAtivo]}>
                  {apenasComVagas ? '✓ ' : ''}Com vagas
                </Text>
              </Pressable>
            </View>
          </View>

          {temFiltroAtivo && (
            <View style={styles.rodapeFiltros}>
              <Text style={styles.textoResultadoFiltro}>
                Mostrando <Text style={styles.destaqueResultado}>{turmasFiltradas.length}</Text> de{' '}
                {turmasDoSemestre.length} {turmasDoSemestre.length === 1 ? 'turma' : 'turmas'}
              </Text>
              <Pressable onPress={limparFiltros} style={styles.botaoResetarFiltros}>
                <Text style={styles.textoResetarFiltros}>Limpar filtros ✕</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Grade de Turmas */}
        {turmas.length === 0 ? (
          <AvisoTurmas texto="Ainda não há turmas cadastradas para esta matéria." />
        ) : turmasFiltradas.length === 0 ? (
          <AvisoTurmas
            texto="Nenhuma turma encontrada para os filtros selecionados."
            onLimpar={temFiltroAtivo ? limparFiltros : undefined}
          />
        ) : (
          <View
            style={[
              styles.grade,
              Platform.OS === 'web'
                ? ({
                    display: 'grid',
                    gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`,
                    gap: '16px',
                  } as object)
                : null,
            ]}
          >
            {turmasFiltradas.map((turma, idx) => (
              <CartaoTurma
                key={turma.id}
                turma={turma}
                indice={idx}
                onAcessarTurma={onAcessarTurma}
                onAcessarProfessor={onAcessarProfessor}
              />
            ))}
          </View>
        )}

        <CartaoSigaa isMobile={isMobile} />
      </View>
    </View>
  );
}

function SeletorSemestre({
  opcoes,
  valor,
  onChange,
}: {
  opcoes: string[];
  valor: string;
  onChange: (semestre: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <View style={styles.seletor}>
      <Pressable
        onPress={() => setAberto((a) => !a)}
        style={styles.seletorBotao}
        accessibilityRole="button"
        accessibilityLabel={`Semestre ${valor}`}
        accessibilityState={{ expanded: aberto }}
      >
        <Text style={styles.seletorTexto}>SEMESTRE {valor}</Text>
        <Text style={styles.seletorTexto}>{aberto ? '▴' : '▾'}</Text>
      </Pressable>
      {aberto && (
        <View style={styles.seletorLista}>
          {opcoes.map((opcao) => (
            <Pressable
              key={opcao}
              onPress={() => {
                onChange(opcao);
                setAberto(false);
              }}
              style={({ pressed }) => [
                styles.seletorOpcao,
                (pressed || opcao === valor) && styles.seletorOpcaoAtiva,
              ]}
            >
              <Text style={styles.seletorTexto}>{opcao}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

interface CartaoTurmaProps {
  turma: Turma;
  indice: number;
  onAcessarTurma?: (turma: Turma) => void;
  onAcessarProfessor?: (slugProfessor: string) => void;
}

function CartaoTurma({
  turma,
  indice,
  onAcessarTurma,
  onAcessarProfessor,
}: CartaoTurmaProps) {
  const [hover, setHover] = useState(false);
  const turno = ESTILOS_TURNO[detectarTurno(turma.horario_bruto)];
  const listaProfs =
    turma.professores && turma.professores.length > 0
      ? turma.professores
      : turma.professor
        ? [turma.professor]
        : [];
  const professor = listaProfs[0] ?? null;
  const coDocentes = listaProfs.slice(1);
  const nome = professor?.nome_completo
    ? formatarNomeProfessor(professor.nome_completo)
    : 'Docente a definir';

  const blocos = estruturarHorario(turma.horario_bruto);
  const diasAtivos = new Set(blocos?.flatMap((b) => b.dias) ?? []);

  const ofertadas = turma.vagas_ofertadas;
  const livres = Math.max(0, ofertadas - turma.vagas_ocupadas);
  const ocupacao = ofertadas > 0 ? Math.min(1, turma.vagas_ocupadas / ofertadas) : 0;
  const percentualOcupacao = Math.round(ocupacao * 100);
  const lotada = ofertadas > 0 && livres === 0;
  const corVagas = lotada
    ? theme.colors.danger
    : ocupacao >= 0.8
      ? '#EA580C'
      : theme.colors.secondary;

  return (
    <View
      // @ts-expect-error - eventos de mouse existem apenas no react-native-web
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={[
        styles.cartao,
        Platform.OS !== 'web' && styles.cartaoNativo,
        hover && styles.cartaoHover,
        Platform.OS === 'web'
          ? ({
              animationName: 'cartoonFadeUp',
              animationDuration: '0.4s',
              animationTimingFunction: 'ease',
              animationDelay: `${Math.min(indice, 8) * 0.05}s`,
              animationFillMode: 'both',
            } as object)
          : null,
      ]}
    >
      {/* Faixa superior do turno */}
      <View style={[styles.faixa, { backgroundColor: turno.fundo }]}>
        <View style={styles.faixaEsquerda}>
          <View style={styles.badgeCodigoTurma}>
            <Text style={styles.codigoTurma}>TURMA {turma.codigo_turma}</Text>
          </View>
          {turma.horario_bruto ? (
            <Text style={styles.codigoSigaaHorario} numberOfLines={1}>
              {turma.horario_bruto}
            </Text>
          ) : null}
        </View>

        <View style={[styles.pilulaTurno, { backgroundColor: turno.forte }]}>
          <Text style={[styles.textoPilulaTurno, { color: turno.textoForte }]}>{turno.label}</Text>
        </View>
      </View>

      <View style={styles.corpo}>
        {/* 1. Docente */}
        <Pressable
          disabled={!professor || !onAcessarProfessor}
          onPress={() => professor && onAcessarProfessor?.(professor.slug)}
          style={({ pressed }) => [
            styles.docente,
            professor && onAcessarProfessor && styles.docenteClicavel,
            pressed && styles.docentePressionado,
          ]}
          accessibilityRole="link"
          accessibilityLabel={`Ver perfil de ${nome}`}
        >
          <AvatarDocente
            nome={nome}
            urlFoto={professor?.url_foto}
            tamanho={48}
            indice={indice}
            corBorda={turno.forte}
            espessuraBorda={3}
          />
          <View style={styles.docenteTextos}>
            <Text style={styles.rotuloMini}>
              {coDocentes.length > 0 ? `DOCENTES (${listaProfs.length})` : 'DOCENTE'}
            </Text>
            <Text style={styles.nomeDocente} numberOfLines={2}>
              {nome}
            </Text>
            {professor && onAcessarProfessor ? (
              <Text style={styles.linkPerfil}>Ver avaliações e perfil →</Text>
            ) : null}
          </View>
        </Pressable>

        {coDocentes.length > 0 ? (
          <View style={styles.coDocentesLista}>
            {coDocentes.map((coProf) => {
              const nomeCo = formatarNomeProfessor(coProf.nome_completo);
              return (
                <Pressable
                  key={coProf.slug}
                  disabled={!onAcessarProfessor}
                  onPress={() => onAcessarProfessor?.(coProf.slug)}
                  style={styles.coDocenteChip}
                >
                  <Text style={styles.coDocenteTexto} numberOfLines={1}>
                    + {nomeCo}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* 2. Dias e Horários organizados em linhas claras */}
        <View style={styles.blocoHorario}>
          <Text style={styles.rotulo}>DIAS E HORÁRIO</Text>

          <View style={styles.semana}>
            {DIAS_SEMANA.map((dia) => {
              const ativo = diasAtivos.has(dia);
              return (
                <View
                  key={dia}
                  style={[
                    styles.dia,
                    ativo && { backgroundColor: turno.forte, borderColor: theme.colors.dark },
                  ]}
                >
                  <Text style={[styles.textoDia, ativo && { color: turno.textoForte }]}>{dia}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.listaHorarios}>
            {blocos && blocos.length > 0 ? (
              blocos.map((b, i) => (
                <View key={i} style={styles.linhaHorarioItem}>
                  <View style={[styles.tagDiasHorario, { backgroundColor: turno.fundo }]}>
                    <Text style={styles.textoTagDiasHorario}>{b.dias.join(' · ')}</Text>
                  </View>
                  <Text style={styles.faixaHoraria}>
                    {b.inicio} – {b.fim}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.faixaHoraria}>{turma.horario_bruto || 'A definir'}</Text>
            )}
          </View>
        </View>

        {/* 3. Local / Sala com espaço dedicado */}
        <View style={styles.blocoLocal}>
          <View style={styles.iconeLocalBox}>
            <IconeLocal tamanho={15} cor={theme.colors.dark} />
          </View>
          <View style={styles.textosLocal}>
            <Text style={styles.rotuloMini}>LOCAL / SALA</Text>
            <Text style={styles.textoLocal} numberOfLines={2}>
              {turma.local_sala || 'Local a definir'}
            </Text>
          </View>
        </View>

        {/* 4. Disponibilidade de Vagas */}
        <View style={styles.blocoVagas}>
          <View style={styles.linhaVagas}>
            <Text style={[styles.vagasLivres, { color: corVagas }]}>
              {lotada
                ? 'Turma lotada'
                : ofertadas === 0
                  ? 'Vagas não informadas'
                  : `${livres} ${livres === 1 ? 'vaga livre' : 'vagas livres'}`}
            </Text>
            <Text style={styles.ocupadas}>
              {turma.vagas_ocupadas}/{ofertadas} ({percentualOcupacao}%)
            </Text>
          </View>

          <View style={styles.barra}>
            <View
              style={[
                styles.barraPreenchida,
                { width: `${ocupacao * 100}%`, backgroundColor: corVagas },
              ]}
            />
          </View>
        </View>

        {/* 5. Botão de ação em largura total no rodapé */}
        {onAcessarTurma && (
          <View style={styles.rodapeAcao}>
            <CartoonButton
              variant="primary"
              size="sm"
              style={styles.botaoDetalhesFull}
              onPress={() => onAcessarTurma(turma)}
              accessibilityLabel={`Ver detalhes da turma ${turma.codigo_turma}`}
            >
              VER DETALHES DA TURMA →
            </CartoonButton>
          </View>
        )}
      </View>
    </View>
  );
}

function CartaoSigaa({ isMobile }: { isMobile: boolean }) {
  return (
    <View style={[styles.bannerSigaa, isMobile && styles.bannerSigaaMobile]}>
      <View style={styles.bannerSigaaEsquerda}>
        <View style={styles.tagOficialSigaa}>
          <Text style={styles.textoTagOficialSigaa}>SIGAA UNB</Text>
        </View>
        <View style={styles.bannerSigaaTextos}>
          <Text style={styles.tituloSigaa}>Consultar oferta oficial no portal acadêmico</Text>
          <Text style={styles.descricaoSigaa}>
            Veja reservas de vagas por curso, lista de espera e ementa oficial direto no SIGAA.
          </Text>
        </View>
      </View>
      <CartoonButton
        variant="secondary"
        size="md"
        showSlideArrow
        onPress={() => Linking.openURL(URL_TURMAS_SIGAA)}
      >
        ABRIR NO SIGAA
      </CartoonButton>
    </View>
  );
}

function AvisoTurmas({ texto, onLimpar }: { texto: string; onLimpar?: () => void }) {
  return (
    <View style={styles.aviso}>
      <Text style={styles.textoAviso}>{texto}</Text>
      {onLimpar && (
        <Pressable onPress={onLimpar} style={styles.botaoAvisoLimpar}>
          <Text style={styles.textoBotaoAvisoLimpar}>Limpar filtros</Text>
        </Pressable>
      )}
    </View>
  );
}

const cursor = Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {};

const styles = StyleSheet.create({
  faixaExterna: {
    width: '100%',
    backgroundColor: theme.colors.secondary,
  },
  secao: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    gap: 24,
    paddingTop: 44,
    paddingBottom: 48,
    paddingHorizontal: 32,
  },
  secaoMobile: {
    paddingTop: 28,
    paddingBottom: 34,
    paddingHorizontal: 16,
  },
  cabecalhoBloco: {
    gap: 16,
    zIndex: 10,
  },
  divisorCabecalho: {
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  barraFiltros: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  barraFiltrosMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  campoBusca: {
    flexGrow: 1,
    flexBasis: 260,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  inputBusca: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.dark,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  botaoLimparInput: {
    paddingHorizontal: 4,
    ...cursor,
  },
  limpar: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 11,
    paddingVertical: 7,
    ...cursor,
  },
  chipAtivo: {
    backgroundColor: theme.colors.dark,
  },
  chipVagasAtivo: {
    backgroundColor: theme.colors.warning,
  },
  ponto: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  textoChip: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  textoChipAtivo: {
    color: theme.colors.white,
  },
  textoChipVagasAtivo: {
    color: theme.colors.dark,
  },
  badgeChipCount: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.lightGray,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 2,
  },
  badgeChipCountAtivo: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'transparent',
  },
  textoChipCount: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
  },
  textoChipCountAtivo: {
    color: theme.colors.white,
  },
  rodapeFiltros: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.28)',
  },
  textoResultadoFiltro: {
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  destaqueResultado: {
    fontWeight: '900',
    color: theme.colors.white,
  },
  botaoResetarFiltros: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...cursor,
  },
  textoResetarFiltros: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  seletor: {
    position: 'relative',
    zIndex: 20,
  },
  seletorBotao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 14,
    paddingVertical: 9,
    ...cursor,
  },
  seletorTexto: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  seletorLista: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
  },
  seletorOpcao: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...cursor,
  },
  seletorOpcaoAtiva: {
    backgroundColor: theme.colors.beige,
  },
  grade: {
    width: '100%',
    gap: 20,
  },

  // Card de turma limpo (sem shadow)
  cartao: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? ({ transition: 'transform 0.16s ease' } as object)
      : {}),
  },
  cartaoNativo: {
    width: '100%',
  },
  cartaoHover: {
    ...(Platform.OS === 'web'
      ? ({ transform: 'translateY(-3px)' } as object)
      : {}),
  },
  faixa: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  faixaEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  badgeCodigoTurma: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
  },
  codigoTurma: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  codigoSigaaHorario: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
    opacity: 0.75,
  },
  pilulaTurno: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 2,
  },
  textoPilulaTurno: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  corpo: {
    padding: 16,
    gap: 14,
    flexGrow: 1,
  },
  docente: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 6,
    margin: -6,
    borderRadius: 4,
  },
  docenteClicavel: {
    ...cursor,
  },
  docentePressionado: {
    backgroundColor: theme.colors.background,
  },
  coDocentesLista: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: -6,
  },
  coDocenteChip: {
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  coDocenteTexto: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  docenteTextos: {
    flex: 1,
    gap: 2,
  },
  rotuloMini: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.gray,
    letterSpacing: 0.8,
  },
  nomeDocente: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 20,
  },
  linkPerfil: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.secondary,
    marginTop: 1,
  },

  /* Bloco de Dias e Horário melhorado */
  blocoHorario: {
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.lightGray,
  },
  rotulo: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.8,
  },
  semana: {
    flexDirection: 'row',
    gap: 4,
  },
  dia: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    borderWidth: 1.5,
    borderColor: theme.colors.lightGray,
    backgroundColor: theme.colors.background,
    borderRadius: 2,
  },
  textoDia: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.gray,
  },
  listaHorarios: {
    gap: 6,
    marginTop: 2,
  },
  linhaHorarioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.lightGray,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  tagDiasHorario: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 2,
  },
  textoTagDiasHorario: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  faixaHoraria: {
    fontSize: 15.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.2,
  },

  /* Bloco dedicado para Sala / Local */
  blocoLocal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.lightGray,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  iconeLocalBox: {
    width: 28,
    height: 28,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosLocal: {
    flex: 1,
    gap: 1,
  },
  textoLocal: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
    lineHeight: 17,
  },

  /* Bloco de Vagas */
  blocoVagas: {
    gap: 6,
    paddingTop: 4,
    marginTop: 'auto',
  },
  linhaVagas: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  ocupadas: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.text.secondary,
  },
  vagasLivres: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  barra: {
    height: 9,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.background,
    overflow: 'hidden',
  },
  barraPreenchida: {
    height: '100%',
  },
  rodapeAcao: {
    paddingTop: 6,
  },
  botaoDetalhesFull: {
    width: '100%',
  },

  /* Rodapé SIGAA integrado sem sombra */
  bannerSigaa: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 16,
  },
  bannerSigaaMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  bannerSigaaEsquerda: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  tagOficialSigaa: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 2,
  },
  textoTagOficialSigaa: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.8,
  },
  bannerSigaaTextos: {
    flex: 1,
    gap: 2,
  },
  tituloSigaa: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  descricaoSigaa: {
    fontSize: 12.5,
    color: theme.colors.text.secondary,
    lineHeight: 18,
  },
  aviso: {
    width: '100%',
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  textoAviso: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  botaoAvisoLimpar: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    ...cursor,
  },
  textoBotaoAvisoLimpar: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
});