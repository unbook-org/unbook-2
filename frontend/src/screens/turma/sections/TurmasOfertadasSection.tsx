import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Scale } from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { CartaoTurmaUnificado } from '../../../components/CartaoTurmaUnificado';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import { theme } from '../../../constants/theme';
import type { MateriaDetalhe, Turma } from '../../../types/materia';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { estruturarHorario, semestreAtual } from '../../../utils/horario';
import { sombra } from '../../materia/estilos';
import { TituloSecao } from '../../materia/sections/TituloSecao';

interface TurmasOfertadasSectionProps {
  materia?: MateriaDetalhe;
  turmas: Turma[];
  todasTurmasMateria?: Turma[];
  departamentoNome?: string | null;
  turmaDestaqueId?: string | null;
  onIrParaGrade?: () => void;
}

const DIAS_SEMANA = [
  { sigla: 'SEG', label: 'Seg' },
  { sigla: 'TER', label: 'Ter' },
  { sigla: 'QUA', label: 'Qua' },
  { sigla: 'QUI', label: 'Qui' },
  { sigla: 'SEX', label: 'Sex' },
  { sigla: 'SÁB', label: 'Sáb' },
] as const;

const NOMES_DIAS: Record<string, string> = {
  SEG: 'Segunda',
  TER: 'Terça',
  QUA: 'Quarta',
  QUI: 'Quinta',
  SEX: 'Sexta',
  'SÁB': 'Sábado',
};

function resumirDiasTitulo(horarioBruto: string): string {
  const blocos = estruturarHorario(horarioBruto);
  if (!blocos || blocos.length === 0) return 'Horário a definir';
  const unicos = [...new Set(blocos.flatMap((b) => b.dias))];
  if (unicos.length === 0) return 'Horário a definir';
  const nomes = unicos.map((d) => NOMES_DIAS[d] ?? d);
  if (nomes.length === 1) return nomes[0];
  if (nomes.length === 2) return `${nomes[0]} e ${nomes[1].toLowerCase()}`;
  return nomes.join(', ');
}

function resumirFaixaHora(horarioBruto: string): string {
  const blocos = estruturarHorario(horarioBruto);
  if (!blocos || blocos.length === 0) return horarioBruto || 'A definir';
  const primeiro = blocos[0];
  return `${primeiro.inicio} às ${primeiro.fim}`;
}

export function TurmasOfertadasSection({
  materia,
  turmas,
  todasTurmasMateria,
  departamentoNome,
  turmaDestaqueId,
  onIrParaGrade,
}: TurmasOfertadasSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isDesktop = width >= 1040;

  const semestres = useMemo(() => {
    const unicos = [...new Set(turmas.map((t) => t.semestre))];
    return unicos.length > 0 ? unicos.sort().reverse() : [semestreAtual()];
  }, [turmas]);

  const [semestreSel, setSemestreSel] = useState(semestres[0]);
  const semestreAtivo = semestres.includes(semestreSel) ? semestreSel : semestres[0];
  const [modoCompararDocentes, setModoCompararDocentes] = useState(false);

  const turmasDoSemestre = useMemo(
    () => turmas.filter((t) => t.semestre === semestreAtivo),
    [turmas, semestreAtivo],
  );

  const outrasTurmasOutrosProfs = useMemo(() => {
    if (!todasTurmasMateria) return [];
    const idsDocente = new Set(turmasDoSemestre.map((t) => t.id));
    return todasTurmasMateria.filter(
      (t) => t.semestre === semestreAtivo && !idsDocente.has(t.id),
    );
  }, [todasTurmasMateria, turmasDoSemestre, semestreAtivo]);

  const [salvasIds, setSalvasIds] = useState<string[]>([]);
  const [compararIds, setCompararIds] = useState<string[]>([]);

  const toggleSalvar = (id: string) => {
    setSalvasIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleComparar = (id: string) => {
    setCompararIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const turmasComparadas = useMemo(
    () => turmasDoSemestre.filter((t) => compararIds.includes(t.id)),
    [turmasDoSemestre, compararIds],
  );

  return (
    <ScrollRevealView style={styles.faixa}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        {/* Cabeçalho com TituloSecao */}
        <TituloSecao
          tag="02 / HORÁRIOS DO DOCENTE"
          corTag={theme.colors.warning}
          corTextoTag={theme.colors.dark}
          titulo="Turmas e horários ofertados"
          subtitulo="Confira os horários e vagas das turmas deste professor antes de adicionar à sua grade."
          temaEscuro={true}
          acessorio={
            <View style={styles.acessoriosRow}>
              {outrasTurmasOutrosProfs.length > 0 ? (
                <Pressable
                  onPress={() => setModoCompararDocentes((prev) => !prev)}
                  style={[
                    styles.semPill,
                    styles.btnCompararProfs,
                    modoCompararDocentes && styles.semPillAtivo,
                  ]}
                >
                  <Scale size={14} color={theme.colors.dark} strokeWidth={2.4} />
                  <Text style={styles.semPillTxt}>
                    {modoCompararDocentes
                      ? 'Fechar comparativo entre docentes'
                      : `Comparar com outros docentes (${outrasTurmasOutrosProfs.length})`}
                  </Text>
                </Pressable>
              ) : null}
              {semestres.length > 1
                ? semestres.map((sem) => {
                    const ativo = sem === semestreAtivo;
                    return (
                      <Pressable
                        key={sem}
                        onPress={() => setSemestreSel(sem)}
                        style={[styles.semPill, ativo && styles.semPillAtivo]}
                      >
                        <Text style={[styles.semPillTxt, ativo && styles.semPillTxtAtivo]}>
                          {sem}
                        </Text>
                      </Pressable>
                    );
                  })
                : null}
            </View>
          }
        />

        {/* Modo tela dividida: este docente vs outros docentes */}
        {modoCompararDocentes && outrasTurmasOutrosProfs.length > 0 ? (
          <View
            style={[
              styles.splitCompareGrid,
              Platform.OS === 'web'
                ? ({
                    display: 'grid',
                    gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                    gap: '20px',
                    alignItems: 'start',
                  } as object)
                : null,
            ]}
          >
            <View style={styles.splitColumn}>
              <Text style={styles.splitColHeader}>TURMAS DESTE DOCENTE</Text>
              <View style={styles.splitCardsList}>
                {turmasDoSemestre.map((turma) => (
                  <CartaoTurmaUnificado
                    key={turma.id}
                    codigoTurma={turma.codigo_turma}
                    semestre={turma.semestre}
                    horarioBruto={turma.horario_bruto}
                    localSala={turma.local_sala}
                    vagasOfertadas={turma.vagas_ofertadas}
                    vagasOcupadas={turma.vagas_ocupadas}
                  />
                ))}
              </View>
            </View>

            <View style={styles.splitColumn}>
              <Text style={styles.splitColHeader}>OUTROS DOCENTES NA MATÉRIA</Text>
              <View style={styles.splitCardsList}>
                {outrasTurmasOutrosProfs.map((turma) => {
                  const profs =
                    turma.professores && turma.professores.length > 0
                      ? turma.professores
                      : turma.professor
                        ? [turma.professor]
                        : [];
                  const nomes = profs
                    .map((p) => formatarNomeProfessor(p.nome_completo))
                    .join(' + ');
                  return (
                    <CartaoTurmaUnificado
                      key={turma.id}
                      codigoTurma={turma.codigo_turma}
                      semestre={turma.semestre}
                      horarioBruto={turma.horario_bruto}
                      localSala={turma.local_sala}
                      vagasOfertadas={turma.vagas_ofertadas}
                      vagasOcupadas={turma.vagas_ocupadas}
                      professores={profs}
                      tituloTopo={nomes ? `OFERTA DE ${nomes.toUpperCase()}` : undefined}
                    />
                  );
                })}
              </View>
            </View>
          </View>
        ) : turmasDoSemestre.length === 0 ? (
          <View style={styles.vazioBox}>
            <Text style={styles.vazioTexto}>
              Nenhuma turma registrada para o semestre {semestreAtivo}.
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.cardsGrid,
              Platform.OS === 'web'
                ? ({
                    display: 'grid',
                    gridTemplateColumns: isDesktop
                      ? 'repeat(3, minmax(0, 1fr))'
                      : isMobile
                        ? '1fr'
                        : 'repeat(2, minmax(0, 1fr))',
                    gap: '18px',
                  } as object)
                : null,
            ]}
          >
            {turmasDoSemestre.map((turma) => {
              const salva = salvasIds.includes(turma.id);
              const emComparacao = compararIds.includes(turma.id);
              const destaque = turma.id === turmaDestaqueId;

              return (
                <CartaoTurmaUnificado
                  key={turma.id}
                  codigoTurma={turma.codigo_turma}
                  semestre={turma.semestre}
                  horarioBruto={turma.horario_bruto}
                  localSala={turma.local_sala}
                  vagasOfertadas={turma.vagas_ofertadas}
                  vagasOcupadas={turma.vagas_ocupadas}
                  destaque={destaque}
                  rodapeCustomizado={
                    <View style={styles.acoesRow}>
                      <CartoonButton
                        variant={salva ? 'warning' : 'secondary'}
                        size="sm"
                        style={styles.acaoBtn}
                        onPress={() => {
                          toggleSalvar(turma.id);
                          if (!salva && onIrParaGrade) {
                            // Mantém toggle local; botão da grade fica disponível na navbar
                          }
                        }}
                      >
                        {salva ? '✓ Salva na grade' : 'Salvar na grade'}
                      </CartoonButton>

                      <CartoonButton
                        variant={emComparacao ? 'primary' : 'white'}
                        size="sm"
                        style={styles.acaoBtn}
                        onPress={() => toggleComparar(turma.id)}
                      >
                        {emComparacao ? '✓ Comparando' : 'Comparar turmas'}
                      </CartoonButton>
                    </View>
                  }
                />
              );
            })}
          </View>
        )}

        {/* Drawer de comparação quando 2 turmas selecionadas */}
        {turmasComparadas.length === 2 ? (
          <View style={styles.comparadorBox}>
            <View style={styles.comparadorHeader}>
              <View style={styles.comparadorTituloRow}>
                <Scale size={16} color={theme.colors.dark} strokeWidth={2.5} />
                <Text style={styles.comparadorTitulo}>
                  COMPARAÇÃO DIRETA ({turmasComparadas[0].codigo_turma} vs{' '}
                  {turmasComparadas[1].codigo_turma})
                </Text>
              </View>
              <Pressable onPress={() => setCompararIds([])}>
                <Text style={styles.comparadorFechar}>Limpar</Text>
              </Pressable>
            </View>
            <View style={styles.comparadorGrid}>
              {turmasComparadas.map((t) => (
                <View key={t.id} style={styles.comparadorCol}>
                  <Text style={styles.comparadorColTitle}>Turma {t.codigo_turma}</Text>
                  <Text style={styles.comparadorLinha}>
                    {resumirDiasTitulo(t.horario_bruto)} • {resumirFaixaHora(t.horario_bruto)}
                  </Text>
                  <Text style={styles.comparadorLinha}>
                    {t.local_sala?.trim() || 'A definir'}
                  </Text>
                  <Text style={styles.comparadorLinha}>
                    {t.vagas_ocupadas}/{t.vagas_ofertadas} vagas preenchidas
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </ScrollRevealView>
  );
}

const styles = StyleSheet.create({
  faixa: {
    width: '100%',
    backgroundColor: theme.colors.secondary,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.dark,
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 36,
    gap: 20,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 26,
  },
  cabecalho: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 14,
  },
  cabecalhoEsquerda: {
    gap: 4,
    flex: 1,
    minWidth: 240,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.gray,
    letterSpacing: 0.9,
  },
  titulo: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.5,
  },
  tituloMobile: {
    fontSize: 24,
  },
  subtitulo: {
    fontSize: 13.5,
    fontWeight: '600',
    color: theme.colors.darkCharcoal,
  },
  semestresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  acessoriosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  btnCompararProfs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  splitCompareGrid: {
    gap: 20,
  },
  splitColumn: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 14,
    gap: 12,
  },
  splitColHeader: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.8,
  },
  splitCardsList: {
    gap: 14,
  },
  semPill: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    ...sombra(2),
  },
  semPillAtivo: {
    backgroundColor: theme.colors.warning,
  },
  semPillTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  semPillTxtAtivo: {
    color: theme.colors.dark,
  },
  vazioBox: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
  },
  vazioTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  cardsGrid: {
    gap: 18,
  },
  ofertaCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 20,
    gap: 14,
    ...sombra(5),
  },
  ofertaCardDestaque: {
    borderColor: theme.colors.secondary,
  },
  cardTopoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ofertaBadge: {
    backgroundColor: '#E6F5EE',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  ofertaBadgeTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.6,
  },
  codigoTurmaTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.gray,
  },
  horarioRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  diasTitulo: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  horaDestaque: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  diasGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  diaPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    backgroundColor: '#F5F5F4',
  },
  diaPillAtivo: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.dark,
  },
  diaPillTxt: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  diaPillTxtAtivo: {
    color: theme.colors.white,
    fontWeight: '900',
  },
  infoBoxesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  infoBoxesRowMobile: {
    flexDirection: 'column',
  },
  infoBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    padding: 12,
    gap: 4,
  },
  infoBoxKicker: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.gray,
    letterSpacing: 0.6,
  },
  infoBoxValor: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  vagasTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 2,
  },
  vagasFill: {
    height: '100%',
    backgroundColor: theme.colors.secondary,
    borderRadius: 3,
  },
  infoBoxSub: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.gray,
  },
  acoesRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  acaoBtn: {
    flex: 1,
  },
  comparadorBox: {
    backgroundColor: '#FEF9C3',
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 16,
    gap: 12,
    ...sombra(4),
  },
  comparadorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  comparadorTituloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  comparadorTitulo: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  comparadorFechar: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.danger,
    textDecorationLine: 'underline',
  },
  comparadorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  comparadorCol: {
    flex: 1,
    minWidth: 220,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 12,
    gap: 4,
  },
  comparadorColTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  comparadorLinha: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
});
