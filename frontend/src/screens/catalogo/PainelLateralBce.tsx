import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ArrowRight,
  BookOpen,
  Box,
  GitBranch,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import { CartoonButton } from '../../components/CartoonButton';
import { SeletorDepartamento } from '../../components/SeletorDepartamento';
import {
  OPCOES_CARGA_HORARIA,
  OPCOES_NIVEL_ENSINO,
} from '../../constants/filtrosBusca';
import { theme } from '../../constants/theme';
import type {
  AutocompleteMateriaItem,
  CursoResumo,
} from '../../services/api';
import type { DepartamentoOpcao } from '../../types/materia';
import {
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
} from '../../utils/formatadorTexto';
import { estiloNivelEnsino } from '../../utils/nivelEnsino';
import { sombra } from '../materia/estilos';
import type { CampusFiltroCatalogo } from './catalogoData';

export type ItemPreviewBce =
  | { tipo: 'materia'; dados: AutocompleteMateriaItem }
  | { tipo: 'curso'; dados: CursoResumo }
  | null;

export type FiltroTipoAcervo = 'tudo' | 'livros' | 'caixas';

const OPCOES_CAMPUS: { id: CampusFiltroCatalogo; label: string }[] = [
  { id: 'TODOS', label: 'Todos' },
  { id: 'DARCY', label: 'Darcy' },
  { id: 'FGA', label: 'FCTE' },
  { id: 'FCE', label: 'FCE' },
  { id: 'FUP', label: 'FUP' },
];

export interface PainelLateralBceProps {
  inputTermo: string;
  onChangeTermo: (val: string) => void;
  onSubmitBusca: () => void;
  tipoAcervo: FiltroTipoAcervo;
  onChangeTipoAcervo: (tipo: FiltroTipoAcervo) => void;
  campusFiltro: CampusFiltroCatalogo;
  onChangeCampus: (campus: CampusFiltroCatalogo) => void;
  departamentos: DepartamentoOpcao[];
  carregandoDepartamentos: boolean;
  erroDepartamentos: string | null;
  departamentoId: string | null;
  onChangeDepartamento: (id: string | null) => void;
  nivelEnsino: string | null;
  onChangeNivel: (slug: string | null) => void;
  cargaHoraria: string | null;
  onChangeCargaHoraria: (valor: string | null) => void;
  filtrosAtivosCount: number;
  onLimparFiltros: () => void;
  itemPreview: ItemPreviewBce;
  previewFixado: boolean;
  onLimparPreviewFixado: () => void;
  cursoDestaque?: CursoResumo | null;
  onAbrirMateria: (materia: AutocompleteMateriaItem) => void;
  onAbrirCurso: (curso: CursoResumo) => void;
}

export function PainelLateralBce({
  inputTermo,
  onChangeTermo,
  onSubmitBusca,
  tipoAcervo,
  onChangeTipoAcervo,
  campusFiltro,
  onChangeCampus,
  departamentos,
  carregandoDepartamentos,
  erroDepartamentos,
  departamentoId,
  onChangeDepartamento,
  nivelEnsino,
  onChangeNivel,
  cargaHoraria,
  onChangeCargaHoraria,
  filtrosAtivosCount,
  onLimparFiltros,
  itemPreview,
  previewFixado,
  onLimparPreviewFixado,
  cursoDestaque,
  onAbrirMateria,
  onAbrirCurso,
}: PainelLateralBceProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [mostrarExtras, setMostrarExtras] = useState(false);

  return (
    <View style={styles.panel}>
      {/* Bloco 1: Buscador e Filtros */}
      <View style={styles.section}>
        <View style={styles.sectionTitleRow}>
          <Search size={15} color={theme.colors.dark} strokeWidth={2.6} />
          <Text style={styles.sectionTitle}>BUSCAR NO ACERVO</Text>
          {filtrosAtivosCount > 0 ? (
            <Pressable onPress={onLimparFiltros} style={styles.limparLink}>
              <Text style={styles.limparLinkTxt}>Limpar ({filtrosAtivosCount})</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.searchBox}>
          <TextInput
            value={inputTermo}
            onChangeText={onChangeTermo}
            onSubmitEditing={onSubmitBusca}
            placeholder="Código, matéria ou curso..."
            placeholderTextColor="#9CA3AF"
            style={[styles.searchInput, isMobile && styles.searchInputMobile]}
            returnKeyType="search"
            autoCorrect={false}
          />
          {inputTermo.length > 0 ? (
            <Pressable
              onPress={() => onChangeTermo('')}
              accessibilityLabel="Limpar termo"
              style={styles.iconBtn}
            >
              <X size={14} color="#6B7280" strokeWidth={2.5} />
            </Pressable>
          ) : null}
          <Pressable onPress={onSubmitBusca} style={styles.buscarMiniBtn}>
            <ArrowRight size={14} color={theme.colors.white} strokeWidth={2.6} />
          </Pressable>
        </View>

        {/* Tipo: Tudo / Matérias / Cursos */}
        <View style={styles.tipoRow}>
          {(
            [
              { id: 'tudo', label: 'Tudo' },
              { id: 'livros', label: 'Matérias' },
              { id: 'caixas', label: 'Cursos' },
            ] as { id: FiltroTipoAcervo; label: string }[]
          ).map((op) => {
            const ativo = tipoAcervo === op.id;
            return (
              <Pressable
                key={op.id}
                onPress={() => onChangeTipoAcervo(op.id)}
                style={[styles.tipoBtn, ativo && styles.tipoBtnAtivo]}
              >
                <Text style={[styles.tipoTxt, ativo && styles.tipoTxtAtivo]}>
                  {op.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Campus */}
        <View style={styles.chipsWrap}>
          {OPCOES_CAMPUS.map((c) => {
            const ativo = campusFiltro === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => onChangeCampus(c.id)}
                style={[styles.chip, ativo && styles.chipAtivo]}
              >
                <Text style={[styles.chipTxt, ativo && styles.chipTxtAtivo]}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Filtros avançados */}
        <Pressable
          onPress={() => setMostrarExtras((v) => !v)}
          style={styles.extrasToggle}
        >
          <SlidersHorizontal size={13} color={theme.colors.dark} strokeWidth={2.4} />
          <Text style={styles.extrasToggleTxt}>
            {mostrarExtras ? 'Ocultar filtros avançados' : 'Mais filtros (Depto / Nível / CH)'}
          </Text>
        </Pressable>

        {mostrarExtras ? (
          <View style={styles.extrasBody}>
            <View style={styles.extraField}>
              <Text style={styles.extraLabel}>DEPARTAMENTO</Text>
              <SeletorDepartamento
                departamentos={departamentos}
                selecionadoId={departamentoId}
                onSelecionar={onChangeDepartamento}
                carregando={carregandoDepartamentos}
                erro={erroDepartamentos}
              />
            </View>

            <View style={styles.extraField}>
              <Text style={styles.extraLabel}>NÍVEL DE ENSINO</Text>
              <View style={styles.chipsWrap}>
                {OPCOES_NIVEL_ENSINO.map((opcao) => {
                  const ativo = nivelEnsino === opcao.slug;
                  return (
                    <Pressable
                      key={opcao.slug ?? 'todos'}
                      onPress={() =>
                        onChangeNivel(ativo && opcao.slug !== null ? null : opcao.slug)
                      }
                      style={[styles.chipMini, ativo && styles.chipAtivo]}
                    >
                      <Text style={[styles.chipMiniTxt, ativo && styles.chipTxtAtivo]}>
                        {opcao.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.extraField}>
              <Text style={styles.extraLabel}>CARGA HORÁRIA</Text>
              <View style={styles.chipsWrap}>
                {OPCOES_CARGA_HORARIA.map((opcao) => {
                  const ativo = cargaHoraria === opcao.valor;
                  return (
                    <Pressable
                      key={opcao.valor ?? 'todas'}
                      onPress={() =>
                        onChangeCargaHoraria(ativo && opcao.valor !== null ? null : opcao.valor)
                      }
                      style={[styles.chipMini, ativo && styles.chipPurpleAtivo]}
                    >
                      <Text style={[styles.chipMiniTxt, ativo && styles.chipTxtAtivo]}>
                        {opcao.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.divider} />

      {/* Bloco 2: Ficha Catalográfica (Exibidor antes de avançar) */}
      <View style={styles.section}>
        <View style={styles.sectionTitleRow}>
          <BookOpen size={15} color={theme.colors.dark} strokeWidth={2.6} />
          <Text style={styles.sectionTitle}>FICHA CATALOGRÁFICA</Text>
          {previewFixado ? (
            <Pressable onPress={onLimparPreviewFixado} style={styles.iconBtn}>
              <X size={14} color={theme.colors.dark} strokeWidth={2.6} />
            </Pressable>
          ) : null}
        </View>

        {itemPreview === null ? (
          <View style={styles.fichaVazia}>
            <Text style={styles.fichaVaziaTitle}>Selecione uma matéria ou curso</Text>
            <Text style={styles.fichaVaziaDesc}>
              Passe o mouse ou clique em qualquer item das prateleiras para ver os detalhes aqui antes de abrir.
            </Text>

            {cursoDestaque ? (
              <Pressable
                onPress={() => onAbrirCurso(cursoDestaque)}
                style={styles.atalhoCard}
              >
                <View style={styles.atalhoBadge}>
                  <GitBranch size={12} color={theme.colors.white} strokeWidth={2.5} />
                  <Text style={styles.atalhoBadgeTxt}>DESTAQUE</Text>
                </View>
                <Text style={styles.atalhoNome} numberOfLines={2}>
                  {cursoDestaque.nome}
                </Text>
                <Text style={styles.atalhoCta}>Abrir fluxograma →</Text>
              </Pressable>
            ) : null}
          </View>
        ) : itemPreview.tipo === 'materia' ? (
          (() => {
            const mat = itemPreview.dados;
            const nivelObj = estiloNivelEnsino(mat.nivel_de_ensino, mat.nome);
            const depto = mat.departamento
              ? formatarNomeDepartamentoLimpo(mat.departamento.nome)
              : 'UnB';
            return (
              <View style={styles.fichaCard}>
                <View style={[styles.fichaFaixa, { backgroundColor: theme.colors.primary }]} />
                <View style={styles.fichaBody}>
                  <View style={styles.fichaBadges}>
                    <View style={styles.fichaCodTag}>
                      <Text style={styles.fichaCodTagTxt}>MATÉRIA · {mat.codigo_materia}</Text>
                    </View>
                    <View
                      style={[
                        styles.fichaNivelTag,
                        { backgroundColor: nivelObj.bg, borderColor: nivelObj.borda },
                      ]}
                    >
                      <Text style={[styles.fichaNivelTxt, { color: nivelObj.corTexto }]}>
                        {nivelObj.rotulo}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.fichaTitulo}>
                    {formatarNomeProfessor(mat.nome)}
                  </Text>
                  <Text style={styles.fichaSub}>{depto}</Text>

                  <View style={styles.metricasGrid}>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{mat.creditos}</Text>
                      <Text style={styles.metricaLbl}>CRÉDITOS</Text>
                    </View>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{mat.carga_horaria}h</Text>
                      <Text style={styles.metricaLbl}>CARGA H.</Text>
                    </View>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{mat.total_turmas ?? 0}</Text>
                      <Text style={styles.metricaLbl}>TURMAS</Text>
                    </View>
                  </View>

                  <Text style={styles.fichaNota}>
                    Abra o livro para ver ementa completa, docentes, pré-requisitos e avaliações reais.
                  </Text>

                  <CartoonButton
                    variant="primary"
                    size="sm"
                    fullWidth
                    rightIcon={<ArrowRight size={14} color={theme.colors.white} strokeWidth={2.5} />}
                    onPress={() => onAbrirMateria(mat)}
                  >
                    Abrir página da matéria
                  </CartoonButton>
                </View>
              </View>
            );
          })()
        ) : (
          (() => {
            const curso = itemPreview.dados;
            return (
              <View style={styles.fichaCard}>
                <View style={[styles.fichaFaixa, { backgroundColor: theme.colors.secondary }]} />
                <View style={styles.fichaBody}>
                  <View style={styles.fichaBadges}>
                    <View style={styles.fichaCodTag}>
                      <Box size={10} color={theme.colors.white} strokeWidth={2.5} />
                      <Text style={styles.fichaCodTagTxt}>CURSO · {curso.codigo}</Text>
                    </View>
                    {curso.periodo_entrada_vigor ? (
                      <View style={styles.fichaVigorTag}>
                        <Text style={styles.fichaVigorTxt}>
                          VIGOR {curso.periodo_entrada_vigor}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.fichaTitulo}>{curso.nome}</Text>
                  <Text style={styles.fichaSub}>
                    {[
                      curso.departamento?.codigo,
                      curso.grau,
                      curso.turno,
                      curso.modalidade,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>

                  <View style={styles.metricasGrid}>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{curso.total_obrigatorias}</Text>
                      <Text style={styles.metricaLbl}>OBRIG.</Text>
                    </View>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{curso.total_optativas}</Text>
                      <Text style={styles.metricaLbl}>OPTAT.</Text>
                    </View>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>
                        {curso.prazo_medio ? `${curso.prazo_medio}s` : '—'}
                      </Text>
                      <Text style={styles.metricaLbl}>PRAZO</Text>
                    </View>
                  </View>

                  {curso.ch_total_minima > 0 ? (
                    <Text style={styles.fichaNota}>
                      Carga horária mínima total: {curso.ch_total_minima}h ({curso.ch_obrigatoria}h obrig. + {curso.ch_optativa_minima}h opt.).
                    </Text>
                  ) : null}

                  <CartoonButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    leftIcon={<GitBranch size={14} color={theme.colors.white} strokeWidth={2.5} />}
                    onPress={() => onAbrirCurso(curso)}
                  >
                    Abrir fluxograma completo
                  </CartoonButton>
                </View>
              </View>
            );
          })()
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: '100%',
    backgroundColor: '#FAF7EE',
    padding: 18,
    gap: 16,
  },
  section: {
    gap: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  limparLink: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  limparLinkTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.danger,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: theme.colors.dark,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  searchInputMobile: {
    fontSize: 16,
  },
  iconBtn: {
    padding: 4,
  },
  buscarMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 2,
    backgroundColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipoRow: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
  },
  tipoBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    backgroundColor: theme.colors.white,
  },
  tipoBtnAtivo: {
    backgroundColor: theme.colors.dark,
  },
  tipoTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  tipoTxtAtivo: {
    color: theme.colors.white,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  chip: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chipMini: {
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  chipAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  chipPurpleAtivo: {
    backgroundColor: '#7C3AED',
  },
  chipTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  chipMiniTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  chipTxtAtivo: {
    color: theme.colors.white,
  },
  extrasToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  extrasToggleTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: '#374151',
    textDecorationLine: 'underline',
  },
  extrasBody: {
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(31,31,31,0.14)',
  },
  extraField: {
    gap: 5,
  },
  extraLabel: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.6,
  },
  divider: {
    height: 2,
    backgroundColor: theme.colors.dark,
  },
  fichaVazia: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.dark,
    borderRadius: 3,
    padding: 16,
    gap: 8,
  },
  fichaVaziaTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  fichaVaziaDesc: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    color: '#4B5563',
  },
  atalhoCard: {
    marginTop: 4,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 3,
    padding: 10,
    gap: 4,
  },
  atalhoBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  atalhoBadgeTxt: {
    fontSize: 8.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  atalhoNome: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  atalhoCta: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  fichaCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
    ...sombra(3),
  },
  fichaFaixa: {
    height: 6,
    width: '100%',
  },
  fichaBody: {
    padding: 14,
    gap: 10,
  },
  fichaBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  fichaCodTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
  },
  fichaCodTagTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  fichaNivelTag: {
    borderWidth: 1.5,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  fichaNivelTxt: {
    fontSize: 9,
    fontWeight: '900',
  },
  fichaVigorTag: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  fichaVigorTxt: {
    fontSize: 9,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  fichaTitulo: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  fichaSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4B5563',
    marginTop: -4,
  },
  metricasGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  metricaBox: {
    flex: 1,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingVertical: 7,
    alignItems: 'center',
  },
  metricaNum: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  metricaLbl: {
    fontSize: 8,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.4,
  },
  fichaNota: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#374151',
    fontWeight: '500',
  },
});
