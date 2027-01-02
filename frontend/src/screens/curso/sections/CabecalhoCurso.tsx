import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  GitBranch,
  GraduationCap,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { theme } from '../../../constants/theme';
import type { CursoResumo } from '../../../services/api';
import {
  formatarNomeDepartamentoLimpo,
  formatarNomeProfessor,
} from '../../../utils/formatadorTexto';
import { sombra } from '../../materia/estilos';

const IMG_UNB = require('../../../../assets/unb-foto.png');

const COR_TAG_CURSOS = '#F27121';
const COR_METRICA_PRAZO = '#DBEAFE';

function legendaCampus(curso: CursoResumo): string {
  const alvo = `${curso.campus_sigla ?? ''} ${curso.departamento?.codigo ?? ''} ${curso.departamento?.nome ?? ''}`.toUpperCase();
  if (alvo.includes('FGA') || alvo.includes('FCTE') || alvo.includes('GAMA')) {
    return 'CAMPUS GAMA • FCTE';
  }
  if (alvo.includes('FCE') || alvo.includes('FCTS') || alvo.includes('CEILANDIA') || alvo.includes('CEILÂNDIA')) {
    return 'CAMPUS CEILÂNDIA • FCE';
  }
  if (alvo.includes('FUP') || alvo.includes('FAL') || alvo.includes('PLANALTINA')) {
    return 'CAMPUS PLANALTINA • FUP';
  }
  return 'DARCY RIBEIRO • UNB';
}

interface BlocoMetricaProps {
  valor: string;
  rotulo: string;
  subrotulo: string;
  cor: string;
  corTexto?: string;
  icone: React.ReactNode;
  isMobile: boolean;
}

function BlocoMetrica({
  valor,
  rotulo,
  subrotulo,
  cor,
  corTexto = theme.colors.dark,
  icone,
  isMobile,
}: BlocoMetricaProps) {
  if (isMobile) {
    return (
      <View style={[styles.metricaCard, styles.metricaCardMobile, { backgroundColor: cor }]}>
        <View style={styles.metricaIcone}>{icone}</View>
        <Text style={[styles.metricaValorMobile, { color: corTexto }]} numberOfLines={1}>
          {valor}
        </Text>
        <Text style={[styles.metricaRotuloMobile, { color: corTexto }]} numberOfLines={1}>
          {rotulo}
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.metricaCard, { backgroundColor: cor }]}>
      <View style={styles.metricaEsquerda}>
        <View style={styles.metricaIcone}>{icone}</View>
        <Text style={[styles.metricaValor, { color: corTexto }]}>{valor}</Text>
      </View>
      <View style={styles.metricaTextos}>
        <Text style={[styles.metricaRotulo, { color: corTexto }]}>{rotulo}</Text>
        <Text style={[styles.metricaSubrotulo, { color: corTexto }]} numberOfLines={1}>
          {subrotulo}
        </Text>
      </View>
    </View>
  );
}

export interface CabecalhoCursoProps {
  curso: CursoResumo;
  onVoltarCatalogo: () => void;
  onAbrirFluxograma: () => void;
}

export function CabecalhoCurso({
  curso,
  onVoltarCatalogo,
  onAbrirFluxograma,
}: CabecalhoCursoProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isCompacto = width < 980;

  const nomeFormatado = formatarNomeProfessor(curso.nome);
  const nomeDeptoFormatado = formatarNomeDepartamentoLimpo(curso.departamento?.nome);
  const badgeCampus = legendaCampus(curso);
  const totalComponentes = curso.total_obrigatorias + curso.total_optativas;
  const totalCreditos = curso.total_creditos_obrigatorios + curso.total_creditos_optativos;
  const modalidadeTurno = [curso.modalidade, curso.turno].filter(Boolean).join(' · ') || 'Presencial';

  return (
    <View style={styles.wrapper}>
      {/* Capa fotográfica full-width */}
      <View style={[styles.capaContainer, isMobile && styles.capaContainerMobile]}>
        <Image
          source={IMG_UNB}
          style={styles.capaImagem}
          resizeMode="cover"
          accessibilityLabel={`Foto ilustrativa do campus: ${badgeCampus}`}
        />
        <View style={styles.capaOverlay} />

        <View style={[styles.capaControles, isMobile && styles.capaControlesMobile]}>
          <CartoonButton
            variant="white"
            size="sm"
            leftIcon={<ArrowLeft size={14} color={theme.colors.dark} strokeWidth={2.7} />}
            onPress={onVoltarCatalogo}
            accessibilityLabel="Voltar ao catálogo"
          >
            Voltar ao catálogo
          </CartoonButton>

          <View style={styles.badgeCampusCapa}>
            <Text style={styles.textoBadgeCapa}>{badgeCampus}</Text>
          </View>
        </View>
      </View>

      {/* Bloco unificado do cabeçalho */}
      <View style={styles.faixaCabecalho}>
        <View style={[styles.container, isMobile && styles.containerMobile]}>
          {/* Linha superior: Título à esquerda + 3 métricas à direita */}
          <View style={[styles.topoGrid, isCompacto && styles.topoGridEmpilhado]}>
            <View style={[styles.colunaTitulo, isCompacto && styles.colunaTituloEmpilhada]}>
              <View style={styles.tagsTopoLinha}>
                <View style={styles.tagCursosLaranja}>
                  <Text style={styles.textoTagBranco}>CURSOS</Text>
                </View>

                {curso.grau ? (
                  <View style={styles.tagSecundaria}>
                    <Text style={styles.textoTagEscuro}>{curso.grau.toUpperCase()}</Text>
                  </View>
                ) : null}

                {curso.turno ? (
                  <View style={[styles.tagSecundaria, styles.tagTurno]}>
                    <Text style={styles.textoTagEscuro}>{curso.turno.toUpperCase()}</Text>
                  </View>
                ) : null}

                {curso.campus_sigla ? (
                  <View style={[styles.tagSecundaria, styles.tagCampus]}>
                    <Text style={styles.textoTagBranco}>{curso.campus_sigla.toUpperCase()}</Text>
                  </View>
                ) : null}
              </View>

              <Text
                style={[styles.titulo, isMobile && styles.tituloCompacto]}
                accessibilityRole="header"
              >
                {nomeFormatado}
              </Text>

              <View style={styles.deptoLinha}>
                <GraduationCap size={17} color={theme.colors.darkCharcoal} strokeWidth={2.4} />
                <Text style={styles.subtituloDepartamento}>
                  {curso.departamento
                    ? `${curso.departamento.codigo} - ${nomeDeptoFormatado.toUpperCase()}`
                    : 'UNIVERSIDADE DE BRASÍLIA'}
                </Text>
              </View>

              {/* Ficha Técnica 2x2 alinhada dentro da coluna do título */}
              <View style={styles.fichaCard}>
                <View style={[styles.fichaCelula, styles.fichaBorderRight, styles.fichaBorderBottom]}>
                  <Text style={styles.fichaLabel}>MATRIZ CURRICULAR</Text>
                  <Text style={[styles.fichaValor, isMobile && styles.fichaValorMobile]}>{curso.codigo}</Text>
                  <Text style={styles.fichaSub}>Estrutura ativa no SIGAA</Text>
                </View>

                <View style={[styles.fichaCelula, styles.fichaBorderBottom]}>
                  <Text style={styles.fichaLabel}>ENTRADA EM VIGOR</Text>
                  <Text style={[styles.fichaValor, isMobile && styles.fichaValorMobile]}>
                    {curso.periodo_entrada_vigor || 'Matriz vigente'}
                  </Text>
                  <Text style={styles.fichaSub}>Período de vigência</Text>
                </View>

                <View style={[styles.fichaCelula, styles.fichaBorderRight]}>
                  <Text style={styles.fichaLabel}>MODALIDADE & TURNO</Text>
                  <Text style={[styles.fichaValor, isMobile && styles.fichaValorMobile]}>{modalidadeTurno}</Text>
                  <Text style={styles.fichaSub}>{curso.grau || 'Graduação'}</Text>
                </View>

                <View style={styles.fichaCelula}>
                  <Text style={styles.fichaLabel}>CRÉDITOS EXIGIDOS</Text>
                  <Text style={[styles.fichaValor, isMobile && styles.fichaValorMobile]}>{totalCreditos} créd.</Text>
                  <Text style={styles.fichaSub}>
                    {curso.total_creditos_obrigatorios} obrig. + {curso.total_creditos_optativos} opt.
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.colunaMetricas, isCompacto && styles.colunaMetricasLarga]}>
              <View style={isMobile ? styles.metricasMobileRow : styles.metricasDesktopStack}>
                <BlocoMetrica
                  valor={`${curso.ch_total_minima || 0}h`}
                  rotulo={isMobile ? 'CARGA CH' : 'CARGA HORÁRIA'}
                  subrotulo="Mínima do curso"
                  cor={theme.colors.warning}
                  isMobile={isMobile}
                  icone={<Clock size={16} color={theme.colors.dark} strokeWidth={2.5} />}
                />
                <BlocoMetrica
                  valor={`${curso.prazo_medio || 0} sem.`}
                  rotulo="PRAZO MÉDIO"
                  subrotulo={`Mín. ${curso.prazo_minimo} · Máx. ${curso.prazo_maximo} sem.`}
                  cor={COR_METRICA_PRAZO}
                  isMobile={isMobile}
                  icone={<Calendar size={16} color={theme.colors.dark} strokeWidth={2.5} />}
                />
                <BlocoMetrica
                  valor={String(totalComponentes)}
                  rotulo={isMobile ? 'MATÉRIAS' : 'COMPONENTES'}
                  subrotulo={`${curso.total_obrigatorias} obrig. · ${curso.total_optativas} opt.`}
                  cor={theme.colors.secondary}
                  corTexto={theme.colors.white}
                  isMobile={isMobile}
                  icone={<BookOpen size={16} color={theme.colors.white} strokeWidth={2.5} />}
                />
              </View>

              <CartoonButton
                variant="primary"
                size="md"
                fullWidth
                leftIcon={<GitBranch size={15} color={theme.colors.white} strokeWidth={2.6} />}
                showSlideArrow
                onPress={onAbrirFluxograma}
                accessibilityLabel="Abrir fluxograma completo do curso"
              >
                ABRIR FLUXOGRAMA
              </CartoonButton>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    backgroundColor: '#FAF9F5',
  },
  capaContainer: {
    width: '100%',
    height: 180,
    position: 'relative',
    backgroundColor: theme.colors.dark,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    overflow: 'hidden',
  },
  capaContainerMobile: {
    height: 116,
  },
  capaImagem: {
    width: '100%',
    height: '100%',
  },
  capaOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 20, 0.28)',
  },
  capaControles: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    maxWidth: 1400,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  capaControlesMobile: {
    paddingHorizontal: 16,
  },
  badgeCampusCapa: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...sombra(2),
  },
  textoBadgeCapa: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  faixaCabecalho: {
    width: '100%',
    backgroundColor: '#FAF9F5',
  },
  container: {
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 30,
    gap: 22,
  },
  containerMobile: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 18,
  },
  topoGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 28,
  },
  topoGridEmpilhado: {
    flexDirection: 'column',
    gap: 20,
  },
  colunaTitulo: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 10,
    minWidth: 0,
  },
  colunaTituloEmpilhada: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
  },
  tagsTopoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagCursosLaranja: {
    backgroundColor: COR_TAG_CURSOS,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...sombra(2),
  },
  tagSecundaria: {
    backgroundColor: theme.colors.surface.card,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  tagTurno: {
    backgroundColor: '#FEF3C7',
  },
  tagCampus: {
    backgroundColor: theme.colors.dark,
  },
  textoTagBranco: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.white,
    letterSpacing: 0.7,
  },
  textoTagEscuro: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  titulo: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  tituloCompacto: {
    fontSize: 24,
    lineHeight: 30,
  },
  deptoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtituloDepartamento: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.darkCharcoal,
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  colunaMetricas: {
    width: 310,
    flexShrink: 0,
    gap: 10,
  },
  colunaMetricasLarga: {
    width: '100%',
  },
  metricasDesktopStack: {
    gap: 10,
  },
  metricasMobileRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricaCard: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...sombra(2),
  },
  metricaCardMobile: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 10,
    gap: 4,
  },
  metricaEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  metricaIcone: {
    width: 28,
    height: 28,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderWidth: 1.5,
    borderColor: 'rgba(31,31,31,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricaValor: {
    fontSize: 20,
    fontWeight: '900',
  },
  metricaValorMobile: {
    fontSize: 16,
    fontWeight: '900',
  },
  metricaTextos: {
    flex: 1,
    minWidth: 0,
  },
  metricaRotulo: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  metricaRotuloMobile: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  metricaSubrotulo: {
    fontSize: 11.5,
    fontWeight: '600',
    opacity: 0.88,
  },
  fichaCard: {
    width: '100%',
    marginTop: 12,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    overflow: 'hidden',
    ...sombra(3),
  },
  fichaCelula: {
    flexBasis: '50%',
    flexGrow: 0,
    minWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 2,
  },
  fichaBorderRight: {
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
  },
  fichaBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  fichaLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#6B7280',
    letterSpacing: 0.7,
  },
  fichaValor: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  fichaValorMobile: {
    fontSize: 14,
  },
  fichaSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4B5563',
  },
});
