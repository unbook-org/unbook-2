import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Lock,
  PauseCircle,
  XCircle,
} from 'lucide-react-native';
import { theme } from '../../../constants/theme';
import type { ContextoAvaliacao } from '../../../services/auth';
import type { ArvoreRequisito, MateriaDetalhe, Requisito } from '../../../types/materia';
import { formatarNomeProfessor } from '../../../utils/formatadorTexto';
import { avaliarPrerequisitosMateria } from '../../../utils/prerequisitos';
import { sombra } from '../estilos';
import { TituloSecao } from './TituloSecao';

const EMPTY_CONCLUIDOS = new Set<string>();

interface RequisitosSectionProps {
  materia: MateriaDetalhe;
  autenticado?: boolean;
  codigosConcluidos?: Set<string>;
  avaliacoesPorCodigo?: Map<string, ContextoAvaliacao>;
  concluidasManualmente?: Set<string>;
  salvandoCodigo?: string | null;
  onAlternarConcluido?: (codigoRequisito: string, marcarConcluida: boolean) => void;
  onNavigateLogin?: () => void;
  onSelectMateria: (codigo: string) => void;
}

export function RequisitosSection({
  materia,
  autenticado = false,
  codigosConcluidos,
  avaliacoesPorCodigo,
  concluidasManualmente,
  salvandoCodigo = null,
  onAlternarConcluido,
  onNavigateLogin,
  onSelectMateria,
}: RequisitosSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const emLinha = width >= 1120;

  const totalVinculos =
    materia.pre_requisitos.length +
    materia.co_requisitos.length +
    materia.equivalencias.length;

  const analisePre = avaliarPrerequisitosMateria(
    materia.pre_requisitos,
    materia.pre_requisito_arvore,
    codigosConcluidos ?? EMPTY_CONCLUIDOS,
  );

  return (
    <View style={styles.faixaExterna}>
      <View style={[styles.secao, isMobile && styles.secaoMobile]}>
        <TituloSecao
          tag="03 / REQUISITOS"
          corTag={theme.colors.surface.card}
          titulo="Antes de se matricular"
          subtitulo={`Confira no SIGAA se existe alguma condição para cursar ${formatarNomeProfessor(materia.nome)}.`}
          acessorio={
            <View style={styles.acessorioPills}>
              {autenticado && materia.pre_requisitos.length > 0 ? (
                <View
                  style={[
                    styles.badgeStatusPre,
                    analisePre.todosAtendidos
                      ? styles.badgeStatusPreOk
                      : styles.badgeStatusPrePendente,
                  ]}
                >
                  {analisePre.todosAtendidos ? (
                    <CheckCircle2 size={12} color="#065F46" strokeWidth={2.6} />
                  ) : (
                    <Lock size={11} color="#92400E" strokeWidth={2.6} />
                  )}
                  <Text
                    style={[
                      styles.textoBadgeStatusPre,
                      analisePre.todosAtendidos
                        ? styles.textoBadgeStatusPreOk
                        : styles.textoBadgeStatusPrePendente,
                    ]}
                  >
                    {analisePre.todosAtendidos
                      ? 'PRÉ-REQUISITOS CUMPRIDOS'
                      : `FALTAM ${analisePre.faltantes.length} PRÉ-REQ.`}
                  </Text>
                </View>
              ) : null}
              <View style={styles.badgeResumoTotal}>
                <Text style={styles.textoBadgeResumoTotal}>
                  {totalVinculos === 0
                    ? 'SEM PRÉ-REQUISITOS'
                    : `${totalVinculos} ${totalVinculos === 1 ? 'VÍNCULO' : 'VÍNCULOS'}`}
                </Text>
              </View>
            </View>
          }
        />

        {materia.pre_requisitos.length > 0 ? (
          autenticado ? (
            <View
              style={[
                styles.barraProgresso,
                analisePre.todosAtendidos
                  ? styles.barraProgressoOk
                  : styles.barraProgressoPendente,
              ]}
            >
              {analisePre.todosAtendidos ? (
                <CheckCircle2 size={17} color="#065F46" strokeWidth={2.5} />
              ) : (
                <AlertTriangle size={17} color="#92400E" strokeWidth={2.5} />
              )}
              <Text
                style={[
                  styles.barraProgressoTxt,
                  analisePre.todosAtendidos
                    ? styles.barraProgressoTxtOk
                    : styles.barraProgressoTxtPendente,
                ]}
              >
                {analisePre.todosAtendidos
                  ? 'Tudo certo! Você já cumpriu os pré-requisitos registrados para cursar esta matéria.'
                  : 'Você ainda tem pré-requisitos pendentes no seu histórico. Se já cursou algum abaixo, clique em «Já fiz ✓» no card ou abra a disciplina para avaliar.'}
              </Text>
            </View>
          ) : onNavigateLogin ? (
            <Pressable
              onPress={onNavigateLogin}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.barraProgressoNeutro,
                pressed && styles.requisitoPressionado,
              ]}
            >
              <Lock size={15} color={theme.colors.dark} strokeWidth={2.4} />
              <Text style={styles.barraProgressoNeutroTxt}>
                Entre com sua conta da UnB para marcar e acompanhar quais pré-requisitos você já concluiu.
              </Text>
              <Text style={styles.barraProgressoNeutroCta}>Entrar →</Text>
            </Pressable>
          ) : null
        ) : null}

        <View style={[styles.grupos, emLinha && styles.gruposEmLinha]}>
          <GrupoRequisitos
            titulo="Pré-requisitos"
            descricao="Necessário cursar antes"
            corAcento={theme.colors.warning}
            arvore={materia.pre_requisito_arvore}
            requisitos={materia.pre_requisitos}
            emLinha={emLinha}
            autenticado={autenticado}
            avaliacoesPorCodigo={avaliacoesPorCodigo}
            concluidasManualmente={concluidasManualmente}
            salvandoCodigo={salvandoCodigo}
            onAlternarConcluido={onAlternarConcluido}
            onSelectMateria={onSelectMateria}
          />
          <GrupoRequisitos
            titulo="Co-requisitos"
            descricao="Cursar junto ou antes"
            corAcento="#BFDBFE"
            arvore={materia.co_requisito_arvore}
            requisitos={materia.co_requisitos}
            emLinha={emLinha}
            autenticado={autenticado}
            avaliacoesPorCodigo={avaliacoesPorCodigo}
            concluidasManualmente={concluidasManualmente}
            salvandoCodigo={salvandoCodigo}
            onAlternarConcluido={onAlternarConcluido}
            onSelectMateria={onSelectMateria}
          />
          <GrupoRequisitos
            titulo="Equivalências"
            descricao="Substitui esta matéria"
            corAcento="#C9F5D2"
            arvore={materia.equivalencia_arvore}
            requisitos={materia.equivalencias}
            emLinha={emLinha}
            autenticado={autenticado}
            avaliacoesPorCodigo={avaliacoesPorCodigo}
            concluidasManualmente={concluidasManualmente}
            salvandoCodigo={salvandoCodigo}
            onAlternarConcluido={onAlternarConcluido}
            onSelectMateria={onSelectMateria}
          />
        </View>
      </View>
    </View>
  );
}

interface GrupoRequisitosProps {
  titulo: string;
  descricao: string;
  corAcento: string;
  arvore: ArvoreRequisito | ArvoreRequisito[] | null;
  requisitos: Requisito[];
  emLinha: boolean;
  autenticado: boolean;
  avaliacoesPorCodigo?: Map<string, ContextoAvaliacao>;
  concluidasManualmente?: Set<string>;
  salvandoCodigo: string | null;
  onAlternarConcluido?: (codigoRequisito: string, marcarConcluida: boolean) => void;
  onSelectMateria: (codigo: string) => void;
}

function GrupoRequisitos({
  titulo,
  descricao,
  corAcento,
  arvore,
  requisitos,
  emLinha,
  autenticado,
  avaliacoesPorCodigo,
  concluidasManualmente,
  salvandoCodigo,
  onAlternarConcluido,
  onSelectMateria,
}: GrupoRequisitosProps) {
  const dadosPorCodigo = new Map<string, Requisito>(
    requisitos.map((requisito) => [requisito.codigo, requisito]),
  );
  const total = requisitos.length;

  return (
    <View style={[styles.grupo, emLinha && styles.grupoEmLinha]}>
      <View style={[styles.faixaTopoGrupo, { backgroundColor: corAcento }]} />

      <View style={styles.cabecalhoGrupo}>
        <View style={styles.tituloGrupoWrapper}>
          <Text style={styles.tituloGrupo}>{titulo.toUpperCase()}</Text>
          <Text style={styles.descricaoGrupo}>{descricao}</Text>
        </View>

        <View
          style={[
            styles.badgeContagem,
            { backgroundColor: total === 0 ? theme.colors.lightGray : theme.colors.dark },
          ]}
        >
          <Text style={[styles.textoBadgeContagem, total === 0 && styles.textoBadgeContagemVazia]}>
            {String(total).padStart(2, '0')}
          </Text>
        </View>
      </View>

      {requisitos.length === 0 || !arvore ? (
        <View style={styles.caixaVazia}>
          <Text style={styles.vazio}>Nenhum vínculo exigido</Text>
          <Text style={styles.subVazio}>Livre nesta categoria no SIGAA</Text>
        </View>
      ) : (
        <NoRequisito
          arvore={arvore}
          dadosPorCodigo={dadosPorCodigo}
          autenticado={autenticado}
          avaliacoesPorCodigo={avaliacoesPorCodigo}
          concluidasManualmente={concluidasManualmente}
          salvandoCodigo={salvandoCodigo}
          onAlternarConcluido={onAlternarConcluido}
          onSelectMateria={onSelectMateria}
        />
      )}
    </View>
  );
}

interface NoRequisitoProps {
  arvore: ArvoreRequisito | ArvoreRequisito[];
  dadosPorCodigo: Map<string, Requisito>;
  autenticado: boolean;
  avaliacoesPorCodigo?: Map<string, ContextoAvaliacao>;
  concluidasManualmente?: Set<string>;
  salvandoCodigo: string | null;
  onAlternarConcluido?: (codigoRequisito: string, marcarConcluida: boolean) => void;
  onSelectMateria: (codigo: string) => void;
  aninhado?: boolean;
}

function NoRequisito({
  arvore,
  dadosPorCodigo,
  autenticado,
  avaliacoesPorCodigo,
  concluidasManualmente,
  salvandoCodigo,
  onAlternarConcluido,
  onSelectMateria,
  aninhado = false,
}: NoRequisitoProps) {
  if (Array.isArray(arvore)) {
    return (
      <NoRequisito
        arvore={{ 'relação': 'AND', condicao: arvore }}
        dadosPorCodigo={dadosPorCodigo}
        autenticado={autenticado}
        avaliacoesPorCodigo={avaliacoesPorCodigo}
        concluidasManualmente={concluidasManualmente}
        salvandoCodigo={salvandoCodigo}
        onAlternarConcluido={onAlternarConcluido}
        onSelectMateria={onSelectMateria}
        aninhado={aninhado}
      />
    );
  }

  if ('codigo' in arvore) {
    const info = dadosPorCodigo.get(arvore.codigo);
    return (
      <CardMateriaRequisito
        codigo={arvore.codigo}
        requisito={info}
        autenticado={autenticado}
        avaliacao={avaliacoesPorCodigo?.get(arvore.codigo.trim().toUpperCase()) ?? null}
        cursadaManual={concluidasManualmente?.has(arvore.codigo.trim().toUpperCase()) ?? false}
        salvando={salvandoCodigo === arvore.codigo.trim().toUpperCase()}
        onAlternarConcluido={onAlternarConcluido}
        onPress={info?.nome ? () => onSelectMateria(arvore.codigo) : undefined}
      />
    );
  }

  const ehOu = arvore['relação'] === 'OR';
  const conector = ehOu ? 'OU' : 'E';

  return (
    <View style={[styles.arvore, aninhado && styles.arvoreAninhada]}>
      {!aninhado && (
        <View style={styles.legendaWrapper}>
          <Text style={styles.legendaArvore}>
            {ehOu ? 'Basta cumprir 1 das opções:' : 'Obrigatório cumprir todas:'}
          </Text>
        </View>
      )}
      {(arvore.condicao ?? []).map((condicao, indice) => (
        <React.Fragment key={indice}>
          {indice > 0 && (
            <View style={styles.divisorConector}>
              <View style={styles.linhaConector} />
              <View style={[styles.pilulaConector, ehOu && styles.pilulaConectorOu]}>
                <Text style={[styles.textoConector, ehOu && styles.textoConectorOu]}>
                  {conector}
                </Text>
              </View>
              <View style={styles.linhaConector} />
            </View>
          )}
          <NoRequisito
            arvore={condicao}
            dadosPorCodigo={dadosPorCodigo}
            autenticado={autenticado}
            avaliacoesPorCodigo={avaliacoesPorCodigo}
            concluidasManualmente={concluidasManualmente}
            salvandoCodigo={salvandoCodigo}
            onAlternarConcluido={onAlternarConcluido}
            onSelectMateria={onSelectMateria}
            aninhado
          />
        </React.Fragment>
      ))}
    </View>
  );
}

function CardMateriaRequisito({
  codigo,
  requisito,
  autenticado,
  avaliacao,
  cursadaManual,
  salvando,
  onAlternarConcluido,
  onPress,
}: {
  codigo: string;
  requisito?: Requisito;
  autenticado: boolean;
  avaliacao: ContextoAvaliacao | null;
  cursadaManual: boolean;
  salvando: boolean;
  onAlternarConcluido?: (codigoRequisito: string, marcarConcluida: boolean) => void;
  onPress?: () => void;
}) {
  const [hover, setHover] = useState(false);

  const codigoUpper = codigo.trim().toUpperCase();
  const nome = requisito?.nome;
  const nomeFormatado = nome ? formatarNomeProfessor(nome) : 'Matéria não encontrada no catálogo';
  const disponivel = Boolean(nome && onPress);

  const aprovada = avaliacao?.status_aprovacao === 'passei';
  const reprovada = avaliacao?.status_aprovacao === 'reprovei';
  const trancada = avaliacao?.status_aprovacao === 'tranquei';
  const feita = aprovada || cursadaManual;

  // Extrai metadados extras caso existam no objeto Requisito retornado pela API
  const extra = requisito as Record<string, unknown> | undefined;
  const creditos = typeof extra?.creditos === 'number' ? extra.creditos : null;
  const cargaHoraria = typeof extra?.carga_horaria === 'number' ? extra.carga_horaria : null;
  const deptoCodigo =
    typeof extra?.departamento_codigo === 'string'
      ? extra.departamento_codigo
      : codigo.replace(/[0-9]/g, '');

  const cardStatusStyle = feita
    ? styles.requisitoFeita
    : reprovada
      ? styles.requisitoReprovada
      : trancada
        ? styles.requisitoTrancada
        : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={!disponivel}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={({ pressed }) => [
        styles.requisito,
        cardStatusStyle,
        !disponivel && !cardStatusStyle && styles.requisitoIndisponivel,
        disponivel && hover && styles.requisitoHover,
        pressed && styles.requisitoPressionado,
      ]}
      accessibilityRole={disponivel ? 'link' : 'text'}
      accessibilityLabel={
        disponivel ? `Abrir matéria ${codigo}: ${nomeFormatado}` : `${codigo}: ${nomeFormatado}`
      }
    >
      {/* Topo do card da matéria: Tag do código + departamento + status */}
      <View style={styles.requisitoTopo}>
        <View style={styles.requisitoBadgesEsquerda}>
          <View style={[styles.tagCodigo, !disponivel && styles.tagCodigoIndisponivel]}>
            <Text style={styles.textoTagCodigo}>{codigo}</Text>
          </View>

          {deptoCodigo ? (
            <View style={styles.tagDepto}>
              <Text style={styles.textoTagDepto}>{deptoCodigo}</Text>
            </View>
          ) : null}

          {autenticado ? (
            aprovada ? (
              <View style={[styles.pillReqStatus, styles.pillReqVerde]}>
                <CheckCircle2 size={11} color="#065F46" strokeWidth={2.6} />
                <Text style={styles.pillReqVerdeTxt}>APROVADA</Text>
              </View>
            ) : cursadaManual ? (
              <View style={[styles.pillReqStatus, styles.pillReqVerde]}>
                <Check size={11} color="#065F46" strokeWidth={2.7} />
                <Text style={styles.pillReqVerdeTxt}>FEITA</Text>
              </View>
            ) : reprovada ? (
              <View style={[styles.pillReqStatus, styles.pillReqVermelho]}>
                <XCircle size={11} color="#991B1B" strokeWidth={2.6} />
                <Text style={styles.pillReqVermelhoTxt}>REPROVADA</Text>
              </View>
            ) : trancada ? (
              <View style={[styles.pillReqStatus, styles.pillReqAmarelo]}>
                <PauseCircle size={11} color="#92400E" strokeWidth={2.6} />
                <Text style={styles.pillReqAmareloTxt}>TRANCADA</Text>
              </View>
            ) : (
              <View style={[styles.pillReqStatus, styles.pillReqAmarelo]}>
                <Lock size={10} color="#92400E" strokeWidth={2.6} />
                <Text style={styles.pillReqAmareloTxt}>PENDENTE</Text>
              </View>
            )
          ) : null}
        </View>

        {disponivel ? (
          <View style={styles.badgeAbrir}>
            <Text style={styles.textoBadgeAbrir}>VER MATÉRIA ↗</Text>
          </View>
        ) : (
          <Text style={styles.textoIndisponivel}>SEM PÁGINA</Text>
        )}
      </View>

      {/* Nome completo da disciplina */}
      <Text
        style={[styles.requisitoNome, !disponivel && styles.requisitoNomeIndisponivel]}
        numberOfLines={2}
      >
        {nomeFormatado}
      </Text>

      {/* Rodapé com metadados e ação rápida de marcar como feita */}
      {(creditos !== null || cargaHoraria !== null || (autenticado && onAlternarConcluido && !aprovada)) && (
        <View style={styles.requisitoRodape}>
          <View style={styles.requisitoMetaRow}>
            {creditos !== null && (
              <Text style={styles.metaRequisito}>
                {String(creditos).padStart(2, '0')} créditos
              </Text>
            )}
            {creditos !== null && cargaHoraria !== null && (
              <Text style={styles.metaSeparador}>•</Text>
            )}
            {cargaHoraria !== null && (
              <Text style={styles.metaRequisito}>{cargaHoraria}h</Text>
            )}
          </View>

          {autenticado && onAlternarConcluido && !aprovada ? (
            <Pressable
              disabled={salvando}
              onPress={(e) => {
                e.stopPropagation?.();
                onAlternarConcluido(codigoUpper, !cursadaManual);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.btnMarcarFeita,
                cursadaManual && styles.btnDesmarcarFeita,
                pressed && styles.btnMarcarPressed,
              ]}
            >
              {salvando ? (
                <ActivityIndicator size="small" color={cursadaManual ? '#374151' : '#065F46'} />
              ) : (
                <Text
                  style={[
                    styles.btnMarcarFeitaTxt,
                    cursadaManual && styles.btnDesmarcarFeitaTxt,
                  ]}
                >
                  {cursadaManual ? 'Desmarcar' : 'Já fiz ✓'}
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  faixaExterna: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingVertical: 44,
  },
  secao: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
  },
  secaoMobile: {
    paddingHorizontal: 16,
  },
  acessorioPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  badgeStatusPre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.5,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeStatusPreOk: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  badgeStatusPrePendente: {
    backgroundColor: '#FEF3C7',
    borderColor: '#D97706',
  },
  textoBadgeStatusPre: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  textoBadgeStatusPreOk: {
    color: '#065F46',
  },
  textoBadgeStatusPrePendente: {
    color: '#92400E',
  },
  barraProgresso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 2,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 18,
    ...sombra(3),
  },
  barraProgressoOk: {
    backgroundColor: '#ECFDF5',
    borderColor: theme.colors.secondary,
  },
  barraProgressoPendente: {
    backgroundColor: '#FFFBEB',
    borderColor: '#D97706',
  },
  barraProgressoTxt: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  barraProgressoTxtOk: {
    color: '#065F46',
  },
  barraProgressoTxtPendente: {
    color: '#92400E',
  },
  barraProgressoNeutro: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  barraProgressoNeutroTxt: {
    flex: 1,
    minWidth: 200,
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  barraProgressoNeutroCta: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  badgeResumoTotal: {
    backgroundColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  textoBadgeResumoTotal: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.6,
  },
  grupos: {
    width: '100%',
    gap: 18,
  },
  gruposEmLinha: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  grupo: {
    gap: 12,
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 16,
    paddingTop: 20,
    position: 'relative',
    overflow: 'hidden',
    ...sombra(3),
  },
  grupoEmLinha: {
    flex: 1,
  },
  faixaTopoGrupo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
  },
  cabecalhoGrupo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  tituloGrupoWrapper: {
    flex: 1,
    gap: 2,
  },
  tituloGrupo: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  descricaoGrupo: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.text.secondary,
  },
  badgeContagem: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 2,
  },
  textoBadgeContagem: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
  },
  textoBadgeContagemVazia: {
    color: theme.colors.darkCharcoal,
  },
  caixaVazia: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.colors.lightGray,
    paddingHorizontal: 14,
    paddingVertical: 16,
    gap: 2,
  },
  vazio: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.text.secondary,
  },
  subVazio: {
    fontSize: 11.5,
    fontWeight: '500',
    color: theme.colors.gray,
  },
  arvore: {
    gap: 10,
  },
  arvoreAninhada: {
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderWidth: 1.5,
    borderColor: theme.colors.gray,
    borderStyle: 'dashed',
    padding: 10,
    gap: 8,
  },
  legendaWrapper: {
    paddingBottom: 2,
  },
  legendaArvore: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.text.secondary,
  },
  divisorConector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 2,
  },
  linhaConector: {
    flex: 1,
    height: 1.5,
    backgroundColor: theme.colors.lightGray,
  },
  pilulaConector: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 2,
  },
  pilulaConectorOu: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  textoConector: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.8,
  },
  textoConectorOu: {
    color: theme.colors.dark,
  },
  requisito: {
    gap: 8,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    padding: 12,
    ...sombra(2.5),
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.15s ease, background-color 0.15s ease' } as object)
      : {}),
  },
  requisitoFeita: {
    backgroundColor: '#ECFDF5',
    borderColor: theme.colors.secondary,
  },
  requisitoReprovada: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },
  requisitoTrancada: {
    backgroundColor: '#FFFBEB',
    borderColor: '#D97706',
  },
  requisitoIndisponivel: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.gray,
    opacity: 0.85,
  },
  requisitoHover: {
    backgroundColor: '#FFFDF7',
    transform: [{ translateY: -2 }],
  },
  requisitoPressionado: {
    backgroundColor: theme.colors.beige,
    transform: [{ translateY: 1 }],
  },
  requisitoTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  requisitoBadgesEsquerda: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  pillReqStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  pillReqVerde: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  pillReqVerdeTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.3,
  },
  pillReqVermelho: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  pillReqVermelhoTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#991B1B',
    letterSpacing: 0.3,
  },
  pillReqAmarelo: {
    backgroundColor: '#FEF3C7',
    borderColor: '#D97706',
  },
  pillReqAmareloTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#92400E',
    letterSpacing: 0.3,
  },
  tagCodigo: {
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 2,
  },
  tagCodigoIndisponivel: {
    backgroundColor: theme.colors.gray,
  },
  textoTagCodigo: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.5,
  },
  tagDepto: {
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
  },
  textoTagDepto: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  badgeAbrir: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  textoBadgeAbrir: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  textoIndisponivel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: theme.colors.gray,
    letterSpacing: 0.4,
  },
  requisitoNome: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.dark,
    lineHeight: 19,
  },
  requisitoNomeIndisponivel: {
    color: theme.colors.text.secondary,
    fontWeight: '700',
  },
  requisitoRodape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: 'rgba(31, 31, 31, 0.14)',
  },
  requisitoMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnMarcarFeita: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    minWidth: 66,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  btnDesmarcarFeita: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.dark,
  },
  btnMarcarFeitaTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#065F46',
  },
  btnDesmarcarFeitaTxt: {
    color: theme.colors.dark,
  },
  btnMarcarPressed: {
    transform: [{ scale: 0.96 }],
  },
  metaRequisito: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  metaSeparador: {
    fontSize: 11,
    color: theme.colors.gray,
  },
});