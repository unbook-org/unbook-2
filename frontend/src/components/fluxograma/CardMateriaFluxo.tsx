import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Lock,
  PauseCircle,
  XCircle,
} from 'lucide-react-native';
import { curvaCss } from '../../constants/motion';
import { theme } from '../../constants/theme';
import type { FluxogramaMateria } from '../../services/api';
import { formatarNomeProfessor } from '../../utils/formatadorTexto';
import { sombra } from '../../screens/materia/estilos';
import type { EstadoDestaqueFluxo, StatusMateriaFluxo } from './FluxogramaHelpers';

export interface CardMateriaFluxoProps {
  materia: FluxogramaMateria;
  status: StatusMateriaFluxo;
  estadoDestaque?: EstadoDestaqueFluxo;
  autenticado?: boolean;
  cursadaManual?: boolean;
  salvando?: boolean;
  compacto?: boolean;
  alturaFixa?: number;
  destacarSemestre?: boolean;
  fixado?: boolean;
  onPress?: () => void;
  onAbrirMateria?: () => void;
  onAlternarConcluido?: (marcarConcluida: boolean) => void;
  onHoverIn?: () => void;
  onHoverOut?: () => void;
}

const transitionWeb =
  Platform.OS === 'web'
    ? ({
        transitionProperty: 'transform, opacity, border-color, background-color',
        transitionDuration: '180ms',
        transitionTimingFunction: curvaCss.saida,
      } as object)
    : {};

export function CardMateriaFluxo({
  materia,
  status,
  estadoDestaque = 'normal',
  autenticado = false,
  cursadaManual = false,
  salvando = false,
  compacto = false,
  alturaFixa,
  destacarSemestre = false,
  fixado = false,
  onPress,
  onAbrirMateria,
  onAlternarConcluido,
  onHoverIn,
  onHoverOut,
}: CardMateriaFluxoProps) {
  const nomeFormatado = formatarNomeProfessor(materia.nome);
  const depto = materia.departamento_codigo || materia.codigo_materia.replace(/[0-9]/g, '');
  const totalPre = materia.pre_requisitos.length;
  const aprovadaViaAvaliacao = status === 'aprovada';
  const feita = status === 'aprovada' || status === 'feita';

  const statusVisual = (() => {
    if (status === 'aprovada') {
      return {
        label: 'APROVADA',
        bg: '#D1FAE5',
        borda: theme.colors.secondary,
        cor: '#065F46',
        cardBg: '#F0FDF4',
        cardBorder: theme.colors.secondary,
      };
    }
    if (status === 'feita') {
      return {
        label: 'FEITA',
        bg: '#D1FAE5',
        borda: theme.colors.secondary,
        cor: '#065F46',
        cardBg: '#F0FDF4',
        cardBorder: theme.colors.secondary,
      };
    }
    if (status === 'reprovada') {
      return {
        label: 'REPROVADA',
        bg: '#FEE2E2',
        borda: theme.colors.danger,
        cor: '#991B1B',
        cardBg: '#FEF2F2',
        cardBorder: theme.colors.danger,
      };
    }
    if (status === 'trancada') {
      return {
        label: 'TRANCADA',
        bg: '#FEF3C7',
        borda: '#D97706',
        cor: '#92400E',
        cardBg: '#FFFBEB',
        cardBorder: '#D97706',
      };
    }
    if (status === 'liberada') {
      return {
        label: totalPre === 0 ? 'LIVRE' : 'LIBERADA',
        bg: '#DBEAFE',
        borda: theme.colors.primary,
        cor: '#1E40AF',
        cardBg: theme.colors.white,
        cardBorder: theme.colors.dark,
      };
    }
    return {
      label: 'PRÉ-REQ.',
      bg: '#FEF3C7',
      borda: '#D97706',
      cor: '#92400E',
      cardBg: theme.colors.surface.cardWarm,
      cardBorder: theme.colors.dark,
    };
  })();

  const destaqueStyle = (() => {
    if (estadoDestaque === 'ativo') {
      return styles.destaqueAtivo;
    }
    if (estadoDestaque === 'prerequisito') {
      return styles.destaquePrerequisito;
    }
    if (estadoDestaque === 'desbloqueia') {
      return styles.destaqueDesbloqueia;
    }
    if (estadoDestaque === 'esmaecido') {
      return styles.destaqueEsmaecido;
    }
    return null;
  })();

  const tagRelacao =
    estadoDestaque === 'prerequisito'
      ? { label: 'PRÉ-REQ', bg: '#F59E0B', color: theme.colors.dark }
      : estadoDestaque === 'desbloqueia'
        ? { label: 'DESBLOQUEIA', bg: theme.colors.primary, color: theme.colors.white }
        : estadoDestaque === 'ativo' && fixado
          ? { label: 'FIXADA', bg: theme.colors.dark, color: theme.colors.white }
          : null;

  return (
    <Pressable
      onPress={onPress ?? onAbrirMateria}
      onHoverIn={onHoverIn}
      onHoverOut={onHoverOut}
      accessibilityRole="button"
      accessibilityLabel={`${materia.codigo_materia}: ${nomeFormatado}`}
      style={({ pressed }) => [
        styles.card,
        compacto && styles.cardCompacto,
        {
          backgroundColor: statusVisual.cardBg,
          borderColor: statusVisual.cardBorder,
        },
        alturaFixa ? { height: alturaFixa } : null,
        destaqueStyle,
        pressed && styles.cardPressed,
        transitionWeb,
      ]}
    >
      {/* Topo: código + depto + status ou badge de relação */}
      <View style={styles.topoRow}>
        <View style={styles.badgesEsq}>
          <View style={styles.tagCodigo}>
            <Text style={styles.tagCodigoTxt}>{materia.codigo_materia}</Text>
          </View>
          {depto && !compacto ? (
            <View style={styles.tagDepto}>
              <Text style={styles.tagDeptoTxt}>{depto}</Text>
            </View>
          ) : null}
          {destacarSemestre && materia.semestre_ideal > 0 ? (
            <View style={styles.tagSemestre}>
              <Text style={styles.tagSemestreTxt}>{materia.semestre_ideal}º</Text>
            </View>
          ) : null}
        </View>

        {tagRelacao ? (
          <View style={[styles.relacaoPill, { backgroundColor: tagRelacao.bg }]}>
            <Text style={[styles.relacaoPillTxt, { color: tagRelacao.color }]}>
              {tagRelacao.label}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusVisual.bg, borderColor: statusVisual.borda },
            ]}
          >
            {status === 'aprovada' ? (
              <CheckCircle2 size={10} color={statusVisual.cor} strokeWidth={2.7} />
            ) : status === 'feita' ? (
              <Check size={10} color={statusVisual.cor} strokeWidth={2.9} />
            ) : status === 'reprovada' ? (
              <XCircle size={10} color={statusVisual.cor} strokeWidth={2.7} />
            ) : status === 'trancada' ? (
              <PauseCircle size={10} color={statusVisual.cor} strokeWidth={2.7} />
            ) : status === 'bloqueada' && autenticado ? (
              <Lock size={9} color={statusVisual.cor} strokeWidth={2.7} />
            ) : null}
            <Text style={[styles.statusPillTxt, { color: statusVisual.cor }]}>
              {autenticado || status === 'liberada' || totalPre > 0
                ? statusVisual.label
                : 'LIVRE'}
            </Text>
          </View>
        )}
      </View>

      {/* Nome da matéria */}
      <Text style={[styles.nome, compacto && styles.nomeCompacto]} numberOfLines={2}>
        {nomeFormatado}
      </Text>

      {/* Rodapé: créditos/CH + pré-req + ações */}
      <View style={styles.rodape}>
        <View style={styles.metaRow}>
          <Text style={styles.metaTxt}>
            {String(materia.creditos).padStart(2, '0')}cr · {materia.carga_horaria}h
          </Text>
          {totalPre > 0 ? (
            <View style={styles.preCountPill}>
              <Text style={styles.preCountTxt}>
                {totalPre} pré
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.acoesRow}>
          {autenticado && onAlternarConcluido && !aprovadaViaAvaliacao ? (
            <Pressable
              disabled={salvando}
              onPress={(e) => {
                e.stopPropagation?.();
                onAlternarConcluido(!cursadaManual);
              }}
              accessibilityRole="button"
              accessibilityLabel={
                cursadaManual
                  ? `Desmarcar ${materia.codigo_materia} como feita`
                  : `Marcar ${materia.codigo_materia} como feita`
              }
              style={({ pressed }) => [
                styles.btnFeita,
                feita && styles.btnFeitaAtivo,
                pressed && styles.btnMiniPressed,
              ]}
            >
              {salvando ? (
                <ActivityIndicator size="small" color={feita ? '#374151' : '#065F46'} />
              ) : (
                <Text style={[styles.btnFeitaTxt, feita && styles.btnFeitaAtivoTxt]}>
                  {cursadaManual ? 'Feita ✓' : 'Já fiz'}
                </Text>
              )}
            </Pressable>
          ) : null}

          {onAbrirMateria ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onAbrirMateria();
              }}
              accessibilityRole="link"
              accessibilityLabel={`Abrir página de ${materia.codigo_materia}`}
              style={({ pressed }) => [
                styles.btnAbrir,
                pressed && styles.btnMiniPressed,
              ]}
            >
              <ArrowUpRight size={13} color={theme.colors.dark} strokeWidth={2.6} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 10,
    gap: 6,
    justifyContent: 'space-between',
    ...sombra(3),
  },
  cardCompacto: {
    padding: 9,
    gap: 5,
  },
  cardPressed: {
    transform: [{ translateY: 1 }, { scale: 0.99 }],
  },
  destaqueAtivo: {
    borderColor: theme.colors.primary,
    backgroundColor: '#EFF6FF',
    transform: [{ translateY: -2 }],
    zIndex: 5,
    ...sombra(4),
  },
  destaquePrerequisito: {
    borderColor: '#D97706',
    backgroundColor: '#FEF3C7',
    zIndex: 4,
  },
  destaqueDesbloqueia: {
    borderColor: theme.colors.primary,
    backgroundColor: '#DBEAFE',
    zIndex: 4,
  },
  destaqueEsmaecido: {
    opacity: 0.28,
  },
  topoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  badgesEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  tagCodigo: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  tagCodigoTxt: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  tagDepto: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  tagDeptoTxt: {
    color: theme.colors.dark,
    fontSize: 9,
    fontWeight: '800',
  },
  tagSemestre: {
    backgroundColor: theme.colors.warning,
    borderWidth: 1,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  tagSemestreTxt: {
    color: theme.colors.dark,
    fontSize: 9,
    fontWeight: '900',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
    flexShrink: 0,
  },
  statusPillTxt: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  relacaoPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    flexShrink: 0,
  },
  relacaoPillTxt: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  nome: {
    color: theme.colors.dark,
    fontSize: 12.5,
    fontWeight: '800',
    lineHeight: 16,
  },
  nomeCompacto: {
    fontSize: 12,
    lineHeight: 15,
  },
  rodape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(31,31,31,0.12)',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  metaTxt: {
    color: '#4B5563',
    fontSize: 10,
    fontWeight: '700',
  },
  preCountPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  preCountTxt: {
    color: '#92400E',
    fontSize: 9,
    fontWeight: '800',
  },
  acoesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  btnFeita: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  btnFeitaAtivo: {
    backgroundColor: theme.colors.surface.card,
    borderColor: theme.colors.dark,
  },
  btnFeitaTxt: {
    color: '#065F46',
    fontSize: 9.5,
    fontWeight: '900',
  },
  btnFeitaAtivoTxt: {
    color: theme.colors.dark,
  },
  btnAbrir: {
    width: 22,
    height: 22,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnMiniPressed: {
    transform: [{ scale: 0.94 }],
  },
});
