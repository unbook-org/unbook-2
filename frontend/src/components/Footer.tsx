import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Linking,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Coffee } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { CartoonButton } from './CartoonButton';
import { UnbookLogo } from './UnbookLogo';

function GithubIcon({ size = 18, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

interface FooterLinkProps {
  label: string;
  onPress: () => void;
  isMobile?: boolean;
}

function FooterLink({ label, onPress, isMobile = false }: FooterLinkProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[styles.linkPressable, isMobile && styles.linkPressableMobile]}
    >
      <Text style={[styles.linkText, hovered && styles.linkTextHovered]}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface FooterProps {
  onPressSchedule?: () => void;
  onPressAbout?: () => void;
  onPressHowItWorks?: () => void;
  onPressDonate?: () => void;
}

export function Footer({ onPressSchedule, onPressAbout, onPressHowItWorks, onPressDonate }: FooterProps = {}) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isNarrowMobile = width < 380;
  const isTablet = width >= 768 && width < 1024;

  const handleOpenUrl = (url: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(url).catch(() => {});
    }
  };

  const handleScrollToTop = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <View style={[styles.footerWrapper, isMobile && styles.footerWrapperMobile]}>
      <View style={styles.container}>
        {/* Topo do Footer: Identidade e Botão GitHub */}
        <View style={[styles.topRow, isMobile && styles.topRowMobile]}>
          <View style={styles.brandBox}>
            <Pressable onPress={handleScrollToTop} style={styles.logoBtn}>
              <UnbookLogo width={isMobile ? 132 : 146} showBadge={false} />
            </Pressable>
            <Text style={styles.brandTagline}>
              A plataforma comunitária para planejar sua trajetória acadêmica na UnB com transparência e sem estresse.
            </Text>
          </View>

          <View
            style={[
              styles.footerActionsRow,
              isMobile && styles.footerActionsRowMobile,
            ]}
          >
            <CartoonButton
              variant="dark"
              size={isMobile ? 'md' : 'sm'}
              fullWidth={isMobile}
              leftIcon={<GithubIcon size={16} color="#FFFFFF" />}
              accessibilityLabel="Ver repositório no GitHub"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2')}
            >
              Repositório no GitHub
            </CartoonButton>
            {onPressDonate && (
              <CartoonButton
                variant="warning"
                size={isMobile ? 'md' : 'sm'}
                fullWidth={isMobile}
                leftIcon={<Coffee size={15} color="#1F1F1F" strokeWidth={2.5} />}
                accessibilityLabel="Apoiar o UnBook com um café"
                onPress={onPressDonate}
              >
                Doe um Café
              </CartoonButton>
            )}
          </View>
        </View>

        <View style={[styles.divider, isMobile && styles.dividerMobile]} />

        {/* 4 Colunas Profissionais de Navegação */}
        <View
          style={[
            styles.columnsGrid,
            isTablet && styles.columnsGridTablet,
            isMobile &&
              (Platform.OS === 'web'
                ? ({
                    display: 'grid',
                    gridTemplateColumns: isNarrowMobile
                      ? '1fr'
                      : 'repeat(2, minmax(0, 1fr))',
                    gap: '24px 16px',
                  } as object)
                : styles.columnsGridMobileNative),
          ]}
        >
          {/* Coluna 1: Plataforma */}
          <View
            style={[
              styles.col,
              !isMobile && styles.colDesktop,
              isMobile && styles.colMobile,
              isMobile &&
                Platform.OS !== 'web' && {
                  width: isNarrowMobile ? '100%' : '47%',
                },
            ]}
          >
            <Text style={[styles.colHeading, isMobile && styles.colHeadingMobile]}>
              PLATAFORMA
            </Text>
            <FooterLink
              isMobile={isMobile}
              label="Planejador de Grade"
              onPress={() => {
                if (onPressSchedule) {
                  onPressSchedule();
                } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/grade');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            />
            <FooterLink
              isMobile={isMobile}
              label="Como Funciona"
              onPress={() => onPressHowItWorks ? onPressHowItWorks() : handleOpenUrl('/como-funciona')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Como Ajudar / Apoiar"
              onPress={() => onPressDonate ? onPressDonate() : handleOpenUrl('/como-ajudar')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Catálogo SIGAA UnB"
              onPress={() => handleOpenUrl('https://sigaa.unb.br/sigaa/')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Avaliações Anônimas"
              onPress={handleScrollToTop}
            />
            <FooterLink
              isMobile={isMobile}
              label="Estatísticas dos Docentes"
              onPress={handleScrollToTop}
            />
            <FooterLink
              isMobile={isMobile}
              label="Badges Comunitárias"
              onPress={handleScrollToTop}
            />
          </View>

          {/* Coluna 2: Transparência */}
          <View
            style={[
              styles.col,
              !isMobile && styles.colDesktop,
              isMobile && styles.colMobile,
              isMobile &&
                Platform.OS !== 'web' && {
                  width: isNarrowMobile ? '100%' : '47%',
                },
            ]}
          >
            <Text style={[styles.colHeading, isMobile && styles.colHeadingMobile]}>
              TRANSPARÊNCIA
            </Text>
            <FooterLink
              isMobile={isMobile}
              label="Garantia de Anonimato"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2/blob/main/README.md')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Moderação Anti-Danos"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Critérios de Menções"
              onPress={handleScrollToTop}
            />
            <FooterLink
              isMobile={isMobile}
              label="Dados Abertos"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2')}
            />
          </View>

          {/* Coluna 3: Links Oficiais UnB */}
          <View
            style={[
              styles.col,
              !isMobile && styles.colDesktop,
              isMobile && styles.colMobile,
              isMobile &&
                Platform.OS !== 'web' && {
                  width: isNarrowMobile ? '100%' : '47%',
                },
            ]}
          >
            <Text style={[styles.colHeading, isMobile && styles.colHeadingMobile]}>
              LINKS OFICIAIS UNB
            </Text>
            <FooterLink
              isMobile={isMobile}
              label="SIGAA UnB"
              onPress={() => handleOpenUrl('https://sigaa.unb.br/sigaa/')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Matrícula Web"
              onPress={() => handleOpenUrl('https://sigaa.unb.br/')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Aprender 3 (Moodle)"
              onPress={() => handleOpenUrl('https://aprender3.unb.br/')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Restaurante Universitário (RU)"
              onPress={() => handleOpenUrl('https://ru.unb.br/')}
            />
          </View>

          {/* Coluna 4: Comunidade */}
          <View
            style={[
              styles.col,
              !isMobile && styles.colDesktop,
              isMobile && styles.colMobile,
              isMobile &&
                Platform.OS !== 'web' && {
                  width: isNarrowMobile ? '100%' : '47%',
                },
            ]}
          >
            <Text style={[styles.colHeading, isMobile && styles.colHeadingMobile]}>
              COMUNIDADE
            </Text>
            <FooterLink
              isMobile={isMobile}
              label="Documentação Técnica"
              onPress={() => handleOpenUrl('/docs')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Painel Administrativo"
              onPress={() => handleOpenUrl('/admin')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Contribuir no Projeto"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2/blob/main/CONTRIBUTING.md')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Reportar Bug ou Inconsistência"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2/issues')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Diretrizes Discentes"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2')}
            />
            <FooterLink
              isMobile={isMobile}
              label="Sobre os Desenvolvedores"
              onPress={() => handleOpenUrl('https://github.com/unbook-org/unbook-2')}
            />
          </View>
        </View>

        <View style={[styles.divider, isMobile && styles.dividerMobile]} />

        {/* Linha Final: Copyright & Disclaimer */}
        <View style={[styles.bottomRow, isMobile && styles.bottomRowMobile]}>
          <Text style={styles.copyrightText}>
            © {new Date().getFullYear()} UnBook • Construído por e para estudantes da Universidade de Brasília (UnB).
          </Text>

          <Text style={styles.disclaimerText}>
            Projeto acadêmico independente de código aberto sob licença MIT.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footerWrapper: {
    backgroundColor: '#FAF9F5',
    borderTopWidth: 0,
    paddingVertical: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    width: '100%',
  },
  footerWrapperMobile: {
    paddingVertical: 36,
    paddingHorizontal: 18,
  },
  container: {
    width: '100%',
    maxWidth: 1360,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
    gap: 24,
  },
  topRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 20,
  },
  brandBox: {
    maxWidth: 560,
  },
  logoBtn: {
    marginBottom: 10,
    alignSelf: 'flex-start',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  brandTagline: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 22,
  },
  footerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  footerActionsRowMobile: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
  },
  divider: {
    width: '100%',
    height: 1.5,
    backgroundColor: '#E5E7EB',
    marginVertical: 28,
  },
  dividerMobile: {
    marginVertical: 20,
  },

  // Colunas
  columnsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 32,
    width: '100%',
  },
  columnsGridTablet: {
    flexWrap: 'wrap',
    gap: 28,
  },
  columnsGridMobileNative: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  col: {
    minWidth: 0,
  },
  colDesktop: {
    flex: 1,
    minWidth: 160,
  },
  colMobile: {
    minWidth: 0,
    width: '100%',
  },
  colHeading: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1F1F1F',
    letterSpacing: 1,
    marginBottom: 16,
  },
  colHeadingMobile: {
    marginBottom: 10,
  },
  linkPressable: {
    paddingVertical: 6,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  linkPressableMobile: {
    paddingVertical: 7,
  },
  linkText: {
    fontSize: 13.5,
    color: '#6B7280',
    fontWeight: '600',
    ...(Platform.OS === 'web'
      ? ({
          transition: 'color 0.15s ease',
        } as any)
      : {}),
  },
  linkTextHovered: {
    color: '#1349EB',
    fontWeight: '700',
  },

  // Rodapé Final
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
  },
  bottomRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
  },
  copyrightText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4B5563',
  },
  disclaimerText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});
