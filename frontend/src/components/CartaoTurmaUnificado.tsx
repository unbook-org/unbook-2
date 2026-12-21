import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import { AvatarDocente } from '../screens/materia/sections/AvatarDocente';
import { detectarTurno, ESTILOS_TURNO } from '../screens/materia/turnos';
import type { ProfessorResumo } from '../types/materia';
import { formatarNomeProfessor } from '../utils/formatadorTexto';
import { estruturarHorario } from '../utils/horario';
import { CartoonButton } from './CartoonButton';

const DIAS_SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'] as const;

export interface CartaoTurmaUnificadoProps {
  codigoTurma: string;
  semestre?: string;
  horarioBruto: string;
  localSala?: string | null;
  vagasOfertadas: number;
  vagasOcupadas: number;
  tituloTopo?: string;
  subtituloTopo?: string;
  professores?: ProfessorResumo[];
  indiceDocente?: number;
  onAcessarProfessor?: (slug: string) => void;
  destaque?: boolean;
  acaoLabel?: string;
  onPressCard?: () => void;
  onPressAcao?: () => void;
  rodapeCustomizado?: React.ReactNode;
}

export function CartaoTurmaUnificado({
  codigoTurma,
  semestre,
  horarioBruto,
  localSala,
  vagasOfertadas,
  vagasOcupadas,
  tituloTopo,
  subtituloTopo,
  professores,
  indiceDocente = 0,
  onAcessarProfessor,
  destaque = false,
  acaoLabel = 'Ver avaliações com o docente →',
  onPressCard,
  onPressAcao,
  rodapeCustomizado,
}: CartaoTurmaUnificadoProps) {
  const turno = ESTILOS_TURNO[detectarTurno(horarioBruto)];
  const blocos = estruturarHorario(horarioBruto);
  const diasAtivos = new Set(blocos?.flatMap((b) => b.dias) ?? []);
  const livres = Math.max(0, vagasOfertadas - vagasOcupadas);
  const pctOcupacao =
    vagasOfertadas > 0
      ? Math.min(100, Math.round((vagasOcupadas / vagasOfertadas) * 100))
      : 0;

  const [entrada] = useState(() => new Animated.Value(0));
  const [hover, setHover] = useState(false);
  const useNative = Platform.OS !== 'web';

  useEffect(() => {
    Animated.timing(entrada, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: useNative,
    }).start();
  }, [entrada, useNative]);

  const translateY = entrada.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });

  const listaProfs = professores ?? [];
  const profPrincipal = listaProfs[0] ?? null;

  return (
    <Animated.View
      style={[
        styles.animWrap,
        {
          opacity: entrada,
          transform: [
            { translateY: hover ? -6 : translateY },
            { rotate: hover ? '-1.2deg' : '0deg' },
          ],
        },
      ]}
    >
      <Pressable
        disabled={!onPressCard}
        onPress={onPressCard}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        style={({ pressed }) => [
          styles.card,
          destaque && styles.cardDestaque,
          hover && styles.cardHover,
          pressed && onPressCard && styles.cardPressed,
        ]}
      >
        {/* Faixa superior bege (padrão do preview) */}
        <View style={styles.faixa}>
          <View style={styles.faixaLeft}>
            <View style={styles.numeroBox}>
              <Text style={styles.numeroTxt}>{codigoTurma || '01'}</Text>
            </View>
            <View style={styles.faixaTextos}>
              <Text style={styles.codigoLabel}>
                TURMA {codigoTurma || '01'}
                {semestre ? ` • ${semestre}` : ''}
              </Text>
              <Text style={styles.sigaaCode} numberOfLines={1}>
                {horarioBruto || 'Horário a definir'}
              </Text>
            </View>
          </View>

          <View style={[styles.turnoPill, { backgroundColor: turno.forte }]}>
            <Text style={[styles.turnoTxt, { color: turno.textoForte }]}>{turno.label}</Text>
          </View>
        </View>

        {/* Corpo do cartão */}
        <View style={styles.corpo}>
          {tituloTopo || subtituloTopo ? (
            <View style={styles.topoExtra}>
              {tituloTopo ? <Text style={styles.topoExtraKicker}>{tituloTopo}</Text> : null}
              {subtituloTopo ? (
                <Text style={styles.topoExtraTitulo} numberOfLines={2}>
                  {subtituloTopo}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Bloco do(s) docente(s) com foto/iniciais + nome (como estava antes) */}
          {listaProfs.length > 0 ? (
            <View style={styles.docenteBloco}>
              <View style={styles.avataresRow}>
                {listaProfs.slice(0, 3).map((prof, idx) => (
                  <View key={prof.slug} style={idx > 0 ? styles.avatarSobreposto : undefined}>
                    <AvatarDocente
                      nome={formatarNomeProfessor(prof.nome_completo)}
                      urlFoto={prof.url_foto}
                      tamanho={42}
                      indice={indiceDocente + idx}
                      corBorda={turno.forte}
                      espessuraBorda={2.5}
                    />
                  </View>
                ))}
              </View>

              <View style={styles.docenteTextos}>
                <Text style={styles.miniLabel}>
                  {listaProfs.length > 1 ? `DOCENTES (${listaProfs.length})` : 'DOCENTE'}
                </Text>
                {onAcessarProfessor && profPrincipal ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      onAcessarProfessor(profPrincipal.slug);
                    }}
                    style={({ pressed }) => [pressed && styles.linkProfPressed]}
                  >
                    <Text style={styles.docenteNomeLink} numberOfLines={2}>
                      {listaProfs.map((p) => formatarNomeProfessor(p.nome_completo)).join(' + ')}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={styles.docenteNome} numberOfLines={2}>
                    {listaProfs.map((p) => formatarNomeProfessor(p.nome_completo)).join(' + ')}
                  </Text>
                )}
              </View>
            </View>
          ) : null}

          {/* Quadrados dos dias da semana com a cor do turno (Manhã / Tarde / Noite) */}
          <View style={styles.semanaBox}>
            <Text style={styles.miniLabel}>DIAS DA SEMANA</Text>
            <View style={styles.semanaRow}>
              {DIAS_SEMANA.map((dia) => {
                const ativo = diasAtivos.has(dia);
                return (
                  <View
                    key={dia}
                    style={[
                      styles.diaQuadrado,
                      ativo && { backgroundColor: turno.forte, borderColor: theme.colors.dark },
                    ]}
                  >
                    <Text
                      style={[
                        styles.diaQuadradoTxt,
                        ativo && { color: turno.textoForte, fontWeight: '900' },
                      ]}
                    >
                      {dia}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Cards de horário do preview */}
          <View style={styles.horariosWrap}>
            <Text style={styles.miniLabel}>HORÁRIOS</Text>
            <View style={styles.horariosLista}>
              {blocos && blocos.length > 0 ? (
                blocos.map((b, i) => (
                  <View key={i} style={styles.horarioRow}>
                    <View style={styles.diasChipsRow}>
                      {b.dias.map((d) => (
                        <View key={d} style={styles.diaChip}>
                          <Text style={styles.diaChipTxt}>{d}</Text>
                        </View>
                      ))}
                    </View>
                    <Text style={styles.horaTxt}>
                      {b.inicio.replace(':00', 'h')} – {b.fim.replace(':00', 'h')}
                    </Text>
                  </View>
                ))
              ) : (
                <View style={styles.horarioRow}>
                  <Text style={styles.horaTxt}>{horarioBruto || 'Horário a definir'}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Local / Sala */}
          <View style={styles.localRow}>
            <Text style={styles.localLabel}>LOCAL / SALA</Text>
            <Text style={styles.localValor} numberOfLines={1}>
              {localSala?.trim() || 'A definir'}
            </Text>
          </View>

          {/* Rodapé fixo: Vagas + Ação */}
          <View style={styles.rodapeFixo}>
            <View style={styles.vagasBlock}>
              <View style={styles.vagasTop}>
                <Text style={styles.vagasLivres}>
                  {vagasOfertadas > 0
                    ? `${livres} ${livres === 1 ? 'vaga livre' : 'vagas livres'}`
                    : 'Vagas não informadas'}
                </Text>
                <Text style={styles.vagasOcupadas}>
                  {vagasOfertadas > 0
                    ? `${vagasOcupadas}/${vagasOfertadas} ocupadas (${pctOcupacao}%)`
                    : '—'}
                </Text>
              </View>
              <View style={styles.vagasBar}>
                <View style={[styles.vagasBarFill, { width: `${pctOcupacao}%` }]} />
              </View>
            </View>

            {rodapeCustomizado ? (
              rodapeCustomizado
            ) : onPressAcao ? (
              <CartoonButton
                variant="primary"
                size="sm"
                style={styles.botaoFull}
                onPress={onPressAcao}
              >
                {acaoLabel}
              </CartoonButton>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const sombraCartao = Platform.select({
  web: { boxShadow: `5px 5px 0px ${theme.colors.dark}` } as object,
  default: {
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
});

const styles = StyleSheet.create({
  animWrap: {
    flex: 1,
    ...(Platform.OS === 'web'
      ? ({ height: '100%', transition: 'transform 0.18s ease' } as object)
      : {}),
  },
  card: {
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    overflow: 'hidden',
    flex: 1,
    ...(Platform.OS === 'web'
      ? ({
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          transition: 'box-shadow 0.18s ease',
        } as object)
      : {}),
    ...sombraCartao,
  },
  cardHover: {
    ...(Platform.OS === 'web'
      ? ({ boxShadow: `7px 7px 0px ${theme.colors.dark}` } as object)
      : {}),
  },
  cardDestaque: {
    borderColor: theme.colors.warning,
  },
  cardPressed: {
    transform: [{ translateY: 1 }],
  },
  faixa: {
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
  faixaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  faixaTextos: {
    flex: 1,
  },
  numeroBox: {
    width: 36,
    height: 36,
    borderRadius: 4,
    backgroundColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numeroTxt: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.white,
  },
  codigoLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.6,
  },
  sigaaCode: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  turnoPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  turnoTxt: {
    fontSize: 10.5,
    fontWeight: '900',
  },
  corpo: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  topoExtra: {
    gap: 2,
  },
  topoExtraKicker: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.secondary,
    letterSpacing: 0.6,
  },
  topoExtraTitulo: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    lineHeight: 20,
  },
  docenteBloco: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    padding: 8,
  },
  avataresRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarSobreposto: {
    marginLeft: -10,
  },
  docenteTextos: {
    flex: 1,
    gap: 1,
  },
  docenteNome: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  docenteNomeLink: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.secondary,
    textDecorationLine: 'underline',
  },
  linkProfPressed: {
    opacity: 0.75,
  },
  semanaBox: {
    gap: 6,
  },
  miniLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.7,
  },
  semanaRow: {
    flexDirection: 'row',
    gap: 5,
  },
  diaQuadrado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    backgroundColor: '#F5F5F4',
  },
  diaQuadradoTxt: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.gray,
  },
  horariosWrap: {
    gap: 6,
  },
  horariosLista: {
    gap: 6,
  },
  horarioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F5F4',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  diasChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  diaChip: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: '#D6D3D1',
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  diaChipTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  horaTxt: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  localRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F5F4',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  localLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.text.secondary,
    letterSpacing: 0.6,
  },
  localValor: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
    flexShrink: 1,
    textAlign: 'right',
  },
  rodapeFixo: {
    marginTop: 'auto',
    gap: 12,
    paddingTop: 4,
  },
  vagasBlock: {
    gap: 5,
  },
  vagasTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vagasLivres: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.secondary,
  },
  vagasOcupadas: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.text.secondary,
  },
  vagasBar: {
    height: 6,
    backgroundColor: '#E7E5E4',
    borderRadius: 3,
    overflow: 'hidden',
  },
  vagasBarFill: {
    height: '100%',
    backgroundColor: theme.colors.secondary,
  },
  botaoFull: {
    width: '100%',
  },
});
