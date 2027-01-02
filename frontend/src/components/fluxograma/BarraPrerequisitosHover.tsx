import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Lock,
  Pin,
  X,
} from 'lucide-react-native';
import { curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import type { FluxogramaMateria } from '../../services/api';
import type { ArvoreRequisito } from '../../types/materia';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { sombra } from '../../screens/materia/estilos';
import { normalizarCodigo } from './FluxogramaHelpers';

export interface BarraPrerequisitosHoverProps {
  materia: FluxogramaMateria;
  autenticado?: boolean;
  codigosConcluidos: Set<string>;
  fixada?: boolean;
  compacto?: boolean;
  onLimparFixacao?: () => void;
  onSelectMateria: (codigo: string) => void;
}

const transitionWeb =
  Platform.OS === 'web'
    ? ({
        transitionProperty: 'opacity, transform',
        transitionDuration: '180ms',
        transitionTimingFunction: curvaCss.saida,
      } as object)
    : {};

function RenderArvoreMini({
  arvore,
  nomesPorCodigo,
  codigosConcluidos,
  autenticado,
  onSelectMateria,
}: {
  arvore: ArvoreRequisito | ArvoreRequisito[];
  nomesPorCodigo: Map<string, string | null>;
  codigosConcluidos: Set<string>;
  autenticado: boolean;
  onSelectMateria: (codigo: string) => void;
}) {
  if (Array.isArray(arvore)) {
    return (
      <RenderArvoreMini
        arvore={{ 'relação': 'AND', condicao: arvore }}
        nomesPorCodigo={nomesPorCodigo}
        codigosConcluidos={codigosConcluidos}
        autenticado={autenticado}
        onSelectMateria={onSelectMateria}
      />
    );
  }

  if ('codigo' in arvore) {
    const cod = normalizarCodigo(arvore.codigo);
    const nome = nomesPorCodigo.get(cod);
    const concluida = codigosConcluidos.has(cod);
    return (
      <Pressable
        onPress={() => onSelectMateria(cod)}
        accessibilityRole="link"
        style={({ pressed }) => [
          styles.chipReq,
          concluida ? styles.chipReqOk : autenticado ? styles.chipReqPend : styles.chipReqNeutro,
          pressed && styles.chipPressed,
        ]}
      >
        {autenticado ? (
          concluida ? (
            <CheckCircle2 size={11} color="#065F46" strokeWidth={2.7} />
          ) : (
            <Lock size={10} color="#92400E" strokeWidth={2.6} />
          )
        ) : null}
        <Text
          style={[
            styles.chipReqCod,
            concluida ? styles.chipReqCodOk : autenticado ? styles.chipReqCodPend : null,
          ]}
        >
          {cod}
        </Text>
        {nome ? (
          <Text style={styles.chipReqNome} numberOfLines={1}>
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
            <View style={[styles.pilulaOperador, ehOu && styles.pilulaOperadorOu]}>
              <Text style={[styles.pilulaOperadorTxt, ehOu && styles.pilulaOperadorOuTxt]}>
                {ehOu ? 'OU' : 'E'}
              </Text>
            </View>
          ) : null}
          <RenderArvoreMini
            arvore={filho}
            nomesPorCodigo={nomesPorCodigo}
            codigosConcluidos={codigosConcluidos}
            autenticado={autenticado}
            onSelectMateria={onSelectMateria}
          />
        </React.Fragment>
      ))}
    </View>
  );
}

export function BarraPrerequisitosHover({
  materia,
  autenticado = false,
  codigosConcluidos,
  fixada = false,
  compacto = false,
  onLimparFixacao,
  onSelectMateria,
}: BarraPrerequisitosHoverProps) {
  const nomesPorCodigo = new Map<string, string | null>(
    materia.pre_requisitos.map((r) => [normalizarCodigo(r.codigo), r.nome]),
  );

  const temPre = materia.pre_requisitos.length > 0;
  const temDesbloqueia = materia.desbloqueia.length > 0;

  return (
    <View style={[styles.container, compacto && styles.containerCompacto, transitionWeb]}>
      <View style={styles.faixaTopo} />
      <View style={styles.conteudo}>
        <View style={styles.cabecalhoRow}>
          <View style={styles.tituloWrap}>
            <View style={styles.codTag}>
              <Text style={styles.codTagTxt}>{materia.codigo_materia}</Text>
            </View>
            <Text style={styles.titulo} numberOfLines={1}>
              {formatarNomeProfessor(materia.nome)}
            </Text>
            {fixada ? (
              <View style={styles.fixadaBadge}>
                <Pin size={10} color={theme.colors.white} strokeWidth={2.5} />
                <Text style={styles.fixadaBadgeTxt}>FIXADA</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.acoesTopo}>
            <Pressable
              onPress={() => onSelectMateria(materia.codigo_materia)}
              accessibilityRole="link"
              style={({ pressed }) => [styles.btnAbrirMat, pressed && styles.chipPressed]}
            >
              <Text style={styles.btnAbrirMatTxt}>Ver matéria</Text>
              <ArrowRight size={12} color={theme.colors.white} strokeWidth={2.6} />
            </Pressable>
            {fixada && onLimparFixacao ? (
              <Pressable
                onPress={onLimparFixacao}
                accessibilityRole="button"
                accessibilityLabel="Limpar seleção fixada"
                style={({ pressed }) => [styles.btnFechar, pressed && styles.chipPressed]}
              >
                <X size={13} color={theme.colors.dark} strokeWidth={2.6} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.blocoRelacoes}>
          <View style={styles.secaoRelacao}>
            <View style={styles.labelRow}>
              <GitBranch size={12} color="#92400E" strokeWidth={2.5} />
              <Text style={styles.labelSecao}>PRÉ-REQUISITOS</Text>
            </View>
            {temPre ? (
              materia.pre_requisito_arvore ? (
                <RenderArvoreMini
                  arvore={materia.pre_requisito_arvore}
                  nomesPorCodigo={nomesPorCodigo}
                  codigosConcluidos={codigosConcluidos}
                  autenticado={autenticado}
                  onSelectMateria={onSelectMateria}
                />
              ) : (
                <View style={styles.grupoLogico}>
                  {materia.pre_requisitos.map((req) => (
                    <Pressable
                      key={req.codigo}
                      onPress={() => onSelectMateria(req.codigo)}
                      style={styles.chipReq}
                    >
                      <Text style={styles.chipReqCod}>{req.codigo}</Text>
                      {req.nome ? (
                        <Text style={styles.chipReqNome} numberOfLines={1}>
                          {formatarNomeProfessor(req.nome)}
                        </Text>
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              )
            ) : (
              <Text style={styles.textoLivre}>Sem pré-requisitos no SIGAA — livre para cursar.</Text>
            )}
          </View>

          {!compacto && temDesbloqueia ? (
            <View style={styles.secaoRelacao}>
              <Text style={[styles.labelSecao, { color: theme.colors.primary }]}>
                DESBLOQUEIA NO CURSO ({materia.desbloqueia.length})
              </Text>
              <View style={styles.grupoLogico}>
                {materia.desbloqueia.slice(0, 8).map((cod) => (
                  <Pressable
                    key={cod}
                    onPress={() => onSelectMateria(cod)}
                    style={({ pressed }) => [styles.chipDesb, pressed && styles.chipPressed]}
                  >
                    <Text style={styles.chipDesbTxt}>{cod}</Text>
                  </Pressable>
                ))}
                {materia.desbloqueia.length > 8 ? (
                  <Text style={styles.maisTxt}>+{materia.desbloqueia.length - 8}</Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(3),
  },
  containerCompacto: {
    backgroundColor: theme.colors.white,
    ...sombra(2),
  },
  faixaTopo: {
    height: 4,
    backgroundColor: theme.colors.warning,
  },
  conteudo: {
    padding: 12,
    gap: 10,
  },
  cabecalhoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  tituloWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
    minWidth: 160,
  },
  codTag: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  codTagTxt: {
    color: theme.colors.white,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  titulo: {
    color: theme.colors.dark,
    fontSize: 13,
    fontWeight: '900',
    flexShrink: 1,
  },
  fixadaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  fixadaBadgeTxt: {
    color: theme.colors.white,
    fontSize: 9,
    fontWeight: '900',
  },
  acoesTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnAbrirMat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  btnAbrirMatTxt: {
    color: theme.colors.white,
    fontSize: 10.5,
    fontWeight: '800',
  },
  btnFechar: {
    width: 24,
    height: 24,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blocoRelacoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  secaoRelacao: {
    gap: 6,
    flexShrink: 1,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  labelSecao: {
    color: '#92400E',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  grupoLogico: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  pilulaOperador: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  pilulaOperadorOu: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1,
    borderColor: theme.colors.dark,
  },
  pilulaOperadorTxt: {
    color: theme.colors.white,
    fontSize: 9,
    fontWeight: '900',
  },
  pilulaOperadorOuTxt: {
    color: theme.colors.dark,
  },
  chipReq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: theme.colors.white,
    maxWidth: 220,
  },
  chipReqOk: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  chipReqPend: {
    backgroundColor: '#FEF3C7',
    borderColor: '#D97706',
  },
  chipReqNeutro: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.dark,
  },
  chipReqCod: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  chipReqCodOk: {
    color: '#065F46',
  },
  chipReqCodPend: {
    color: '#92400E',
  },
  chipReqNome: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#374151',
    flexShrink: 1,
  },
  chipDesb: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
  },
  chipDesbTxt: {
    color: '#1E40AF',
    fontSize: 10,
    fontWeight: '900',
  },
  textoLivre: {
    color: '#065F46',
    fontSize: 11.5,
    fontWeight: '700',
  },
  maisTxt: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#4B5563',
  },
  chipPressed: {
    transform: [{ scale: 0.96 }],
  },
});
