import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, ChevronDown, ChevronUp, Search, X } from 'lucide-react-native';
import {
  CURSOS_UNB_POR_CAMPUS,
  type CursoUnbOpcao,
  type SiglaCampusUnb,
} from '../constants/cursosUnb';
import { theme } from '../constants/theme';

const FILTROS_CAMPUS: { sigla: SiglaCampusUnb | 'TODOS'; label: string }[] = [
  { sigla: 'TODOS', label: 'Todos' },
  { sigla: 'DARCY', label: 'Darcy' },
  { sigla: 'FGA', label: 'FGA' },
  { sigla: 'FCE', label: 'FCE' },
  { sigla: 'FUP', label: 'FUP' },
];

export interface SeletorCursoProps {
  label?: string;
  valor: string;
  onSelecionar: (cursoNome: string) => void;
  placeholder?: string;
  compacto?: boolean;
  allowClear?: boolean;
}

function normalizarBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function SeletorCurso({
  label,
  valor,
  onSelecionar,
  placeholder = 'Selecione seu curso da UnB',
  compacto = false,
  allowClear = true,
}: SeletorCursoProps) {
  const [aberto, setAberto] = useState(false);
  const [hover, setHover] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [campusFiltro, setCampusFiltro] = useState<SiglaCampusUnb | 'TODOS'>('TODOS');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const gruposFiltrados = useMemo(() => {
    const q = normalizarBusca(filtro);
    return CURSOS_UNB_POR_CAMPUS.filter(
      (grupo) => campusFiltro === 'TODOS' || grupo.siglaCampus === campusFiltro,
    )
      .map((grupo) => {
        const cursos: CursoUnbOpcao[] = grupo.cursos
          .map((nome) => ({
            id: `${grupo.siglaCampus.toLowerCase()}-${normalizarBusca(nome).replace(/[^a-z0-9]+/g, '-')}`,
            nome,
            campus: grupo.campus,
            siglaCampus: grupo.siglaCampus,
          }))
          .filter((item) => {
            if (!q) return true;
            return (
              normalizarBusca(item.nome).includes(q) ||
              normalizarBusca(item.campus).includes(q) ||
              normalizarBusca(item.siglaCampus).includes(q)
            );
          });
        return {
          ...grupo,
          cursos,
        };
      })
      .filter((grupo) => grupo.cursos.length > 0);
  }, [filtro, campusFiltro]);

  const selecionar = (cursoNome: string) => {
    onSelecionar(cursoNome);
    setAberto(false);
    setFiltro('');
    setCampusFiltro('TODOS');
    setHoveredId(null);
  };

  const alternarAberto = () => {
    setAberto((prev) => {
      if (prev) {
        setCampusFiltro('TODOS');
        setHoveredId(null);
      }
      return !prev;
    });
  };

  const temValor = valor.trim().length > 0;

  return (
    <View style={[styles.container, aberto && styles.containerAberto]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={styles.triggerRow}>
        <Pressable
          onPress={alternarAberto}
          onHoverIn={Platform.OS === 'web' ? () => setHover(true) : undefined}
          onHoverOut={Platform.OS === 'web' ? () => setHover(false) : undefined}
          accessibilityRole="button"
          accessibilityLabel={label ?? 'Selecionar curso da UnB'}
          style={[
            styles.triggerBase,
            compacto ? styles.triggerCompacto : styles.triggerPlano,
            hover && !aberto && (compacto ? styles.triggerCompactoHover : styles.triggerPlanoHover),
            aberto && styles.triggerAberto,
            compacto && temValor && !aberto && styles.triggerCompactoAtivo,
          ]}
        >
          <Text
            style={[
              styles.triggerTexto,
              compacto && styles.triggerTextoCompacto,
              !temValor && styles.triggerPlaceholder,
              compacto && temValor && styles.triggerTextoCompactoAtivo,
            ]}
            numberOfLines={1}
          >
            {temValor ? valor : placeholder}
          </Text>

          {aberto ? (
            <ChevronUp
              size={16}
              color={compacto && temValor ? theme.colors.secondary : theme.colors.dark}
              strokeWidth={2.4}
            />
          ) : (
            <ChevronDown
              size={16}
              color={compacto && temValor ? theme.colors.secondary : theme.colors.dark}
              strokeWidth={2.4}
            />
          )}
        </Pressable>

        {allowClear && temValor ? (
          <Pressable
            onPress={() => selecionar('')}
            accessibilityRole="button"
            accessibilityLabel="Limpar curso selecionado"
            style={({ pressed }) => [
              styles.clearBtn,
              compacto ? styles.clearBtnCompacto : styles.clearBtnPlano,
              pressed && styles.clearBtnPressed,
            ]}
          >
            <X size={14} color={theme.colors.dark} strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>

      {aberto ? (
        <View style={[styles.painel, compacto && styles.painelCompacto]}>
          <View style={styles.buscaWrap}>
            <Search size={14} color={theme.colors.gray} strokeWidth={2.2} />
            <TextInput
              value={filtro}
              onChangeText={setFiltro}
              placeholder="Buscar curso ou campus (ex.: FGA, Software)..."
              placeholderTextColor={theme.colors.gray}
              style={styles.buscaInput}
              autoFocus
              autoCorrect={false}
              autoCapitalize="none"
            />
            {filtro.length > 0 ? (
              <Pressable
                onPress={() => setFiltro('')}
                accessibilityRole="button"
                accessibilityLabel="Limpar busca de curso"
                style={styles.buscaClearBtn}
              >
                <X size={12} color={theme.colors.gray} strokeWidth={2.4} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.campusFiltrosRow}>
            {FILTROS_CAMPUS.map((item) => {
              const ativo = campusFiltro === item.sigla;
              return (
                <Pressable
                  key={item.sigla}
                  onPress={() => setCampusFiltro(item.sigla)}
                  accessibilityRole="button"
                  accessibilityLabel={`Filtrar campus ${item.label}`}
                  style={({ pressed }) => [
                    styles.campusFiltroChip,
                    ativo && styles.campusFiltroChipAtivo,
                    pressed && styles.campusFiltroChipPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.campusFiltroText,
                      ativo && styles.campusFiltroTextAtivo,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            style={compacto ? styles.listaCompacta : styles.lista}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
          >
            {gruposFiltrados.length === 0 ? (
              <Text style={styles.vazio}>
                {filtro
                  ? `Nenhum curso encontrado para "${filtro}".`
                  : 'Nenhum curso encontrado neste campus.'}
              </Text>
            ) : (
              gruposFiltrados.map((grupo) => (
                <View key={grupo.siglaCampus} style={styles.grupoWrap}>
                  <View style={styles.grupoHeader}>
                    <Text style={styles.grupoHeaderText}>{grupo.campus.toUpperCase()}</Text>
                  </View>
                  {grupo.cursos.map((curso) => {
                    const ativo = normalizarBusca(valor) === normalizarBusca(curso.nome);
                    const isHovered = hoveredId === curso.id;
                    return (
                      <Pressable
                        key={curso.id}
                        onPress={() => selecionar(curso.nome)}
                        onHoverIn={Platform.OS === 'web' ? () => setHoveredId(curso.id) : undefined}
                        onHoverOut={Platform.OS === 'web' ? () => setHoveredId(null) : undefined}
                        accessibilityRole="button"
                        accessibilityLabel={`${curso.nome} (${curso.siglaCampus})`}
                        style={({ pressed }) => [
                          styles.opcao,
                          isHovered && !ativo && styles.opcaoHover,
                          ativo && styles.opcaoAtiva,
                          pressed && styles.opcaoPressed,
                        ]}
                      >
                        <Text
                          style={[styles.opcaoTexto, ativo && styles.opcaoTextoAtivo]}
                          numberOfLines={2}
                        >
                          {curso.nome}
                        </Text>
                        <View style={styles.opcaoMeta}>
                          <View
                            style={[
                              styles.campusPill,
                              ativo && styles.campusPillAtivo,
                            ]}
                          >
                            <Text
                              style={[
                                styles.campusPillText,
                                ativo && styles.campusPillTextAtivo,
                              ]}
                            >
                              {curso.siglaCampus}
                            </Text>
                          </View>
                          {ativo ? (
                            <Check size={14} color={theme.colors.secondary} strokeWidth={2.8} />
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 7,
    position: 'relative',
    width: '100%',
  },
  containerAberto: {
    zIndex: 50,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  triggerRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  triggerBase: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 0,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'border-color, background-color',
          transitionDuration: '150ms',
        } as object)
      : {}),
  },
  triggerPlano: {
    height: 52,
    paddingHorizontal: 15,
    backgroundColor: '#F3F4F6',
  },
  triggerPlanoHover: {
    backgroundColor: '#F9FAFB',
  },
  triggerCompacto: {
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: theme.colors.white,
    borderRadius: 2,
  },
  triggerCompactoHover: {
    backgroundColor: '#F9FAFB',
  },
  triggerCompactoAtivo: {
    borderColor: theme.colors.secondary,
    backgroundColor: '#F0FDF4',
  },
  triggerAberto: {
    borderColor: theme.colors.secondary,
    backgroundColor: theme.colors.white,
  },
  triggerTexto: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.dark,
  },
  triggerTextoCompacto: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  triggerTextoCompactoAtivo: {
    color: '#065F46',
  },
  triggerPlaceholder: {
    color: '#6B7280',
    fontWeight: '500',
  },
  clearBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  clearBtnPlano: {
    width: 52,
    height: 52,
    borderRadius: 0,
  },
  clearBtnCompacto: {
    width: 38,
    borderRadius: 2,
  },
  clearBtnPressed: {
    backgroundColor: '#F3F4F6',
  },
  painel: {
    marginTop: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    borderRadius: 0,
    overflow: 'hidden',
  },
  painelCompacto: {
    borderRadius: 2,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 2.5, height: 2.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web' ? ({ boxShadow: '2.5px 2.5px 0px #1F1F1F' } as object) : {}),
  },
  buscaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.dark,
    backgroundColor: '#FAF9F5',
  },
  buscaInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.dark,
    padding: 0,
    margin: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  buscaClearBtn: {
    padding: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  campusFiltrosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  campusFiltroChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    borderRadius: 0,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color, color',
          transitionDuration: '140ms',
        } as object)
      : {}),
  },
  campusFiltroChipAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  campusFiltroChipPressed: {
    opacity: 0.8,
  },
  campusFiltroText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  campusFiltroTextAtivo: {
    color: theme.colors.white,
  },
  lista: {
    maxHeight: 280,
  },
  listaCompacta: {
    maxHeight: 220,
  },
  grupoWrap: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  grupoHeader: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
  },
  grupoHeaderText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#4B5563',
    letterSpacing: 0.7,
  },
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10.5,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color',
          transitionDuration: '120ms',
        } as object)
      : {}),
  },
  opcaoHover: {
    backgroundColor: '#F9FAFB',
  },
  opcaoAtiva: {
    backgroundColor: '#EAF7F0',
  },
  opcaoPressed: {
    backgroundColor: '#F3F4F6',
  },
  opcaoTexto: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
    color: theme.colors.dark,
  },
  opcaoTextoAtivo: {
    color: '#065F46',
    fontWeight: '800',
  },
  opcaoMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  campusPill: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 2,
  },
  campusPillAtivo: {
    backgroundColor: '#D1FAE5',
    borderColor: theme.colors.secondary,
  },
  campusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#4B5563',
    letterSpacing: 0.4,
  },
  campusPillTextAtivo: {
    color: '#065F46',
  },
  vazio: {
    padding: 16,
    textAlign: 'center',
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6B7280',
  },
});
