import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  BookOpen,
  Calendar,
  Clock,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
  Zap,
} from 'lucide-react-native';
import { CartoonButton } from '../../../components/CartoonButton';
import { ScrollRevealView } from '../../../components/ScrollRevealView';
import { SEMESTRE_BUSCA_ATUAL } from '../../../constants/filtrosBusca';
import { theme } from '../../../constants/theme';

export interface GuiaPesquisaSectionProps {
  onTestarPesquisa?: () => void;
}

const ATALHOS_TECLADO = [
  { key: '/', desc: 'Focar na busca' },
  { key: '↑ ↓', desc: 'Navegar itens' },
  { key: 'Tab', desc: 'Autocompletar' },
  { key: 'Esc', desc: 'Cancelar busca' },
  { key: 'Enter', desc: 'Abrir busca geral' },
];

export function GuiaPesquisaSection({ onTestarPesquisa }: GuiaPesquisaSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 820;

  return (
    <View
      nativeID="guia-pesquisa"
      // @ts-ignore - âncora suave na web
      id="guia-pesquisa"
      style={styles.sectionWrapper}
    >
      <View style={[styles.container, isMobile && styles.containerMobile]}>
        {/* Cabeçalho */}
        <ScrollRevealView delayMs={0} offsetY={16}>
          <View style={styles.headerBlock}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>GUIA DO MODO PESQUISA</Text>
            </View>
            <Text style={[styles.title, isMobile && styles.titleMobile]}>
              Como funciona a{' '}
              <Text style={styles.titleAccent}>busca inteligente</Text> do UnBook
            </Text>
            <Text style={styles.subtitle}>
              Em uma única barra você encontra disciplinas, turmas de {SEMESTRE_BUSCA_ATUAL} e
              docentes com filtros rápidos — sem precisar abrir o SIGAA.
            </Text>
          </View>
        </ScrollRevealView>

        {/* Bloco 1: Barra de Busca, Botões e Escopos */}
        <ScrollRevealView delayMs={60} offsetY={18}>
          <View style={[styles.featureRow, isMobile && styles.featureRowStacked]}>
            <View style={styles.textCol}>
              <View style={[styles.stepTag, { backgroundColor: '#DBEAFE', borderColor: theme.colors.primary }]}>
                <Text style={[styles.stepTagText, { color: '#1E40AF' }]}>01 · BARRA & ATALHOS</Text>
              </View>
              <Text style={styles.blockTitle}>Uma barra simples com foco por teclado</Text>
              <Text style={styles.blockDesc}>
                Digite código (`CIC0004`), sigla (`C1`, `APC`), horário (`24M12`) ou nome do
                professor. Use os botões abaixo do input para abrir os filtros ou disparar a
                busca completa.
              </Text>

              <View style={styles.legendList}>
                <View style={styles.legendItem}>
                  <View style={[styles.numPin, { backgroundColor: theme.colors.primary }]}>
                    <Text style={styles.numPinText}>1</Text>
                  </View>
                  <Text style={styles.legendText}>Campo inteligente com sugestão automática</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.numPin, { backgroundColor: theme.colors.dark }]}>
                    <Text style={styles.numPinText}>2</Text>
                  </View>
                  <Text style={styles.legendText}>Botão Filtros abre o painel 2×2 compacto</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.numPin, { backgroundColor: theme.colors.secondary }]}>
                    <Text style={styles.numPinText}>3</Text>
                  </View>
                  <Text style={styles.legendText}>Botão Pesquisar abre o panorama completo</Text>
                </View>
              </View>

              <View style={styles.kbdRow}>
                {ATALHOS_TECLADO.map((item) => (
                  <View key={item.key} style={styles.kbdChip}>
                    <Text style={styles.kbdKey}>{item.key}</Text>
                    <Text style={styles.kbdDesc}>{item.desc}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Mockup da Barra de Busca */}
            <View style={styles.visualCol}>
              <View style={styles.mockupSearchCard}>
                <View style={styles.mockupInputRow}>
                  <Search size={16} color={theme.colors.dark} strokeWidth={2.5} />
                  <Text style={styles.mockupInputText}>
                    Cálculo 1<Text style={styles.mockupGhostText}>  —  MAT0025</Text>
                  </Text>
                  <View style={[styles.numPinSm, { backgroundColor: theme.colors.primary }]}>
                    <Text style={styles.numPinSmText}>1</Text>
                  </View>
                </View>

                <View style={styles.mockupMetaBar}>
                  <View style={styles.mockupMetaLeft}>
                    <Calendar size={11} color={theme.colors.secondary} strokeWidth={2.5} />
                    <Text style={styles.mockupMetaTxt}>Semestre {SEMESTRE_BUSCA_ATUAL} · Todos</Text>
                  </View>
                  <View style={styles.mockupBtnGroup}>
                    <View style={styles.mockupBtnOutline}>
                      <SlidersHorizontal size={11} color={theme.colors.dark} strokeWidth={2.4} />
                      <Text style={styles.mockupBtnOutlineTxt}>Filtros</Text>
                      <View style={[styles.numPinXs, { backgroundColor: theme.colors.dark }]}>
                        <Text style={styles.numPinXsText}>2</Text>
                      </View>
                    </View>
                    <View style={styles.mockupBtnPrimary}>
                      <Search size={11} color={theme.colors.white} strokeWidth={2.4} />
                      <Text style={styles.mockupBtnPrimaryTxt}>Pesquisar</Text>
                      <View style={[styles.numPinXs, { backgroundColor: theme.colors.secondary }]}>
                        <Text style={styles.numPinXsText}>3</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.scopeMiniGrid}>
                <View style={[styles.scopeMiniCard, { backgroundColor: '#EAF7F0' }]}>
                  <BookOpen size={13} color={theme.colors.secondary} strokeWidth={2.4} />
                  <Text style={[styles.scopeMiniTxt, { color: '#065F46' }]}>Disciplinas</Text>
                </View>
                <View style={[styles.scopeMiniCard, { backgroundColor: '#F5F0FF' }]}>
                  <Layers size={13} color="#7C3AED" strokeWidth={2.4} />
                  <Text style={[styles.scopeMiniTxt, { color: '#5B21B6' }]}>Turmas</Text>
                </View>
                <View style={[styles.scopeMiniCard, { backgroundColor: '#EEF4FF' }]}>
                  <Users size={13} color={theme.colors.primary} strokeWidth={2.4} />
                  <Text style={[styles.scopeMiniTxt, { color: '#1E40AF' }]}>Docentes</Text>
                </View>
                <View style={[styles.scopeMiniCard, { backgroundColor: '#FFF4EB' }]}>
                  <Zap size={13} color="#EA580C" strokeWidth={2.4} />
                  <Text style={[styles.scopeMiniTxt, { color: '#9A3412' }]}>IA</Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollRevealView>

        {/* Bloco 2: Painel de Filtros 2×2 */}
        <ScrollRevealView delayMs={100} offsetY={18}>
          <View style={[styles.featureRow, isMobile && styles.featureRowStackedReverse]}>
            {/* Mockup do Grid 2x2 */}
            <View style={styles.visualCol}>
              <View style={styles.mockupFilterCard}>
                <View style={styles.mockupGridRow}>
                  <View style={styles.mockupGridCol}>
                    <Text style={styles.mockupFieldLabel}>DEPARTAMENTO</Text>
                    <View style={styles.mockupSelectActive}>
                      <Text style={styles.mockupSelectActiveTxt} numberOfLines={1}>
                        CIC — Ciência da Comp.
                      </Text>
                    </View>
                  </View>
                  <View style={styles.mockupGridCol}>
                    <View style={styles.mockupLabelRow}>
                      <Text style={styles.mockupFieldLabel}>SEU CURSO</Text>
                      <View style={styles.mockupSoonPill}>
                        <Text style={styles.mockupSoonTxt}>OBRIG./OPT. EM BREVE</Text>
                      </View>
                    </View>
                    <View style={styles.mockupSelect}>
                      <Text style={styles.mockupSelectTxt} numberOfLines={1}>
                        Engenharia de Software
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.mockupGridRow}>
                  <View style={styles.mockupGridCol}>
                    <Text style={styles.mockupFieldLabel}>NÍVEL DE ENSINO</Text>
                    <View style={styles.mockupChipsRow}>
                      <View style={[styles.mockupChip, styles.mockupChipGreen]}>
                        <Text style={styles.mockupChipTxtWhite}>Graduação</Text>
                      </View>
                      <View style={styles.mockupChip}>
                        <Text style={styles.mockupChipTxt}>Monitoria</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.mockupGridCol}>
                    <Text style={styles.mockupFieldLabel}>CARGA HORÁRIA</Text>
                    <View style={styles.mockupChipsRow}>
                      <View style={styles.mockupChip}>
                        <Text style={styles.mockupChipTxt}>30h</Text>
                      </View>
                      <View style={[styles.mockupChip, styles.mockupChipPurple]}>
                        <Text style={styles.mockupChipTxtWhite}>60h</Text>
                      </View>
                      <View style={styles.mockupChip}>
                        <Text style={styles.mockupChipTxt}>90h</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.mockupFilterFooter}>
                  <Text style={styles.mockupClearTxt}>Limpar filtros (3)</Text>
                </View>
              </View>
            </View>

            <View style={styles.textCol}>
              <View style={[styles.stepTag, { backgroundColor: '#D1FAE5', borderColor: theme.colors.secondary }]}>
                <Text style={[styles.stepTagText, { color: '#065F46' }]}>02 · FILTROS 2×2</Text>
              </View>
              <Text style={styles.blockTitle}>Refine rápido sem poluir a tela</Text>
              <Text style={styles.blockDesc}>
                O painel de filtros organiza as 4 combinações mais usadas em duas linhas limpas.
                Você pode combinar departamento, nível e carga horária mesmo sem digitar nenhum
                termo de busca.
              </Text>
              <View style={styles.bulletList}>
                <Text style={styles.bulletItem}>
                  <Text style={styles.bulletBold}>Departamento:</Text> filtre direto por sigla (CIC, MAT, FGA, ENE).
                </Text>
                <Text style={styles.bulletItem}>
                  <Text style={styles.bulletBold}>Seu Curso:</Text> já salvo para a futura separação de obrigatórias e optativas.
                </Text>
                <Text style={styles.bulletItem}>
                  <Text style={styles.bulletBold}>Nível & Horas:</Text> destaque rápido em chips de 30h, 60h, 90h+ e graduação.
                </Text>
              </View>
            </View>
          </View>
        </ScrollRevealView>

        {/* Bloco 3: Resultados Mesclados e Botões Laterais */}
        <ScrollRevealView delayMs={140} offsetY={18}>
          <View style={[styles.featureRow, isMobile && styles.featureRowStacked]}>
            <View style={styles.textCol}>
              <View style={[styles.stepTag, { backgroundColor: '#EDE9FE', borderColor: '#7C3AED' }]}>
                <Text style={[styles.stepTagText, { color: '#5B21B6' }]}>03 · LISTA MESCLADA</Text>
              </View>
              <Text style={styles.blockTitle}>Resultados misturados por intenção</Text>
              <Text style={styles.blockDesc}>
                Na opção Todos, o UnBook intercala automaticamente disciplinas, turmas e docentes
                relevantes em uma lista curta. Ao pesquisar um professor, ele e suas turmas sobem
                para o topo.
              </Text>
              <View style={styles.bulletList}>
                <Text style={styles.bulletItem}>
                  <Text style={[styles.bulletBold, { color: theme.colors.secondary }]}>VER EMENTA →</Text> abre pré-requisitos, créditos e professores da disciplina.
                </Text>
                <Text style={styles.bulletItem}>
                  <Text style={[styles.bulletBold, { color: '#7C3AED' }]}>VER TURMA →</Text> mostra horário, sala, vagas e avaliações da turma.
                </Text>
                <Text style={styles.bulletItem}>
                  <Text style={[styles.bulletBold, { color: theme.colors.primary }]}>VER PERFIL →</Text> carrega o histórico e as notas do docente.
                </Text>
              </View>
            </View>

            {/* Mockup dos 3 cards mesclados */}
            <View style={styles.visualCol}>
              <View style={styles.mockupResultsCard}>
                {/* Disciplina */}
                <View style={[styles.mockupResultRow, styles.mockupResultDivider]}>
                  <View style={[styles.mockupCodeBox, { backgroundColor: theme.colors.secondary }]}>
                    <Text style={styles.mockupCodeTxt}>MAT0025</Text>
                  </View>
                  <View style={styles.mockupResultInfo}>
                    <Text style={styles.mockupResultTitle} numberOfLines={1}>Cálculo 1</Text>
                    <View style={styles.mockupResultMeta}>
                      <View style={[styles.mockupTypeBadge, { backgroundColor: '#EAF7F0', borderColor: theme.colors.secondary }]}>
                        <Text style={[styles.mockupTypeTxt, { color: '#065F46' }]}>DISCIPLINA</Text>
                      </View>
                      <Text style={styles.mockupMetaSmall}>6cr · 90h</Text>
                    </View>
                  </View>
                  <View style={[styles.mockupActionPill, { backgroundColor: '#EAF7F0', borderColor: theme.colors.secondary }]}>
                    <Text style={[styles.mockupActionTxt, { color: theme.colors.secondary }]}>VER EMENTA →</Text>
                  </View>
                </View>

                {/* Turma */}
                <View style={[styles.mockupResultRow, styles.mockupResultDivider]}>
                  <View style={[styles.mockupCodeBox, { backgroundColor: '#7C3AED' }]}>
                    <Text style={styles.mockupCodeTxt}>MAT0025</Text>
                  </View>
                  <View style={styles.mockupResultInfo}>
                    <Text style={styles.mockupResultTitle} numberOfLines={1}>Cálculo 1 · Turma A</Text>
                    <View style={styles.mockupResultMeta}>
                      <View style={[styles.mockupTypeBadge, { backgroundColor: '#F5F0FF', borderColor: '#7C3AED' }]}>
                        <Text style={[styles.mockupTypeTxt, { color: '#5B21B6' }]}>TURMA</Text>
                      </View>
                      <Clock size={10} color="#5B21B6" strokeWidth={2.3} />
                      <Text style={styles.mockupMetaSmall}>24M12</Text>
                      <MapPin size={10} color="#6B7280" strokeWidth={2.2} />
                      <Text style={styles.mockupMetaSmall}>PAT AT 04</Text>
                    </View>
                  </View>
                  <View style={[styles.mockupActionPill, { backgroundColor: '#F5F0FF', borderColor: '#7C3AED' }]}>
                    <Text style={[styles.mockupActionTxt, { color: '#7C3AED' }]}>VER TURMA →</Text>
                  </View>
                </View>

                {/* Docente */}
                <View style={styles.mockupResultRow}>
                  <View style={styles.mockupProfAvatar}>
                    <Text style={styles.mockupProfInitials}>RS</Text>
                  </View>
                  <View style={styles.mockupResultInfo}>
                    <Text style={styles.mockupResultTitle} numberOfLines={1}>Prof. Ricardo Silva</Text>
                    <View style={styles.mockupResultMeta}>
                      <View style={[styles.mockupTypeBadge, { backgroundColor: '#EEF4FF', borderColor: theme.colors.primary }]}>
                        <Text style={[styles.mockupTypeTxt, { color: '#1E40AF' }]}>DOCENTE</Text>
                      </View>
                      <Text style={styles.mockupMetaSmall}>MAT · 3 turmas</Text>
                    </View>
                  </View>
                  <View style={[styles.mockupActionPill, { backgroundColor: '#EEF4FF', borderColor: theme.colors.primary }]}>
                    <Text style={[styles.mockupActionTxt, { color: theme.colors.primary }]}>VER PERFIL →</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </ScrollRevealView>

        {/* CTA Final */}
        <ScrollRevealView delayMs={160} offsetY={14}>
          <View style={styles.ctaBox}>
            <Text style={styles.ctaTitle}>Pronto para testar na prática?</Text>
            <CartoonButton
              variant="primary"
              size="md"
              leftIcon={<Search size={16} color={theme.colors.white} strokeWidth={2.5} />}
              showSlideArrow
              onPress={onTestarPesquisa}
            >
              TESTAR PESQUISA AGORA
            </CartoonButton>
          </View>
        </ScrollRevealView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: theme.colors.dark,
    paddingVertical: 72,
    paddingHorizontal: 24,
  },
  container: {
    width: '100%',
    maxWidth: 1140,
    alignSelf: 'center',
    gap: 52,
  },
  containerMobile: {
    gap: 38,
  },
  headerBlock: {
    alignItems: 'center',
    gap: 10,
    maxWidth: 700,
    alignSelf: 'center',
  },
  badge: {
    backgroundColor: theme.colors.warning,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 14,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ boxShadow: '2px 2px 0px #1F1F1F' } as object) : {}),
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 1,
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  titleMobile: {
    fontSize: 24,
    lineHeight: 31,
  },
  titleAccent: {
    color: theme.colors.primary,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: '#4B5563',
    textAlign: 'center',
    fontWeight: '500',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 40,
  },
  featureRowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 22,
  },
  featureRowStackedReverse: {
    flexDirection: 'column-reverse',
    alignItems: 'stretch',
    gap: 22,
  },
  textCol: {
    flex: 1,
    gap: 12,
  },
  visualCol: {
    flex: 1.08,
    gap: 12,
  },
  stepTag: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  stepTagText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  blockTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: -0.3,
  },
  blockDesc: {
    fontSize: 14,
    lineHeight: 21,
    color: '#4B5563',
    fontWeight: '500',
  },
  legendList: {
    gap: 7,
    marginTop: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  numPin: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
  },
  numPinText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  numPinSm: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numPinSmText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  numPinXs: {
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  numPinXsText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  legendText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  kbdRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  kbdChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  kbdKey: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  kbdDesc: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
  },
  bulletList: {
    gap: 8,
    marginTop: 2,
  },
  bulletItem: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#374151',
    fontWeight: '500',
  },
  bulletBold: {
    fontWeight: '900',
    color: theme.colors.dark,
  },
  // Mockup 1: Barra de busca
  mockupSearchCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  mockupInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: theme.colors.white,
  },
  mockupInputText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  mockupGhostText: {
    color: '#9CA3AF',
    fontWeight: '700',
  },
  mockupMetaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F4F7FF',
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
  },
  mockupMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mockupMetaTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  mockupBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mockupBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.white,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  mockupBtnOutlineTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  mockupBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  mockupBtnPrimaryTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.white,
  },
  scopeMiniGrid: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  scopeMiniCard: {
    flex: 1,
    minWidth: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  scopeMiniTxt: {
    fontSize: 11.5,
    fontWeight: '900',
  },
  // Mockup 2: Filtros 2x2
  mockupFilterCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    padding: 14,
    gap: 12,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  mockupGridRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  mockupGridCol: {
    flex: 1,
    minWidth: 160,
    gap: 5,
  },
  mockupLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    flexWrap: 'wrap',
  },
  mockupFieldLabel: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#374151',
    letterSpacing: 0.6,
  },
  mockupSoonPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  mockupSoonTxt: {
    fontSize: 8,
    fontWeight: '900',
    color: '#92400E',
  },
  mockupSelect: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 7,
    backgroundColor: '#FAF9F5',
  },
  mockupSelectTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  mockupSelectActive: {
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 7,
    backgroundColor: '#F0FDF4',
  },
  mockupSelectActiveTxt: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#065F46',
  },
  mockupChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  mockupChip: {
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: theme.colors.white,
  },
  mockupChipGreen: {
    backgroundColor: theme.colors.secondary,
  },
  mockupChipPurple: {
    backgroundColor: '#7C3AED',
  },
  mockupChipTxt: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  mockupChipTxtWhite: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.white,
  },
  mockupFilterFooter: {
    alignItems: 'flex-end',
    paddingTop: 2,
  },
  mockupClearTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: '#DC2626',
  },
  // Mockup 3: Resultados mesclados
  mockupResultsCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    overflow: 'hidden',
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  mockupResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  mockupResultDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  mockupCodeBox: {
    paddingHorizontal: 7,
    paddingVertical: 6,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    minWidth: 66,
    alignItems: 'center',
  },
  mockupCodeTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.white,
  },
  mockupProfAvatar: {
    width: 38,
    height: 38,
    borderRadius: 2,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockupProfInitials: {
    fontSize: 12.5,
    fontWeight: '900',
    color: theme.colors.white,
  },
  mockupResultInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  mockupResultTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  mockupResultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  mockupTypeBadge: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  mockupTypeTxt: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  mockupMetaSmall: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6B7280',
  },
  mockupActionPill: {
    borderWidth: 1.2,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  mockupActionTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  ctaBox: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingVertical: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 14,
    ...(Platform.OS === 'web' ? ({ boxShadow: '4px 4px 0px #1F1F1F' } as object) : {}),
  },
  ctaTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.dark,
    textAlign: 'center',
  },
});
