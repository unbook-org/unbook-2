import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Path,
  Rect,
} from 'react-native-svg';

function LockShieldVector({ size = 26, color = '#009A5E' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#E8F8F0"
      />
      <Rect
        x="9"
        y="11"
        width="6"
        height="5"
        rx="1"
        fill={color}
        stroke="#1F1F1F"
        strokeWidth="1.5"
      />
      <Path
        d="M10 11V9a2 2 0 1 1 4 0v2"
        stroke="#1F1F1F"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function FluxoAnonimatoSection() {
  const { width } = useWindowDimensions();
  const isMobile = width < 960;
  const isTablet = width >= 960 && width < 1200;

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        {/* ============================================================== */}
        {/* CABEÇALHO DA SEÇÃO DE PRIVACIDADE                             */}
        {/* ============================================================== */}
        <View style={styles.header}>
          <View style={styles.badgeRow}>
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText}>ARQUITETURA ZERO-KNOWLEDGE</Text>
            </View>
            <View style={styles.securityTag}>
              <LockShieldVector size={15} color="#009A5E" />
              <Text style={styles.securityTagText}>HMAC-SHA256 • ZERO RASTREIO</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            Como garantimos matematicamente o anonimato absoluto
          </Text>

          <Text style={styles.sectionSubtitle}>
            A maior barreira para avaliações sinceras na universidade é o medo de represália ou perseguição acadêmica.
            No UnBook 2.0, o anonimato não é uma promessa de texto: é uma blindagem criptográfica por design.
            Nem professores, nem o departamento, nem os próprios desenvolvedores conseguem descobrir quem fez a avaliação.
          </Text>
        </View>

        {/* ============================================================== */}
        {/* DIAGRAMA DO FLUXO VISUAL EM 4 ETAPAS COM MOCKS E LINHAS CONECTORAS */}
        {/* ============================================================== */}
        <View style={[styles.flowGrid, (isMobile || isTablet) && styles.flowGridColumn]}>
          {/* ============================================================ */}
          {/* ETAPA 1: TELA DE LOGIN INSTITUCIONAL                        */}
          {/* ============================================================ */}
          <View style={styles.stepBlock}>
            <View style={styles.stepBadgeIndicator}>
              <Text style={styles.stepNumberText}>ETAPA 01</Text>
              <Text style={styles.stepTitleMini}>Autenticação</Text>
            </View>

            {/* Mock Visual da Janelinha de Login */}
            <View style={styles.windowMock}>
              <View style={styles.windowHeader}>
                <View style={styles.windowDots}>
                  <View style={[styles.dot, { backgroundColor: '#FF5F56' }]} />
                  <View style={[styles.dot, { backgroundColor: '#FFBD2E' }]} />
                  <View style={[styles.dot, { backgroundColor: '#27C93F' }]} />
                </View>
                <Text style={styles.windowUrl}>login.unb.br</Text>
              </View>

              <View style={styles.windowBody}>
                <Text style={styles.mockLabel}>E-mail Institucional</Text>
                <View style={styles.mockInputBox}>
                  <Text style={styles.mockInputText}>andre.costa@aluno.unb.br</Text>
                  <View style={styles.mockCheckCircle}>
                    <Text style={styles.mockCheckText}>✓</Text>
                  </View>
                </View>

                <View style={styles.mockValidationPill}>
                  <Text style={styles.mockValidationText}>✔ Vínculo SIGAA Ativo</Text>
                </View>

                <View style={styles.mockButton}>
                  <Text style={styles.mockButtonText}>Acessar com Segurança</Text>
                </View>
              </View>
            </View>

            {/* Texto explicativo da etapa */}
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>Login Institucional @aluno.unb.br</Text>
              <Text style={styles.stepParagraph}>
                O login serve exclusivamente para comprovar que você é um estudante regular da UnB,
                eliminando bots e avaliações fakes de pessoas de fora.
              </Text>
            </View>
          </View>

          {/* Conector de Linha 1 */}
          <View style={[styles.connectorWrapper, (isMobile || isTablet) && styles.connectorVertical]}>
            <View style={styles.connectorLine} />
            <View style={styles.connectorBadge}>
              <Text style={styles.connectorBadgeText}>Gera Token Único ➔</Text>
            </View>
          </View>

          {/* ============================================================ */}
          {/* ETAPA 2: MOTOR CRIPTOGRÁFICO (HMAC-SHA256 COM SALT)         */}
          {/* ============================================================ */}
          <View style={styles.stepBlock}>
            <View style={styles.stepBadgeIndicator}>
              <Text style={[styles.stepNumberText, { color: '#009A5E' }]}>ETAPA 02</Text>
              <Text style={styles.stepTitleMini}>Criptografia</Text>
            </View>

            {/* Mock Visual do Moedor Criptográfico */}
            <View style={[styles.windowMock, styles.cryptoWindowMock]}>
              <View style={[styles.windowHeader, styles.cryptoWindowHeader]}>
                <View style={styles.windowDots}>
                  <View style={[styles.dot, { backgroundColor: '#555555' }]} />
                  <View style={[styles.dot, { backgroundColor: '#555555' }]} />
                  <View style={[styles.dot, { backgroundColor: '#555555' }]} />
                </View>
                <Text style={[styles.windowUrl, { color: '#00E676' }]}>crypto_hasher.py</Text>
              </View>

              <View style={[styles.windowBody, styles.cryptoBody]}>
                <Text style={styles.codeComment}># Hash unidirecional irreversível</Text>
                <Text style={styles.codeText}>
                  HMAC_SHA256(
                </Text>
                <Text style={styles.codeTextIndent}>
                  andre.costa@aluno.unb.br,
                </Text>
                <Text style={styles.codeTextIndentYellow}>
                  SALT_SECRETO_UNBOOK
                </Text>
                <Text style={styles.codeText}>)</Text>

                <View style={styles.hashResultBox}>
                  <Text style={styles.hashResultLabel}>OUTPUT HASH:</Text>
                  <Text style={styles.hashResultValue}>7f8a3c...91be</Text>
                </View>

                <View style={styles.irreversibleBadge}>
                  <Text style={styles.irreversibleText}>🔒 IRREVERSÍVEL (SEM VOLTA)</Text>
                </View>
              </View>
            </View>

            {/* Texto explicativo da etapa */}
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>Hasheamento com Salt Secreto</Text>
              <Text style={styles.stepParagraph}>
                O e-mail passa por uma função hash criptográfica de via única. É matematicamente
                impossível retroceder o hash para descobrir o e-mail que o originou.
              </Text>
            </View>
          </View>

          {/* Conector de Linha 2 com Tesoura de Corte */}
          <View style={[styles.connectorWrapper, (isMobile || isTablet) && styles.connectorVertical]}>
            <View style={styles.connectorLine} />
            <View style={[styles.connectorBadge, { backgroundColor: '#FE4141' }]}>
              <Text style={[styles.connectorBadgeText, { color: '#FFFFFF' }]}>✂️ Desacoplamento ➔</Text>
            </View>
          </View>

          {/* ============================================================ */}
          {/* ETAPA 3: DESACOPLAMENTO FÍSICO NO BANCO DE DADOS            */}
          {/* ============================================================ */}
          <View style={styles.stepBlock}>
            <View style={styles.stepBadgeIndicator}>
              <Text style={[styles.stepNumberText, { color: '#F1C321' }]}>ETAPA 03</Text>
              <Text style={styles.stepTitleMini}>Banco de Dados</Text>
            </View>

            {/* Mock Visual das Tabelas Desacopladas */}
            <View style={styles.windowMock}>
              <View style={styles.windowHeader}>
                <View style={styles.windowDots}>
                  <View style={[styles.dot, { backgroundColor: '#FF5F56' }]} />
                  <View style={[styles.dot, { backgroundColor: '#FFBD2E' }]} />
                  <View style={[styles.dot, { backgroundColor: '#27C93F' }]} />
                </View>
                <Text style={styles.windowUrl}>postgresql:5432</Text>
              </View>

              <View style={styles.windowBody}>
                {/* Tabela de Controle de Votos */}
                <View style={styles.dbTableBox}>
                  <Text style={styles.dbTableTitle}>TB_CONTROLE_VOTOS</Text>
                  <Text style={styles.dbTableField}>hash_id: 7f8a3c... (Já votou)</Text>
                  <Text style={styles.dbTableFieldSub}>Apenas impede voto duplo</Text>
                </View>

                {/* Barreira de Isolamento */}
                <View style={styles.isolationBarrier}>
                  <View style={styles.barrierLine} />
                  <Text style={styles.barrierText}>SEM FOREIGN KEY (ZERO LINK)</Text>
                  <View style={styles.barrierLine} />
                </View>

                {/* Tabela Pública de Avaliações */}
                <View style={[styles.dbTableBox, { borderColor: '#009A5E' }]}>
                  <Text style={[styles.dbTableTitle, { color: '#009A5E' }]}>TB_AVALIACOES</Text>
                  <Text style={styles.dbTableField}>{'mencao: "SS" | nota: 9.5'}</Text>
                  <Text style={styles.dbTableFieldSub}>Sem chave do usuário</Text>
                </View>
              </View>
            </View>

            {/* Texto explicativo da etapa */}
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>Desacoplamento de Tabelas</Text>
              <Text style={styles.stepParagraph}>
                A avaliação é armazenada em uma tabela isolada, sem nenhuma chave estrangeira
                ou vínculo relacional que conecte o texto ao seu perfil acadêmico.
              </Text>
            </View>
          </View>

          {/* Conector de Linha 3 */}
          <View style={[styles.connectorWrapper, (isMobile || isTablet) && styles.connectorVertical]}>
            <View style={styles.connectorLine} />
            <View style={styles.connectorBadge}>
              <Text style={styles.connectorBadgeText}>Publicação Segura ➔</Text>
            </View>
          </View>

          {/* ============================================================ */}
          {/* ETAPA 4: AVALIAÇÃO ANÔNIMA PUBLICADA                        */}
          {/* ============================================================ */}
          <View style={styles.stepBlock}>
            <View style={styles.stepBadgeIndicator}>
              <Text style={[styles.stepNumberText, { color: '#7A5AF8' }]}>ETAPA 04</Text>
              <Text style={styles.stepTitleMini}>Resultado</Text>
            </View>

            {/* Mock Visual do Card de Avaliação Público */}
            <View style={[styles.windowMock, styles.publicCardMock]}>
              <View style={styles.publicCardTop}>
                <View style={styles.anonymousAvatar}>
                  <Text style={styles.anonymousAvatarText}>🎓</Text>
                </View>
                <View>
                  <Text style={styles.anonymousAuthorTitle}>Discente Verificado</Text>
                  <Text style={styles.anonymousAuthorSub}>100% Anônimo • UnB</Text>
                </View>
                <View style={styles.publicMencaoPill}>
                  <Text style={styles.publicMencaoText}>SS</Text>
                </View>
              </View>

              <View style={styles.starsRowPublic}>
                <Text style={styles.starsText}>★★★★★</Text>
              </View>

              <Text style={styles.publicCommentText}>
                &ldquo;Didática impecável! As provas são difíceis mas cobram exatamente o que ele ensinou no quadro.&rdquo;
              </Text>

              <View style={styles.shieldStampRow}>
                <Text style={styles.shieldStampText}>🛡️ Avaliação Blindada e Auditada</Text>
              </View>
            </View>

            {/* Texto explicativo da etapa */}
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>Transparência sem Riscos</Text>
              <Text style={styles.stepParagraph}>
                A comunidade acessa a distribuição consolidada de notas e comentários úteis,
                sem qualquer possibilidade de identificação ou retaliação.
              </Text>
            </View>
          </View>
        </View>

        {/* ============================================================== */}
        {/* BANNER INFERIOR DE AUDITORIA E CÓDIGO ABERTO                  */}
        {/* ============================================================== */}
        <View style={styles.auditBanner}>
          <View style={styles.auditLeft}>
            <View style={styles.auditIconContainer}>
              <Text style={styles.auditIconEmoji}>⚡</Text>
            </View>
            <View style={styles.auditTextContainer}>
              <Text style={styles.auditTitle}>
                Código 100% Aberto e Auditável pela Comunidade
              </Text>
              <Text style={styles.auditDescription}>
                Não pedimos que você apenas acredite na nossa palavra. Toda a lógica criptográfica
                e os schemas de banco de dados estão abertos no GitHub para que qualquer aluno,
                pesquisador de segurança ou docente da UnB possa auditar linha por linha.
              </Text>
            </View>
          </View>
          <View style={styles.auditBadgeSide}>
            <View style={styles.auditPill}>
              <Text style={styles.auditPillText}>REPOSITÓRIO AUDITADO</Text>
            </View>
            <Text style={styles.auditRepoSub}>github.com/unbook-org/unbook-2</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    backgroundColor: '#FAF9F5',
    paddingVertical: 72,
    paddingHorizontal: 20,
    borderBottomWidth: 3,
    borderColor: '#1F1F1F',
  },
  container: {
    maxWidth: 1240,
    width: '100%',
    marginHorizontal: 'auto',
  },

  /* Cabeçalho */
  header: {
    marginBottom: 52,
    alignItems: 'center',
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  badgePill: {
    backgroundColor: '#1349EB',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  badgePillText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  securityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8F8F0',
    borderWidth: 1.5,
    borderColor: '#009A5E',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
  },
  securityTagText: {
    color: '#009A5E',
    fontWeight: '800',
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  sectionTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1F1F1F',
    textAlign: 'center',
    letterSpacing: -0.8,
    marginBottom: 16,
    maxWidth: 780,
  },
  sectionSubtitle: {
    fontSize: 15,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 820,
  },

  /* Grade do Fluxo */
  flowGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 44,
  },
  flowGridColumn: {
    flexDirection: 'column',
    gap: 24,
  },

  /* Cada Bloco de Etapa */
  stepBlock: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    borderRadius: 14,
    padding: 16,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 4.5, height: 4.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    justifyContent: 'space-between',
    minWidth: 230,
  },
  stepBadgeIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderColor: '#F0ECE1',
  },
  stepNumberText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#1349EB',
    letterSpacing: 0.8,
  },
  stepTitleMini: {
    fontSize: 11,
    fontWeight: '800',
    color: '#888888',
    textTransform: 'uppercase',
  },

  /* Janelinha Mock (Interface simulada) */
  windowMock: {
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 16,
  },
  windowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE8DB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1.5,
    borderColor: '#1F1F1F',
    gap: 8,
  },
  windowDots: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  windowUrl: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#555555',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  windowBody: {
    padding: 12,
  },

  /* Conteúdo Mock 1: Login */
  mockLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#666666',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  mockInputBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  mockInputText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#1F1F1F',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  mockCheckCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#009A5E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockCheckText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  mockValidationPill: {
    backgroundColor: '#E8F8F0',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#009A5E',
    paddingVertical: 3,
    paddingHorizontal: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  mockValidationText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#009A5E',
  },
  mockButton: {
    backgroundColor: '#1F1F1F',
    borderRadius: 4,
    paddingVertical: 6,
    alignItems: 'center',
  },
  mockButtonText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },

  /* Conteúdo Mock 2: Crypto */
  cryptoWindowMock: {
    backgroundColor: '#161616',
  },
  cryptoWindowHeader: {
    backgroundColor: '#262626',
    borderColor: '#383838',
  },
  cryptoBody: {
    backgroundColor: '#161616',
    padding: 10,
  },
  codeComment: {
    fontSize: 9,
    color: '#6B7280',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
    marginBottom: 4,
  },
  codeText: {
    fontSize: 9.5,
    color: '#60A5FA',
    fontWeight: '700',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  codeTextIndent: {
    fontSize: 9,
    color: '#9CA3AF',
    marginLeft: 8,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  codeTextIndentYellow: {
    fontSize: 9,
    color: '#FBBF24',
    marginLeft: 8,
    fontWeight: '700',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  hashResultBox: {
    marginTop: 8,
    backgroundColor: '#222222',
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 4,
    padding: 6,
  },
  hashResultLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#A3A3A3',
  },
  hashResultValue: {
    fontSize: 10,
    fontWeight: '900',
    color: '#00E676',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  irreversibleBadge: {
    marginTop: 8,
    backgroundColor: '#2A1F05',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  irreversibleText: {
    color: '#FBBF24',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },

  /* Conteúdo Mock 3: DB Tables */
  dbTableBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    padding: 8,
  },
  dbTableTitle: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#1349EB',
    marginBottom: 2,
  },
  dbTableField: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#1F1F1F',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  dbTableFieldSub: {
    fontSize: 8,
    color: '#777777',
  },
  isolationBarrier: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginVertical: 6,
  },
  barrierLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#FE4141',
  },
  barrierText: {
    fontSize: 7.5,
    fontWeight: '900',
    color: '#FE4141',
    letterSpacing: 0.3,
  },

  /* Conteúdo Mock 4: Public Card */
  publicCardMock: {
    backgroundColor: '#FCFAEC',
    padding: 12,
  },
  publicCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  anonymousAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#009A5E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  anonymousAvatarText: {
    fontSize: 12,
  },
  anonymousAuthorTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  anonymousAuthorSub: {
    fontSize: 8.5,
    color: '#009A5E',
    fontWeight: '700',
  },
  publicMencaoPill: {
    marginLeft: 'auto',
    backgroundColor: '#009A5E',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  publicMencaoText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  starsRowPublic: {
    marginBottom: 6,
  },
  starsText: {
    fontSize: 11,
    color: '#F1C321',
  },
  publicCommentText: {
    fontSize: 9.5,
    lineHeight: 14,
    color: '#444444',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  shieldStampRow: {
    backgroundColor: '#E8F8F0',
    borderRadius: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  shieldStampText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#009A5E',
  },

  /* Textos de cada Step */
  stepContent: {
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderColor: '#F0ECE1',
  },
  stepHeading: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1F1F1F',
    marginBottom: 6,
    lineHeight: 18,
  },
  stepParagraph: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 17,
  },

  /* Conectores */
  connectorWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 28,
  },
  connectorVertical: {
    flexDirection: 'row',
    height: 36,
  },
  connectorLine: {
    width: 2,
    height: 1,
    backgroundColor: '#1F1F1F',
  },
  connectorBadge: {
    backgroundColor: '#1F1F1F',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  connectorBadgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },

  /* Banner de Auditoria Inferior */
  auditBanner: {
    backgroundColor: '#1F1F1F',
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    borderRadius: 14,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    flexWrap: 'wrap',
  },
  auditLeft: {
    flex: 1,
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    minWidth: 280,
  },
  auditIconContainer: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F1C321',
    alignItems: 'center',
    justifyContent: 'center',
  },
  auditIconEmoji: {
    fontSize: 22,
  },
  auditTextContainer: {
    flex: 1,
  },
  auditTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  auditDescription: {
    fontSize: 13,
    color: '#A3A3A3',
    lineHeight: 19,
  },
  auditBadgeSide: {
    alignItems: 'flex-end',
  },
  auditPill: {
    backgroundColor: '#009A5E',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 4,
  },
  auditPillText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
  auditRepoSub: {
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
});
