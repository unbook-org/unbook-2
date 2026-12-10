import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';

const LINHA_1 = [
  { sigla: 'CIC', nome: 'Computação' },
  { sigla: 'MAT', nome: 'Matemática' },
  { sigla: 'FGA', nome: 'Engenharias' },
  { sigla: 'FACE', nome: 'Adm & Economia' },
  { sigla: 'FT', nome: 'Tecnologia' },
];

const LINHA_2 = [
  { sigla: 'IFD', nome: 'Física' },
  { sigla: 'IQD', nome: 'Química' },
  { sigla: 'FD', nome: 'Direito' },
  { sigla: 'FCE', nome: 'Ceilândia' },
  { sigla: 'FAL', nome: 'Planaltina' },
];

export function InstitutosStripSection() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        <Text style={styles.caption}>
          Compatível com os códigos de turmas de <Text style={styles.captionStrong}>todos os institutos</Text> e <Text style={styles.captionStrong}>campi da UnB</Text>
        </Text>

        <View style={[styles.logosRow, isMobile && styles.logosRowMobile]}>
          {LINHA_1.map((inst) => (
            <View key={inst.sigla} style={styles.instItem}>
              <View style={styles.instMark}>
                <Text style={styles.instMarkText}>{inst.sigla}</Text>
              </View>
              <Text style={styles.instName}>{inst.nome}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.logosRow, styles.logosRowSecond, isMobile && styles.logosRowMobile]}>
          {LINHA_2.map((inst) => (
            <View key={inst.sigla} style={styles.instItem}>
              <View style={styles.instMark}>
                <Text style={styles.instMarkText}>{inst.sigla}</Text>
              </View>
              <Text style={styles.instName}>{inst.nome}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    paddingTop: 44,
    paddingBottom: 36,
  },
  container: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  caption: {
    fontSize: 13.5,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 28,
  },
  captionStrong: {
    fontWeight: '800',
    color: '#1E293B',
  },
  logosRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: 20,
  },
  logosRowSecond: {
    marginTop: 22,
  },
  logosRowMobile: {
    justifyContent: 'center',
    gap: 16,
  },
  instItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    opacity: 0.72,
  },
  instMark: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    backgroundColor: '#F8FAFC',
  },
  instMarkText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 0.6,
  },
  instName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: -0.2,
  },
});
