import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  BookOpen,
  Calendar,
  Clock,
  Layers,
  Mail,
  MapPin,
  Users,
  X,
} from 'lucide-react-native';
import { SeletorCurso } from '../../components/SeletorCurso';
import { SeletorDepartamento } from '../../components/SeletorDepartamento';
import {
  OPCOES_CARGA_HORARIA,
  OPCOES_NIVEL_ENSINO,
  type SearchTab,
} from '../../constants/filtrosBusca';
import { theme } from '../../constants/theme';
import type {
  AutocompleteMateriaItem,
  AutocompleteProfessorItem,
  AutocompleteTurmaItem,
} from '../../services/api';
import type { DepartamentoOpcao } from '../../types/materia';
import {
  formatarDepartamentoCurto,
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
  obterIniciaisDocente,
} from '../../utils/formatadorTexto';
import { estiloNivelEnsino } from '../../utils/nivelEnsino';

export interface PainelFiltrosBuscaProps {
  activeTab: SearchTab;
  isMobile: boolean;
  departamentos: DepartamentoOpcao[] | null;
  departamentosCarregando: boolean;
  departamentosErro: string | null;
  departamentoId: string | null;
  onChangeDepartamento: (id: string | null) => void;
  nivelEnsino: string | null;
  onChangeNivel: (slug: string | null) => void;
  cargaHoraria: string | null;
  onChangeCargaHoraria: (valor: string | null) => void;
  cursoSelecionado: string;
  onChangeCurso: (curso: string) => void;
  onLimparTodos: () => void;
  filtrosAtivosCount: number;
  onSelectPromptIa?: (prompt: string) => void;
  termoAtual?: string;
}

const PROMPTS_IA = [
  {
    label: 'Montar Grade Sem Conflitos',
    prompt: 'Montar grade semestral recomendada sem choque de horários',
  },
  {
    label: 'Turmas com Menção Alta',
    prompt: 'Quais turmas têm melhor média de notas e aprovação?',
  },
  {
    label: 'Melhores Eletivas de Exatas',
    prompt: 'Quais as melhores matérias optativas de exatas na UnB?',
  },
  {
    label: 'Verificar Pré-requisitos',
    prompt: 'Verificar cadeia de pré-requisitos para formatura',
  },
];

export function PainelFiltrosBusca({
  activeTab,
  isMobile,
  departamentos,
  departamentosCarregando,
  departamentosErro,
  departamentoId,
  onChangeDepartamento,
  nivelEnsino,
  onChangeNivel,
  cargaHoraria,
  onChangeCargaHoraria,
  cursoSelecionado,
  onChangeCurso,
  onLimparTodos,
  filtrosAtivosCount,
  onSelectPromptIa,
  termoAtual = '',
}: PainelFiltrosBuscaProps) {
  const [showDeptSelector, setShowDeptSelector] = useState(false);
  const deptoSelecionado = departamentos?.find((d) => d.id === departamentoId);

  if (activeTab === 'ia') {
    return (
      <View style={styles.trayContent}>
        <View style={styles.trayHeaderRow}>
          <View style={[styles.tagBadge, { backgroundColor: '#EA580C' }]}>
            <Text style={styles.tagBadgeText}>PROMPTS UNBOOK IA</Text>
          </View>
          <Text style={styles.traySubtitle}>
            Clique em um atalho para preencher a pergunta para a IA:
          </Text>
        </View>
        <View style={styles.chipsGroup}>
          {PROMPTS_IA.map((item) => {
            const ativo = termoAtual === item.prompt;
            return (
              <Pressable
                key={item.label}
                onPress={() => onSelectPromptIa?.(item.prompt)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.filterChip,
                  ativo && styles.filterChipOrangeAtivo,
                  pressed && styles.filterChipPressed,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    ativo && styles.filterChipTextAtivo,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.trayContent}>
      {/* Linha 1: Departamento | Seu Curso */}
      <View style={[styles.gridRow, styles.gridRowTop, isMobile && styles.gridRowMobile]}>
        <View style={[styles.gridCol, !isMobile && styles.gridColDesktop, styles.gridColTopLeft]}>
          <Text style={styles.blocoLabel}>DEPARTAMENTO</Text>
          <View style={styles.deptoRow}>
            <Pressable
              onPress={() => setShowDeptSelector((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel="Escolher departamento da UnB"
              style={({ pressed }) => [
                styles.deptBtn,
                departamentoId !== null && styles.deptBtnAtivo,
                pressed && styles.filterChipPressed,
              ]}
            >
              <Text
                style={[
                  styles.deptBtnText,
                  departamentoId !== null && styles.deptBtnTextAtivo,
                ]}
                numberOfLines={1}
              >
                {departamentosCarregando
                  ? 'Carregando...'
                  : deptoSelecionado
                    ? `${deptoSelecionado.codigo} — ${formatarNomeDepartamentoLimpo(deptoSelecionado.nome)}`
                    : 'Todos os departamentos'}
              </Text>
              <Text
                style={[
                  styles.deptBtnArrow,
                  departamentoId !== null && styles.deptBtnTextAtivo,
                ]}
              >
                {showDeptSelector ? '▲' : '▼'}
              </Text>
            </Pressable>

            {departamentoId !== null ? (
              <Pressable
                onPress={() => onChangeDepartamento(null)}
                accessibilityRole="button"
                accessibilityLabel="Limpar departamento"
                style={({ pressed }) => [styles.clearMiniBtn, pressed && styles.filterChipPressed]}
              >
                <X size={13} color={theme.colors.dark} strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </View>

          {showDeptSelector ? (
            <View style={styles.deptDropdownWrap}>
              <SeletorDepartamento
                departamentos={departamentos}
                selecionadoId={departamentoId}
                onSelecionar={(id) => {
                  onChangeDepartamento(id);
                  setShowDeptSelector(false);
                }}
                carregando={departamentosCarregando}
                erro={departamentosErro}
              />
            </View>
          ) : null}
        </View>

        <View style={[styles.gridCol, !isMobile && styles.gridColDesktop, styles.gridColTopRight]}>
          <View style={styles.blocoLabelRow}>
            <Text style={styles.blocoLabel}>SEU CURSO</Text>
            <View style={styles.microChipsInline}>
              <View style={styles.naturezaChipDisabled}>
                <Text style={styles.naturezaChipDisabledText}>Obrig.</Text>
              </View>
              <View style={styles.naturezaChipDisabled}>
                <Text style={styles.naturezaChipDisabledText}>Opt.</Text>
              </View>
              <View style={styles.emBreveBadge}>
                <Text style={styles.emBreveBadgeText}>EM BREVE</Text>
              </View>
            </View>
          </View>

          <SeletorCurso
            valor={cursoSelecionado}
            onSelecionar={onChangeCurso}
            placeholder="Selecione seu curso da UnB"
            compacto
            allowClear
          />
        </View>
      </View>

      {/* Linha 2: Nível de Ensino | Carga Horária */}
      <View style={[styles.gridRow, styles.gridRowBottom, isMobile && styles.gridRowMobile]}>
        <View style={[styles.gridCol, !isMobile && styles.gridColDesktop]}>
          <Text style={styles.blocoLabel}>NÍVEL DE ENSINO</Text>
          <View style={styles.chipsGroup}>
            {OPCOES_NIVEL_ENSINO.map((opcao) => {
              const ativo = nivelEnsino === opcao.slug;
              return (
                <Pressable
                  key={opcao.slug ?? 'todos'}
                  onPress={() => onChangeNivel(ativo && opcao.slug !== null ? null : opcao.slug)}
                  accessibilityRole="button"
                  accessibilityLabel={`Filtrar nível ${opcao.label}`}
                  style={({ pressed }) => [
                    styles.filterChip,
                    ativo && styles.filterChipGreenAtivo,
                    pressed && styles.filterChipPressed,
                  ]}
                >
                  <Text style={[styles.filterChipText, ativo && styles.filterChipTextAtivo]}>
                    {opcao.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.gridCol, !isMobile && styles.gridColDesktop]}>
          <Text style={styles.blocoLabel}>CARGA HORÁRIA</Text>
          <View style={styles.chipsGroup}>
            {OPCOES_CARGA_HORARIA.map((opcao) => {
              const ativo = cargaHoraria === opcao.valor;
              return (
                <Pressable
                  key={opcao.valor ?? 'todas'}
                  onPress={() =>
                    onChangeCargaHoraria(ativo && opcao.valor !== null ? null : opcao.valor)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Filtrar carga horária ${opcao.label}`}
                  style={({ pressed }) => [
                    styles.filterChip,
                    ativo && styles.filterChipPurpleAtivo,
                    pressed && styles.filterChipPressed,
                  ]}
                >
                  <Text style={[styles.filterChipText, ativo && styles.filterChipTextAtivo]}>
                    {opcao.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {filtrosAtivosCount > 0 ? (
        <View style={styles.footerLimparRow}>
          <Pressable
            onPress={onLimparTodos}
            accessibilityRole="button"
            accessibilityLabel="Limpar todos os filtros"
            style={({ pressed }) => [styles.limparTudoBtn, pressed && styles.filterChipPressed]}
          >
            <X size={12} color="#DC2626" strokeWidth={2.5} />
            <Text style={styles.limparTudoText}>{`Limpar filtros (${filtrosAtivosCount})`}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export type ItemBuscaMesclado =
  | { kind: 'materia'; item: AutocompleteMateriaItem }
  | { kind: 'turma'; item: AutocompleteTurmaItem }
  | { kind: 'professor'; item: AutocompleteProfessorItem };

function normalizarBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function mesclarResultadosInteligentes({
  termo,
  intencao = 'geral',
  disciplinas,
  turmas,
  docentes,
  maxItems,
}: {
  termo: string;
  intencao?: 'docente' | 'disciplina' | 'turma' | 'geral';
  disciplinas: AutocompleteMateriaItem[];
  turmas: AutocompleteTurmaItem[];
  docentes: AutocompleteProfessorItem[];
  maxItems: number;
}): ItemBuscaMesclado[] {
  const q = normalizarBusca(termo);
  const bonusBase = {
    docente: { materia: 10, turma: 22, professor: 35 },
    turma: { materia: 22, turma: 35, professor: 8 },
    disciplina: { materia: 35, turma: 22, professor: 10 },
    geral: { materia: 20, turma: 14, professor: 18 },
  }[intencao];

  type Scored = { entry: ItemBuscaMesclado; score: number };
  const scored: Scored[] = [];

  disciplinas.forEach((item, idx) => {
    const cod = normalizarBusca(item.codigo_materia);
    const nome = normalizarBusca(item.nome);
    let score = bonusBase.materia - idx * 7;
    if (q) {
      if (cod === q || nome === q) score += 45;
      else if (cod.startsWith(q) || nome.startsWith(q)) score += 20;
      else if (cod.includes(q) || nome.includes(q)) score += 8;
    }
    scored.push({ entry: { kind: 'materia', item }, score });
  });

  turmas.forEach((item, idx) => {
    const cod = normalizarBusca(item.materia.codigo_materia);
    const nome = normalizarBusca(item.materia.nome);
    const hor = normalizarBusca(item.horario_bruto ?? '');
    const profs = normalizarBusca(
      (item.professores ?? []).map((p) => p.nome_completo).join(' ') +
        ' ' +
        (item.professor?.nome_completo ?? ''),
    );
    let score = bonusBase.turma - idx * 7;
    if (q) {
      if (cod === q || hor === q) score += 42;
      else if (cod.startsWith(q) || hor.includes(q) || nome.startsWith(q)) score += 18;
      else if (profs.includes(q)) score += 16;
      else if (nome.includes(q)) score += 7;
    }
    scored.push({ entry: { kind: 'turma', item }, score });
  });

  docentes.forEach((item, idx) => {
    const nome = normalizarBusca(item.nome_completo);
    let score = bonusBase.professor - idx * 7;
    if (q) {
      if (nome === q) score += 45;
      else if (nome.startsWith(q)) score += 22;
      else if (nome.includes(q)) score += 10;
    }
    scored.push({ entry: { kind: 'professor', item }, score });
  });

  scored.sort((a, b) => b.score - a.score);

  const escolhidos: ItemBuscaMesclado[] = [];
  const usados = new Set<number>();

  // Garante representação do topo de cada tipo disponível quando cabe no limite
  const primeiroPorTipo = (kind: ItemBuscaMesclado['kind']) =>
    scored.findIndex((s) => s.entry.kind === kind);

  const indicesTopo = [
    primeiroPorTipo('materia'),
    primeiroPorTipo('turma'),
    primeiroPorTipo('professor'),
  ]
    .filter((i) => i >= 0)
    .sort((a, b) => a - b);

  // Primeiro adiciona o melhor global e os primeiros de cada tipo se maxItems >= 3
  if (maxItems >= 3 && indicesTopo.length > 1) {
    for (const idx of indicesTopo) {
      if (escolhidos.length >= maxItems) break;
      if (!usados.has(idx)) {
        usados.add(idx);
        escolhidos.push(scored[idx].entry);
      }
    }
  }

  for (let i = 0; i < scored.length && escolhidos.length < maxItems; i++) {
    if (!usados.has(i)) {
      usados.add(i);
      escolhidos.push(scored[i].entry);
    }
  }

  return escolhidos;
}

export function ItemMateriaCard({
  materia,
  isLast = false,
  isSelected = false,
  showEmenta = false,
  showTypeBadge = false,
  onPress,
}: {
  materia: AutocompleteMateriaItem;
  isLast?: boolean;
  isSelected?: boolean;
  showEmenta?: boolean;
  showTypeBadge?: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const nomeFormatado = formatarNomeProfessor(materia.nome);
  const deptoFormatado = materia.departamento
    ? formatarNomeDepartamentoLimpo(materia.departamento.nome)
    : null;
  const nivelVisual = estiloNivelEnsino(materia.nivel_de_ensino, materia.nome);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.itemCard,
        isMobile && styles.itemCardMobile,
        !isLast && styles.itemCardDivider,
        isSelected && styles.itemCardSelectedGreen,
        hovered && styles.itemCardHovered,
        pressed && styles.itemCardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes de ${materia.codigo_materia} - ${nomeFormatado}`}
    >
      <View
        style={[
          styles.codeBadge,
          isMobile && styles.codeBadgeMobile,
          { backgroundColor: nivelVisual.corSolida },
        ]}
      >
        <Text style={styles.codeBadgeText}>{materia.codigo_materia}</Text>
      </View>

      <View style={styles.detailsCol}>
        <Text
          style={[styles.itemTitle, isMobile && styles.itemTitleMobile]}
          numberOfLines={1}
        >
          {nomeFormatado}
        </Text>
        <View style={styles.metaRow}>
          {showTypeBadge ? (
            <View style={[styles.typeBadge, styles.typeBadgeGreen]}>
              <Text style={[styles.typeBadgeText, styles.typeBadgeTextGreen]}>DISCIPLINA</Text>
            </View>
          ) : null}
          <View
            style={[
              styles.miniPill,
              { backgroundColor: nivelVisual.bg, borderColor: nivelVisual.borda },
            ]}
          >
            <Text style={[styles.miniPillText, { color: nivelVisual.corTexto }]}>
              {nivelVisual.rotulo}
            </Text>
          </View>
          {deptoFormatado ? (
            <Text style={styles.deptText} numberOfLines={1}>
              {isMobile ? materia.departamento!.codigo : `${deptoFormatado} (${materia.departamento!.codigo})`}
            </Text>
          ) : null}
          {!isMobile && typeof materia.creditos === 'number' && materia.creditos > 0 ? (
            <View style={styles.miniPill}>
              <Text style={styles.miniPillText}>{`${materia.creditos}cr`}</Text>
            </View>
          ) : null}
          {!isMobile && typeof materia.carga_horaria === 'number' && materia.carga_horaria > 0 ? (
            <View style={styles.miniPill}>
              <Text style={styles.miniPillText}>{`${materia.carga_horaria}h`}</Text>
            </View>
          ) : null}
          {!isMobile && typeof materia.total_turmas === 'number' && materia.total_turmas > 0 ? (
            <View style={[styles.miniPill, styles.miniPillTurmas]}>
              <Text style={styles.miniPillTurmasText}>
                {`${materia.total_turmas} ${materia.total_turmas === 1 ? 'turma' : 'turmas'}`}
              </Text>
            </View>
          ) : null}
        </View>
        {!isMobile && showEmenta && materia.ementa ? (
          <Text style={styles.ementaPreview} numberOfLines={2}>
            {materia.ementa}
          </Text>
        ) : null}
      </View>

      {!isMobile ? (
        <View style={styles.actionCol}>
          <View style={[styles.actionPillBtn, styles.actionPillGreen]}>
            <Text style={[styles.actionPillText, styles.actionPillTextGreen]}>
              {isSelected ? 'ABRIR ↵' : 'VER EMENTA →'}
            </Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

export function ItemTurmaCard({
  turma,
  isLast = false,
  isSelected = false,
  showTypeBadge = false,
  onPress,
}: {
  turma: AutocompleteTurmaItem;
  isLast?: boolean;
  isSelected?: boolean;
  showTypeBadge?: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const nomeMateria = formatarNomeProfessor(turma.materia.nome);
  const listaProfs =
    turma.professores && turma.professores.length > 0
      ? turma.professores
      : turma.professor
        ? [turma.professor]
        : [];
  const nomesProfs =
    listaProfs.length > 0
      ? listaProfs.map((p) => formatarNomeProfessor(p.nome_completo)).join(', ')
      : 'Docente a definir';
  const vagasDisponiveis = Math.max(0, turma.vagas_ofertadas - turma.vagas_ocupadas);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.itemCard,
        isMobile && styles.itemCardMobile,
        !isLast && styles.itemCardDivider,
        isSelected && styles.itemCardSelectedPurple,
        hovered && styles.itemCardHovered,
        pressed && styles.itemCardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Ver turma ${turma.codigo_turma} de ${nomeMateria}`}
    >
      <View
        style={[
          styles.codeBadge,
          isMobile && styles.codeBadgeMobile,
          styles.codeBadgePurple,
        ]}
      >
        <Text style={styles.codeBadgeText}>{turma.materia.codigo_materia}</Text>
      </View>

      <View style={styles.detailsCol}>
        {isMobile ? (
          <>
            <Text style={[styles.itemTitle, styles.itemTitleMobile]} numberOfLines={1}>
              {nomeMateria}
            </Text>
            <View style={styles.metaRow}>
              <View style={[styles.typeBadge, styles.typeBadgePurple]}>
                <Text style={[styles.typeBadgeText, styles.typeBadgeTextPurple]}>
                  {showTypeBadge ? 'TURMA' : `TURMA ${turma.codigo_turma}`}
                </Text>
              </View>
              <Text style={styles.deptText} numberOfLines={1}>
                {nomesProfs}
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={styles.turmaHeaderLine}>
              <Text style={[styles.itemTitle, styles.itemTitleFlex]} numberOfLines={1}>
                {nomeMateria}
              </Text>
              <View style={styles.turmaPill}>
                <Layers size={10} color="#5B21B6" strokeWidth={2.4} />
                <Text style={styles.turmaPillText}>{`Turma ${turma.codigo_turma}`}</Text>
              </View>
              <View style={styles.semestrePill}>
                <Calendar size={10} color="#065F46" strokeWidth={2.3} />
                <Text style={styles.semestrePillText}>{turma.semestre}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              {showTypeBadge ? (
                <View style={[styles.typeBadge, styles.typeBadgePurple]}>
                  <Text style={[styles.typeBadgeText, styles.typeBadgeTextPurple]}>TURMA</Text>
                </View>
              ) : null}
              <View style={styles.metaInline}>
                <Users size={11} color="#4B5563" strokeWidth={2.2} />
                <Text style={styles.deptText} numberOfLines={1}>
                  {nomesProfs}
                </Text>
              </View>
              {turma.horario_bruto ? (
                <View style={styles.metaInline}>
                  <Clock size={11} color="#5B21B6" strokeWidth={2.2} />
                  <Text style={styles.horarioText}>{turma.horario_bruto}</Text>
                </View>
              ) : null}
              {turma.local_sala ? (
                <View style={styles.metaInline}>
                  <MapPin size={11} color="#4B5563" strokeWidth={2.2} />
                  <Text style={styles.deptText} numberOfLines={1}>
                    {turma.local_sala}
                  </Text>
                </View>
              ) : null}
              {turma.vagas_ofertadas > 0 ? (
                <View style={[styles.miniPill, vagasDisponiveis === 0 && styles.miniPillCheia]}>
                  <Text
                    style={[styles.miniPillText, vagasDisponiveis === 0 && styles.miniPillCheiaText]}
                  >
                    {`${turma.vagas_ocupadas}/${turma.vagas_ofertadas} vagas`}
                  </Text>
                </View>
              ) : null}
            </View>
          </>
        )}
      </View>

      {!isMobile ? (
        <View style={styles.actionCol}>
          <View style={[styles.actionPillBtn, styles.actionPillPurple]}>
            <Text style={[styles.actionPillText, styles.actionPillTextPurple]}>
              {isSelected ? 'ABRIR ↵' : 'VER TURMA →'}
            </Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

export function ItemProfessorCard({
  professor,
  isLast = false,
  isSelected = false,
  showTypeBadge = false,
  onPress,
}: {
  professor: AutocompleteProfessorItem;
  isLast?: boolean;
  isSelected?: boolean;
  showTypeBadge?: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [imgError, setImgError] = useState(false);
  const { width } = useWindowDimensions();
  const isMobile = width < 640;

  const temFoto = Boolean(professor.url_foto) && !imgError;
  const nomeFormatado = formatarNomeProfessor(professor.nome_completo);
  const iniciais = obterIniciaisDocente(professor.nome_completo);
  const deptoFormatado = formatarDepartamentoCurto(professor.departamento);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.itemCard,
        isMobile && styles.itemCardMobile,
        !isLast && styles.itemCardDivider,
        isSelected && styles.itemCardSelectedBlue,
        hovered && styles.itemCardHovered,
        pressed && styles.itemCardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Ver perfil do docente ${nomeFormatado}`}
    >
      <View style={[styles.profAvatar, isMobile && styles.profAvatarMobile]}>
        {temFoto ? (
          <Image
            source={{ uri: professor.url_foto! }}
            style={styles.profAvatarImg}
            resizeMode="cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <View style={styles.profAvatarFallback}>
            <Text style={[styles.profAvatarInitials, isMobile && styles.profAvatarInitialsMobile]}>
              {iniciais}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.detailsCol}>
        <Text
          style={[styles.itemTitle, isMobile && styles.itemTitleMobile]}
          numberOfLines={1}
        >
          {nomeFormatado}
        </Text>
        {isMobile ? (
          <View style={styles.metaRow}>
            <View style={[styles.typeBadge, styles.typeBadgeBlue]}>
              <Text style={[styles.typeBadgeText, styles.typeBadgeTextBlue]}>DOCENTE</Text>
            </View>
            {professor.departamento ? (
              <Text style={styles.deptText} numberOfLines={1}>
                {deptoFormatado}
              </Text>
            ) : null}
          </View>
        ) : (
          <>
            {professor.departamento ? (
              <Text style={styles.deptText} numberOfLines={1}>
                {deptoFormatado}
              </Text>
            ) : null}
            <View style={styles.metaRow}>
              {showTypeBadge ? (
                <View style={[styles.typeBadge, styles.typeBadgeBlue]}>
                  <Text style={[styles.typeBadgeText, styles.typeBadgeTextBlue]}>DOCENTE</Text>
                </View>
              ) : null}
              {professor.total_turmas > 0 ? (
                <View style={styles.profTurmasBadge}>
                  <Text style={styles.profTurmasBadgeText}>
                    {`${professor.total_turmas} ${professor.total_turmas === 1 ? 'TURMA' : 'TURMAS'}`}
                  </Text>
                </View>
              ) : null}
              {professor.email_institucional ? (
                <View style={styles.metaInline}>
                  <Mail size={11} color="#6B7280" strokeWidth={2.1} />
                  <Text style={styles.emailText} numberOfLines={1}>
                    {professor.email_institucional}
                  </Text>
                </View>
              ) : null}
            </View>
          </>
        )}
      </View>

      {!isMobile ? (
        <View style={styles.actionCol}>
          <View style={[styles.actionPillBtn, styles.actionPillBlue]}>
            <Text style={[styles.actionPillText, styles.actionPillTextBlue]}>
              {isSelected ? 'ABRIR ↵' : 'VER PERFIL →'}
            </Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

export function IconeCategoriaBadge({
  tab,
  size = 16,
  color = '#FFFFFF',
}: {
  tab: SearchTab;
  size?: number;
  color?: string;
}) {
  if (tab === 'disciplinas') return <BookOpen size={size} color={color} strokeWidth={2.3} />;
  if (tab === 'turmas') return <Layers size={size} color={color} strokeWidth={2.3} />;
  if (tab === 'docentes') return <Users size={size} color={color} strokeWidth={2.3} />;
  return <Clock size={size} color={color} strokeWidth={2.3} />;
}

const styles = StyleSheet.create({
  trayContent: {
    gap: 12,
  },
  trayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagBadge: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagBadgeText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  traySubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  gridRowTop: {
    zIndex: 30,
  },
  gridRowBottom: {
    zIndex: 10,
  },
  gridRowMobile: {
    flexDirection: 'column',
    gap: 12,
  },
  gridCol: {
    width: '100%',
    gap: 6,
  },
  gridColDesktop: {
    flex: 1,
  },
  gridColTopLeft: {
    zIndex: 35,
  },
  gridColTopRight: {
    zIndex: 25,
  },
  footerLimparRow: {
    alignItems: 'flex-end',
    paddingTop: 2,
  },
  limparTudoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 2,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  limparTudoText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#DC2626',
  },
  blocoLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
  microChipsInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  blocoLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#374151',
    letterSpacing: 0.7,
  },
  deptoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deptBtn: {
    flex: 1,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 11,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  deptBtnAtivo: {
    borderColor: theme.colors.secondary,
    backgroundColor: '#F0FDF4',
  },
  deptBtnText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  deptBtnTextAtivo: {
    color: '#065F46',
  },
  deptBtnArrow: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  clearMiniBtn: {
    width: 36,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  deptDropdownWrap: {
    marginTop: 4,
  },
  chipsGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'transform, background-color, border-color',
          transitionDuration: '150ms',
        } as object)
      : {}),
  },
  filterChipGreenAtivo: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.dark,
  },
  filterChipPurpleAtivo: {
    backgroundColor: '#7C3AED',
    borderColor: theme.colors.dark,
  },
  filterChipOrangeAtivo: {
    backgroundColor: '#EA580C',
    borderColor: theme.colors.dark,
  },
  filterChipPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  filterChipTextAtivo: {
    color: theme.colors.white,
  },
  emBreveBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  emBreveBadgeText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#92400E',
    letterSpacing: 0.4,
  },
  naturezaChipDisabled: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9CA3AF',
    borderRadius: 2,
    opacity: 0.8,
  },
  naturezaChipDisabledText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#6B7280',
  },

  // Cards de resultado
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color',
          transitionDuration: '140ms',
        } as object)
      : {}),
  },
  itemCardMobile: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 9,
  },
  itemCardDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  itemCardHovered: {
    backgroundColor: '#F9FAFB',
  },
  itemCardPressed: {
    backgroundColor: '#F3F4F6',
  },
  itemCardSelectedGreen: {
    backgroundColor: '#EAF7F0',
  },
  itemCardSelectedPurple: {
    backgroundColor: '#F5F0FF',
  },
  itemCardSelectedBlue: {
    backgroundColor: '#EEF4FF',
  },
  codeBadge: {
    minWidth: 82,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBadgeMobile: {
    minWidth: 66,
    paddingHorizontal: 6,
    paddingVertical: 5,
  },
  codeBadgePurple: {
    backgroundColor: '#7C3AED',
  },
  codeBadgeText: {
    color: theme.colors.white,
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  detailsCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  turmaHeaderLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  itemTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  itemTitleMobile: {
    fontSize: 14,
  },
  itemTitleFlex: {
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  deptText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    flexShrink: 1,
  },
  horarioText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#5B21B6',
  },
  emailText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#6B7280',
    flexShrink: 1,
  },
  ementaPreview: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    lineHeight: 17,
    marginTop: 2,
  },
  miniPill: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  miniPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#374151',
  },
  miniPillTurmas: {
    backgroundColor: '#F5F0FF',
    borderColor: '#C4B5FD',
  },
  miniPillTurmasText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#5B21B6',
  },
  miniPillCheia: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  miniPillCheiaText: {
    color: '#B91C1C',
  },
  turmaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EDE9FE',
    borderWidth: 1,
    borderColor: '#7C3AED',
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  turmaPillText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#5B21B6',
  },
  semestrePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: theme.colors.secondary,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  semestrePillText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#065F46',
  },
  actionCol: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  actionPillBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1.2,
    borderRadius: 3,
  },
  actionPillGreen: {
    backgroundColor: '#EAF7F0',
    borderColor: theme.colors.secondary,
  },
  actionPillPurple: {
    backgroundColor: '#F5F0FF',
    borderColor: '#7C3AED',
  },
  actionPillBlue: {
    backgroundColor: '#EEF4FF',
    borderColor: theme.colors.primary,
  },
  actionPillText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  actionPillTextGreen: {
    color: theme.colors.secondary,
  },
  actionPillTextPurple: {
    color: '#7C3AED',
  },
  actionPillTextBlue: {
    color: theme.colors.primary,
  },
  typeBadge: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  typeBadgeGreen: {
    backgroundColor: '#EAF7F0',
    borderColor: theme.colors.secondary,
  },
  typeBadgePurple: {
    backgroundColor: '#F5F0FF',
    borderColor: '#7C3AED',
  },
  typeBadgeBlue: {
    backgroundColor: '#EEF4FF',
    borderColor: theme.colors.primary,
  },
  typeBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  typeBadgeTextGreen: {
    color: '#065F46',
  },
  typeBadgeTextPurple: {
    color: '#5B21B6',
  },
  typeBadgeTextBlue: {
    color: '#1E40AF',
  },
  profAvatar: {
    width: 44,
    height: 44,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    overflow: 'hidden',
    backgroundColor: '#EEF4FF',
  },
  profAvatarMobile: {
    width: 38,
    height: 38,
  },
  profAvatarImg: {
    width: '100%',
    height: '100%',
  },
  profAvatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
  },
  profAvatarInitials: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: '900',
  },
  profAvatarInitialsMobile: {
    fontSize: 12.5,
  },
  profTurmasBadge: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  profTurmasBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#1E40AF',
  },
});
