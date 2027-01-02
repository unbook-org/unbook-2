import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  GitBranch,
  Lock,
  PauseCircle,
  X,
  XCircle,
} from 'lucide-react-native';
import { CartoonButton } from '../CartoonButton';
import { theme } from '../../constants/theme';
import type { FluxogramaMateria } from '../../services/api';
import type { ArvoreRequisito } from '../../types/materia';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { sombra } from '../../screens/materia/estilos';
import {
  normalizarCodigo,
  type StatusMateriaFluxo,
} from './FluxogramaHelpers';

export interface PainelDetalheMateriaFluxoProps {
  materia: FluxogramaMateria | null;
  status: StatusMateriaFluxo | null;
  autenticado: boolean;
  codigosConcluidos: Set<string>;
  cursadaManual: boolean;
  salvando: boolean;
  fixada: boolean;
  onLimparFixacao: () => void;
  onFocarMateria: (codigo: string) => void;
  onAbrirMateria: (codigo: string, nivelRaw?: string | null) => void;
  onAlternarConcluido: (codigo: string, marcarConcluida: boolean) => void;
}

function ArvoreReqsLateral({
  arvore,
  nomesPorCodigo,
  codigosConcluidos,
  autenticado,
  onFocarMateria,
}: {
  arvore: ArvoreRequisito | ArvoreRequisito[];
  nomesPorCodigo: Map<string, string | null>;
  codigosConcluidos: Set<string>;
  autenticado: boolean;
  onFocarMateria: (codigo: string) => void;
}) {
  if (Array.isArray(arvore)) {
    return (
      <ArvoreReqsLateral
        arvore={{ 'relação': 'AND', condicao: arvore }}
        nomesPorCodigo={nomesPorCodigo}
        codigosConcluidos={codigosConcluidos}
        autenticado={autenticado}
        onFocarMateria={onFocarMateria}
      />
    );
  }

  if ('codigo' in arvore) {
    const cod = normalizarCodigo(arvore.codigo);
    const nome = nomesPorCodigo.get(cod);
    const feita = codigosConcluidos.has(cod);
    return (
      <Pressable
        onPress={() => onFocarMateria(cod)}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.reqCardMini,
          feita ? styles.reqCardOk : autenticado ? styles.reqCardPend : styles.reqCardNeutro,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.reqCardMiniTop}>
          <Text style={styles.reqCardCod}>{cod}</Text>
          {autenticado ? (
            feita ? (
              <CheckCircle2 size={12} color="#065F46" strokeWidth={2.7} />
            ) : (
              <Lock size={11} color="#92400E" strokeWidth={2.6} />
            )
          ) : null}
        </View>
        {nome ? (
          <Text style={styles.reqCardNome} numberOfLines={2}>
            {formatarNomeProfessor(nome)}
          </Text>
        ) : null}
      </Pressable>
    );
  }

  const ehOu = arvore['relação'] === 'OR';
  const filhos = arvore.condicao ?? [];
  return (
    <View style={styles.grupoLogico}>
      {filhos.map((filho, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 ? (
            <View style={styles.divisorOperador}>
              <View style={styles.linhaDivisor} />
              <View style={[styles.pilulaOp, ehOu && styles.pilulaOpOu]}>
                <Text style={[styles.pilulaOpTxt, ehOu && styles.pilulaOpOuTxt]}>
                  {ehOu ? 'OU' : 'E'}
                </Text>
              </View>
              <View style={styles.linhaDivisor} />
            </View>
          ) : null}
          <ArvoreReqsLateral
            arvore={filho}
            nomesPorCodigo={nomesPorCodigo}
            codigosConcluidos={codigosConcluidos}
            autenticado={autenticado}
            onFocarMateria={onFocarMateria}
          />
        </React.Fragment>
      ))}
    </View>
  );
}

const STATUS_STYLE_MAP: Record<
  StatusMateriaFluxo,
  { label: string; bg: string; borda: string; cor: string }
> = {
  aprovada: { label: 'APROVADA', bg: '#D1FAE5', borda: theme.colors.secondary, cor: '#065F46' },
  feita: { label: 'FEITA', bg: '#D1FAE5', borda: theme.colors.secondary, cor: '#065F46' },
  reprovada: { label: 'REPROVADA', bg: '#FEE2E2', borda: theme.colors.danger, cor: '#991B1B' },
  trancada: { label: 'TRANCADA', bg: '#FEF3C7', borda: '#D97706', cor: '#92400E' },
  liberada: { label: 'LIBERADA', bg: '#DBEAFE', borda: theme.colors.primary, cor: '#1E40AF' },
  bloqueada: { label: 'PRÉ-REQ. PENDENTE', bg: '#FEF3C7', borda: '#D97706', cor: '#92400E' },
};

export function PainelDetalheMateriaFluxo({
  materia,
  status,
  autenticado,
  codigosConcluidos,
  cursadaManual,
  salvando,
  fixada,
  onLimparFixacao,
  onFocarMateria,
  onAbrirMateria,
  onAlternarConcluido,
}: PainelDetalheMateriaFluxoProps) {
  return (
    <View style={styles.panel}>
      <View style={styles.headerRow}>
        <BookOpen size={15} color={theme.colors.dark} strokeWidth={2.6} />
        <Text style={styles.headerTitle}>RESUMO DA MATÉRIA</Text>
        {fixada ? (
          <Pressable
            onPress={onLimparFixacao}
            accessibilityLabel="Fechar resumo fixado"
            style={styles.closeBtn}
          >
            <X size={14} color={theme.colors.dark} strokeWidth={2.6} />
          </Pressable>
        ) : null}
      </View>

      {!materia || !status ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Clique em uma matéria</Text>
          <Text style={styles.emptyDesc}>
            Selecione ou passe o mouse em qualquer disciplina da grade para ver o resumo, créditos, pré-requisitos e o que ela desbloqueia.
          </Text>

          <View style={styles.legendaWrap}>
            <Text style={styles.legendaTitulo}>LEGENDA DO FLUXO</Text>
            <View style={styles.legendaRow}>
              <View style={[styles.legendaDot, { backgroundColor: '#D1FAE5', borderColor: theme.colors.secondary }]} />
              <Text style={styles.legendaTxt}>Concluída / Aprovada</Text>
            </View>
            <View style={styles.legendaRow}>
              <View style={[styles.legendaDot, { backgroundColor: '#FEF3C7', borderColor: '#D97706' }]} />
              <Text style={styles.legendaTxt}>Pré-requisito em destaque</Text>
            </View>
            <View style={styles.legendaRow}>
              <View style={[styles.legendaDot, { backgroundColor: '#DBEAFE', borderColor: theme.colors.primary }]} />
              <Text style={styles.legendaTxt}>Desbloqueia / Liberada</Text>
            </View>
          </View>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.bodyScroll}>
          {(() => {
            const st = STATUS_STYLE_MAP[status];
            const nomesPorCodigo = new Map<string, string | null>(
              materia.pre_requisitos.map((r) => [normalizarCodigo(r.codigo), r.nome]),
            );
            const aprovadaViaAvaliacao = status === 'aprovada';

            return (
              <View style={styles.fichaCard}>
                <View style={[styles.faixaTopo, { backgroundColor: st.borda }]} />
                <View style={styles.fichaBody}>
                  <View style={styles.badgesRow}>
                    <View style={styles.codTag}>
                      <Text style={styles.codTagTxt}>{materia.codigo_materia}</Text>
                    </View>
                    <View style={styles.semTag}>
                      <Text style={styles.semTagTxt}>
                        {materia.semestre_ideal > 0
                          ? `${materia.semestre_ideal}º SEM`
                          : 'OPTATIVA'}
                      </Text>
                    </View>
                    <View style={[styles.statusTag, { backgroundColor: st.bg, borderColor: st.borda }]}>
                      {status === 'aprovada' ? (
                        <CheckCircle2 size={10} color={st.cor} strokeWidth={2.7} />
                      ) : status === 'feita' ? (
                        <Check size={10} color={st.cor} strokeWidth={2.8} />
                      ) : status === 'reprovada' ? (
                        <XCircle size={10} color={st.cor} strokeWidth={2.7} />
                      ) : status === 'trancada' ? (
                        <PauseCircle size={10} color={st.cor} strokeWidth={2.7} />
                      ) : status === 'bloqueada' && autenticado ? (
                        <Lock size={9.5} color={st.cor} strokeWidth={2.6} />
                      ) : null}
                      <Text style={[styles.statusTagTxt, { color: st.cor }]}>{st.label}</Text>
                    </View>
                  </View>

                  <Text style={styles.tituloMat}>
                    {formatarNomeProfessor(materia.nome)}
                  </Text>
                  {materia.departamento_codigo ? (
                    <Text style={styles.deptoSub}>Departamento: {materia.departamento_codigo}</Text>
                  ) : null}

                  <View style={styles.metricasRow}>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{materia.creditos}</Text>
                      <Text style={styles.metricaLbl}>CRÉDITOS</Text>
                    </View>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{materia.carga_horaria}h</Text>
                      <Text style={styles.metricaLbl}>CARGA H.</Text>
                    </View>
                    <View style={styles.metricaBox}>
                      <Text style={styles.metricaNum}>{materia.pre_requisitos.length}</Text>
                      <Text style={styles.metricaLbl}>PRÉ-REQS</Text>
                    </View>
                  </View>

                  {/* Pré-requisitos */}
                  <View style={styles.blocoSection}>
                    <View style={styles.blocoLabelRow}>
                      <GitBranch size={12} color="#92400E" strokeWidth={2.5} />
                      <Text style={styles.blocoLabel}>PRÉ-REQUISITOS</Text>
                    </View>
                    {materia.pre_requisitos.length === 0 ? (
                      <View style={styles.livreBox}>
                        <Text style={styles.livreTxt}>
                          Sem pré-requisitos no SIGAA — livre para cursar.
                        </Text>
                      </View>
                    ) : materia.pre_requisito_arvore ? (
                      <ArvoreReqsLateral
                        arvore={materia.pre_requisito_arvore}
                        nomesPorCodigo={nomesPorCodigo}
                        codigosConcluidos={codigosConcluidos}
                        autenticado={autenticado}
                        onFocarMateria={onFocarMateria}
                      />
                    ) : (
                      <View style={styles.grupoLogico}>
                        {materia.pre_requisitos.map((r) => (
                          <Pressable
                            key={r.codigo}
                            onPress={() => onFocarMateria(r.codigo)}
                            style={styles.reqCardMini}
                          >
                            <Text style={styles.reqCardCod}>{r.codigo}</Text>
                            {r.nome ? (
                              <Text style={styles.reqCardNome}>{formatarNomeProfessor(r.nome)}</Text>
                            ) : null}
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>

                  {/* Co-requisitos */}
                  {materia.co_requisitos.length > 0 ? (
                    <View style={styles.blocoSection}>
                      <Text style={[styles.blocoLabel, { color: theme.colors.primary }]}>
                        CO-REQUISITOS ({materia.co_requisitos.length})
                      </Text>
                      <View style={styles.chipsWrap}>
                        {materia.co_requisitos.map((r) => (
                          <Pressable
                            key={r.codigo}
                            onPress={() => onFocarMateria(r.codigo)}
                            style={styles.chipCoReq}
                          >
                            <Text style={styles.chipCoReqTxt}>{r.codigo}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  {/* Desbloqueia */}
                  {materia.desbloqueia.length > 0 ? (
                    <View style={styles.blocoSection}>
                      <Text style={[styles.blocoLabel, { color: theme.colors.primary }]}>
                        DESBLOQUEIA NO CURSO ({materia.desbloqueia.length})
                      </Text>
                      <View style={styles.chipsWrap}>
                        {materia.desbloqueia.map((cod) => (
                          <Pressable
                            key={cod}
                            onPress={() => onFocarMateria(cod)}
                            style={styles.chipDesb}
                          >
                            <Text style={styles.chipDesbTxt}>{cod}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  {/* Ações */}
                  <View style={styles.acoesCol}>
                    {autenticado && !aprovadaViaAvaliacao ? (
                      <Pressable
                        disabled={salvando}
                        onPress={() => onAlternarConcluido(materia.codigo_materia, !cursadaManual)}
                        style={({ pressed }) => [
                          styles.btnMarcar,
                          cursadaManual && styles.btnMarcarFeita,
                          pressed && styles.pressed,
                        ]}
                      >
                        {salvando ? (
                          <ActivityIndicator size="small" color={theme.colors.dark} />
                        ) : (
                          <>
                            <Check size={14} color={cursadaManual ? theme.colors.dark : '#065F46'} strokeWidth={2.7} />
                            <Text
                              style={[
                                styles.btnMarcarTxt,
                                cursadaManual && styles.btnMarcarFeitaTxt,
                              ]}
                            >
                              {cursadaManual ? 'Desmarcar como feita' : 'Marcar como já feita'}
                            </Text>
                          </>
                        )}
                      </Pressable>
                    ) : null}

                    <CartoonButton
                      variant="primary"
                      size="sm"
                      fullWidth
                      rightIcon={<ArrowRight size={14} color={theme.colors.white} strokeWidth={2.6} />}
                      onPress={() =>
                        onAbrirMateria(materia.codigo_materia, materia.nivel_de_ensino)
                      }
                    >
                      Abrir página da matéria
                    </CartoonButton>
                  </View>
                </View>
              </View>
            );
          })()}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    backgroundColor: '#FAF7EE',
    padding: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headerTitle: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.7,
  },
  closeBtn: {
    padding: 3,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  emptyCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 16,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  emptyDesc: {
    fontSize: 12,
    lineHeight: 17.5,
    color: '#4B5563',
    fontWeight: '500',
  },
  legendaWrap: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(31,31,31,0.12)',
    gap: 7,
  },
  legendaTitulo: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.6,
  },
  legendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendaDot: {
    width: 12,
    height: 12,
    borderRadius: 2,
    borderWidth: 1.5,
  },
  legendaTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#374151',
  },
  bodyScroll: {
    paddingBottom: 16,
  },
  fichaCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(3),
  },
  faixaTopo: {
    height: 6,
    width: '100%',
  },
  fichaBody: {
    padding: 14,
    gap: 12,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    alignItems: 'center',
  },
  codTag: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
  },
  codTagTxt: {
    color: theme.colors.white,
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  semTag: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  semTagTxt: {
    color: theme.colors.dark,
    fontSize: 9,
    fontWeight: '900',
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1.5,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusTagTxt: {
    fontSize: 9,
    fontWeight: '900',
  },
  tituloMat: {
    fontSize: 16.5,
    lineHeight: 21,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  deptoSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
    marginTop: -6,
  },
  metricasRow: {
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
  blocoSection: {
    gap: 7,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(31,31,31,0.12)',
  },
  blocoLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  blocoLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#92400E',
    letterSpacing: 0.6,
  },
  livreBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: 3,
    padding: 9,
  },
  livreTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#065F46',
  },
  grupoLogico: {
    gap: 6,
  },
  divisorOperador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  linhaDivisor: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(31,31,31,0.2)',
  },
  pilulaOp: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  pilulaOpOu: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1,
    borderColor: theme.colors.dark,
  },
  pilulaOpTxt: {
    fontSize: 8.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  pilulaOpOuTxt: {
    color: theme.colors.dark,
  },
  reqCardMini: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    padding: 8,
    gap: 2,
  },
  reqCardOk: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  reqCardPend: {
    backgroundColor: '#FEF3C7',
    borderColor: '#D97706',
  },
  reqCardNeutro: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderColor: theme.colors.dark,
  },
  reqCardMiniTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reqCardCod: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  reqCardNome: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
    lineHeight: 14,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  chipCoReq: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
  },
  chipCoReqTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  chipDesb: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
  },
  chipDesbTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1E40AF',
  },
  acoesCol: {
    gap: 8,
    paddingTop: 6,
  },
  btnMarcar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#D1FAE5',
    borderWidth: 2,
    borderColor: theme.colors.secondary,
    borderRadius: 3,
    paddingVertical: 8,
  },
  btnMarcarFeita: {
    backgroundColor: theme.colors.surface.card,
    borderColor: theme.colors.dark,
  },
  btnMarcarTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#065F46',
  },
  btnMarcarFeitaTxt: {
    color: theme.colors.dark,
  },
});
