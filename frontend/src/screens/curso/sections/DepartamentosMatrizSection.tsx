import React, { useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Building2 } from 'lucide-react-native';
import { theme } from '../../../constants/theme';
import type { FluxogramaCurso } from '../../../services/api';
import { sombra } from '../../materia/estilos';

const CORES_TOP = [
  theme.colors.primary,
  theme.colors.secondary,
  '#F27121',
  '#7C3AED',
  theme.colors.warning,
];

export interface DepartamentosMatrizSectionProps {
  fluxo: FluxogramaCurso;
}

export function DepartamentosMatrizSection({
  fluxo,
}: DepartamentosMatrizSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const departamentos = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const sem of fluxo.semestres) {
      for (const mat of sem.materias) {
        const cod = (mat.departamento_codigo || mat.codigo_materia.replace(/[0-9]/g, '') || 'OUT').toUpperCase();
        mapa.set(cod, (mapa.get(cod) ?? 0) + 1);
      }
    }
    for (const mat of fluxo.optativas) {
      const cod = (mat.departamento_codigo || mat.codigo_materia.replace(/[0-9]/g, '') || 'OUT').toUpperCase();
      mapa.set(cod, (mapa.get(cod) ?? 0) + 1);
    }
    return Array.from(mapa.entries())
      .map(([codigo, count]) => ({ codigo, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [fluxo]);

  const maxDeptCount = departamentos[0]?.count ?? 1;
  const totalComponentes = departamentos.reduce((acc, d) => acc + d.count, 0);

  return (
    <View nativeID="curso-departamentos" style={styles.faixa}>
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        <View style={styles.headerSecao}>
          <View style={styles.kickerRow}>
            <View style={styles.kickerBadge}>
              <Text style={styles.kickerTxt}>04</Text>
            </View>
            <Text style={styles.kickerLabel}>DEPARTAMENTOS DA MATRIZ</Text>
          </View>
          <View style={styles.tituloRow}>
            <Text style={[styles.tituloSecao, isMobile && styles.tituloSecaoMobile]}>
              Departamentos que constroem o curso
            </Text>
            <View style={styles.totalPill}>
              <Building2 size={14} color={theme.colors.dark} strokeWidth={2.5} />
              <Text style={styles.totalPillTxt}>
                {departamentos.length} deptos · {totalComponentes} componentes
              </Text>
            </View>
          </View>
        </View>

        {departamentos.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTxt}>
              Nenhum departamento catalogado para esta matriz ainda.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {departamentos.map((dept, idx) => {
              const cor = CORES_TOP[idx % CORES_TOP.length];
              const pct = Math.max(10, Math.round((dept.count / maxDeptCount) * 100));
              const destaque = idx < 3;
              return (
                <View
                  key={dept.codigo}
                  style={[
                    styles.card,
                    isMobile ? styles.cardMobile : destaque ? styles.cardDestaque : styles.cardNormal,
                  ]}
                >
                  <View style={[styles.cardBarraTopo, { backgroundColor: cor }]} />
                  <View style={styles.cardBody}>
                    <View style={styles.cardTopRow}>
                      <Text style={styles.deptCod}>{dept.codigo}</Text>
                      <View style={styles.countBadge}>
                        <Text style={styles.countTxt}>
                          {dept.count} {dept.count === 1 ? 'mat.' : 'mats.'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.track}>
                      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: cor }]} />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    width: '100%',
    backgroundColor: '#FAF9F5',
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingVertical: 50,
    gap: 24,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 34,
    gap: 18,
  },
  headerSecao: {
    gap: 6,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kickerBadge: {
    backgroundColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  kickerTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.warning,
    letterSpacing: 0.6,
  },
  kickerLabel: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#4B5563',
    letterSpacing: 1,
  },
  tituloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  tituloSecao: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  tituloSecaoMobile: {
    fontSize: 22,
  },
  totalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...sombra(2),
  },
  totalPillTxt: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    overflow: 'hidden',
    ...sombra(3),
  },
  cardDestaque: {
    flexBasis: '31.5%',
    flexGrow: 1,
    minWidth: 220,
  },
  cardNormal: {
    flexBasis: '22.5%',
    flexGrow: 1,
    minWidth: 165,
  },
  cardMobile: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 140,
  },
  cardBarraTopo: {
    height: 7,
    width: '100%',
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
  },
  cardBody: {
    padding: 14,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  deptCod: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  countBadge: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  countTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  track: {
    height: 8,
    width: '100%',
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
  emptyCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    padding: 24,
  },
  emptyTxt: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#4B5563',
  },
});
