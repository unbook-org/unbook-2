import React, { useEffect, useState } from 'react';
import { theme } from '../constants';
import { curva, curvaCss } from '../constants/motion';
import {
  Animated,
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  useWindowDimensions,
  Modal,
} from 'react-native';
import {
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  Coins,
  HelpCircle,
  LogOut,
  MessageSquareText,
  Plus,
  Zap,
} from 'lucide-react-native';
import Svg, { Line } from 'react-native-svg';
import { UnbookLogo } from './UnbookLogo';
import { useAuth } from '../contexts/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { obterCorAvatar, obterEmojiAvatar } from '../screens/perfil';

// Ícone de Menu Hambúrguer (Mobile)
function MenuIcon({ size = 20, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="3" y1="6" x2="21" y2="6" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <Line x1="3" y1="12" x2="21" y2="12" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <Line x1="3" y1="18" x2="21" y2="18" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
  );
}

// Ícone fechar (X)
function CloseIcon({ size = 18, color = '#1F1F1F' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="18" y1="6" x2="6" y2="18" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Line x1="6" y1="6" x2="18" y2="18" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
}

export interface NavbarProps {
  onPressExplore?: () => void;
  onPressCatalog?: () => void;
  onPressSchedule?: () => void;
  onPressAbout?: () => void;
  onPressHowItWorks?: () => void;
  onPressDonate?: () => void;
  onPressLogin?: () => void;
  onPressRegister?: () => void;
  onPressProfile?: () => void;
  onPressLogo?: () => void;
}

export function Navbar({
  onPressExplore,
  onPressCatalog,
  onPressSchedule,
  onPressAbout,
  onPressHowItWorks,
  onPressDonate,
  onPressLogin,
  onPressRegister,
  onPressProfile,
  onPressLogo,
}: NavbarProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const reducedMotion = useReducedMotion();
  const { usuario, sair } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [hoveredDropdownItem, setHoveredDropdownItem] = useState<string | null>(null);
  const [authModal, setAuthModal] = useState<'login' | 'register' | 'theme' | null>(null);
  const [dropdownAnim] = useState(() => new Animated.Value(0));

  const [explorarHovered, setExplorarHovered] = useState(false);
  const [catalogoHovered, setCatalogoHovered] = useState(false);
  const [gradeHovered, setGradeHovered] = useState(false);
  const [comoFuncionaHovered, setComoFuncionaHovered] = useState(false);
  const [apoiarHovered, setApoiarHovered] = useState(false);

  const [loginBtnHovered, setLoginBtnHovered] = useState(false);
  const [registerBtnHovered, setRegisterBtnHovered] = useState(false);

  useEffect(() => {
    if (!profileMenuOpen) {
      dropdownAnim.setValue(0);
      return;
    }
    if (reducedMotion) {
      dropdownAnim.setValue(1);
      return;
    }
    dropdownAnim.setValue(0);
    Animated.timing(dropdownAnim, {
      toValue: 1,
      duration: 180,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [profileMenuOpen, dropdownAnim, reducedMotion]);

  useEffect(() => {
    if (!profileMenuOpen || Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profileMenuOpen]);

  const handleOpenLogin = () => {
    if (onPressLogin) {
      onPressLogin();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/login');
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      setAuthModal('login');
    }
  };

  const handleOpenRegister = () => {
    if (onPressRegister) {
      onPressRegister();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/cadastro');
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      setAuthModal('register');
    }
  };

  const handleOpenProfile = () => {
    if (onPressProfile) {
      onPressProfile();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/perfil');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenCatalog = () => {
    if (onPressCatalog) {
      onPressCatalog();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/catalogo');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenGrade = () => {
    if (onPressSchedule) {
      onPressSchedule();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/grade');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenDonate = () => {
    if (onPressDonate) {
      onPressDonate();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/como-ajudar');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleSignOut = () => {
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    void sair();
  };

  return (
    <>
      <View
        nativeID="app-navbar"
        // @ts-ignore
        id="app-navbar"
        style={styles.navWrapper}
      >
        <View style={styles.navContainer}>
          {/* LADO ESQUERDO: LOGO UNBOOK */}
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="UnBook Página Inicial"
            onPress={() => {
              if (onPressLogo) {
                onPressLogo();
              } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            style={styles.logoPressable}
          >
            <UnbookLogo width={isMobile ? 116 : 132} showBadge={false} />
          </Pressable>

          {/* CENTRO: LINKS DE NAVEGAÇÃO (DESKTOP) */}
          {!isMobile && (
            <View style={styles.centerLinks}>
              <Pressable
                onPress={onPressExplore}
                onHoverIn={() => setExplorarHovered(true)}
                onHoverOut={() => setExplorarHovered(false)}
                style={styles.linkItem}
              >
                <Text
                  style={[
                    styles.linkText,
                    explorarHovered && styles.linkTextHovered,
                  ]}
                >
                  Explorar
                </Text>
              </Pressable>

              <Pressable
                onPress={handleOpenCatalog}
                onHoverIn={() => setCatalogoHovered(true)}
                onHoverOut={() => setCatalogoHovered(false)}
                style={styles.linkItem}
              >
                <Text
                  style={[
                    styles.linkText,
                    catalogoHovered && styles.linkTextHovered,
                  ]}
                >
                  Catálogo
                </Text>
              </Pressable>

              <Pressable
                onPress={handleOpenGrade}
                onHoverIn={() => setGradeHovered(true)}
                onHoverOut={() => setGradeHovered(false)}
                style={styles.linkItem}
              >
                <Text
                  style={[
                    styles.linkText,
                    gradeHovered && styles.linkTextHovered,
                  ]}
                >
                  Grade
                </Text>
              </Pressable>

              <Pressable
                onPress={onPressHowItWorks}
                onHoverIn={() => setComoFuncionaHovered(true)}
                onHoverOut={() => setComoFuncionaHovered(false)}
                style={styles.linkItem}
              >
                <Text
                  style={[
                    styles.linkText,
                    comoFuncionaHovered && styles.linkTextHovered,
                  ]}
                >
                  Como Funciona
                </Text>
              </Pressable>

              <Pressable
                onPress={onPressDonate}
                onHoverIn={() => setApoiarHovered(true)}
                onHoverOut={() => setApoiarHovered(false)}
                style={styles.linkItem}
              >
                <Text
                  style={[
                    styles.linkText,
                    apoiarHovered && styles.linkTextHovered,
                  ]}
                >
                  Apoiar
                </Text>
              </Pressable>
            </View>
          )}

          {/* LADO DIREITO: BOTÕES DE AÇÃO */}
          <View style={styles.rightActions}>
            {!isMobile && (
              usuario ? (
                <View style={styles.profileDropdownWrap}>
                  {profileMenuOpen ? (
                    <Pressable
                      accessibilityLabel="Fechar menu do perfil"
                      onPress={() => setProfileMenuOpen(false)}
                      style={styles.dropdownBackdrop}
                    />
                  ) : null}

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Abrir menu de ${usuario.apelido_anonimo}`}
                    accessibilityState={{ expanded: profileMenuOpen }}
                    onPress={() => setProfileMenuOpen((prev) => !prev)}
                    onHoverIn={() => setLoginBtnHovered(true)}
                    onHoverOut={() => setLoginBtnHovered(false)}
                    style={styles.profileTriggerBtn}
                  >
                    <View
                      style={[
                        styles.profileTriggerAvatar,
                        { backgroundColor: obterCorAvatar(usuario.sticker_avatar) },
                      ]}
                    >
                      <Text style={styles.profileTriggerEmoji}>
                        {obterEmojiAvatar(usuario.sticker_avatar)}
                      </Text>
                    </View>
                    <Text style={styles.profilePillName} numberOfLines={1}>
                      {usuario.apelido_anonimo}
                    </Text>
                    <View style={styles.profileCoinBadge}>
                      <Text style={styles.profileCoinTxt}>U$ {usuario.unbookins}</Text>
                    </View>
                    <View
                      style={[
                        styles.chevronWrap,
                        profileMenuOpen && styles.chevronWrapOpen,
                      ]}
                    >
                      <ChevronDown size={15} color={theme.colors.dark} strokeWidth={2.5} />
                    </View>
                  </Pressable>

                  {profileMenuOpen ? (
                    <Animated.View
                      style={[
                        styles.profileDropdownCard,
                        {
                          opacity: dropdownAnim,
                          transform: [
                            {
                              translateY: dropdownAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [reducedMotion ? 0 : -6, 0],
                              }),
                            },
                            {
                              scale: dropdownAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [reducedMotion ? 1 : 0.96, 1],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      {/* Cabeçalho do usuário (referência imagem 1) */}
                      <View style={styles.dropdownHeader}>
                        <View style={styles.dropdownHeaderInfo}>
                          <Text style={styles.dropdownUserName} numberOfLines={1}>
                            {usuario.apelido_anonimo}
                          </Text>
                          <Text style={styles.dropdownUserEmail} numberOfLines={1}>
                            {usuario.email}
                          </Text>
                        </View>
                        <View style={styles.dropdownAvatarRing}>
                          <View
                            style={[
                              styles.dropdownAvatarInner,
                              { backgroundColor: obterCorAvatar(usuario.sticker_avatar) },
                            ]}
                          >
                            <Text style={styles.dropdownAvatarEmoji}>
                              {obterEmojiAvatar(usuario.sticker_avatar)}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Grupo principal (1A) */}
                      <View style={styles.dropdownSection}>
                        <Pressable
                          accessibilityRole="menuitem"
                          onPress={() => {
                            setProfileMenuOpen(false);
                            handleOpenProfile();
                          }}
                          onHoverIn={() => setHoveredDropdownItem('perfil')}
                          onHoverOut={() => setHoveredDropdownItem(null)}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            styles.dropdownItemHighlight,
                            hoveredDropdownItem === 'perfil' && styles.dropdownItemHover,
                            pressed && styles.dropdownItemPress,
                          ]}
                        >
                          <BadgeCheck size={17} color={theme.colors.dark} strokeWidth={2.4} />
                          <Text style={styles.dropdownItemLabel}>Meu Perfil</Text>
                        </Pressable>

                        <Pressable
                          accessibilityRole="menuitem"
                          onPress={() => {
                            setProfileMenuOpen(false);
                            handleOpenProfile();
                          }}
                          onHoverIn={() => setHoveredDropdownItem('avaliacoes')}
                          onHoverOut={() => setHoveredDropdownItem(null)}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            hoveredDropdownItem === 'avaliacoes' && styles.dropdownItemHover,
                            pressed && styles.dropdownItemPress,
                          ]}
                        >
                          <MessageSquareText size={17} color={theme.colors.dark} strokeWidth={2.2} />
                          <Text style={styles.dropdownItemLabel}>Minhas Avaliações</Text>
                          {usuario.avaliacoes_count > 0 ? (
                            <View style={styles.dropdownCountBadge}>
                              <Text style={styles.dropdownCountTxt}>
                                {usuario.avaliacoes_count}
                              </Text>
                            </View>
                          ) : null}
                        </Pressable>

                        <Pressable
                          accessibilityRole="menuitem"
                          onPress={() => {
                            setProfileMenuOpen(false);
                            handleOpenProfile();
                          }}
                          onHoverIn={() => setHoveredDropdownItem('unbookins')}
                          onHoverOut={() => setHoveredDropdownItem(null)}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            hoveredDropdownItem === 'unbookins' && styles.dropdownItemHover,
                            pressed && styles.dropdownItemPress,
                          ]}
                        >
                          <Coins size={17} color={theme.colors.dark} strokeWidth={2.2} />
                          <Text style={styles.dropdownItemLabel}>UnBookins</Text>
                          <View style={styles.dropdownCoinPill}>
                            <Zap size={11} color="#065F46" strokeWidth={2.8} />
                            <Text style={styles.dropdownCoinPillTxt}>
                              U$ {usuario.unbookins}
                            </Text>
                          </View>
                        </Pressable>

                        <Pressable
                          accessibilityRole="menuitem"
                          onPress={() => {
                            setProfileMenuOpen(false);
                            handleOpenGrade();
                          }}
                          onHoverIn={() => setHoveredDropdownItem('grade')}
                          onHoverOut={() => setHoveredDropdownItem(null)}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            hoveredDropdownItem === 'grade' && styles.dropdownItemHover,
                            pressed && styles.dropdownItemPress,
                          ]}
                        >
                          <CalendarDays size={17} color={theme.colors.dark} strokeWidth={2.2} />
                          <Text style={styles.dropdownItemLabel}>Planejador de Grade</Text>
                          <View style={styles.dropdownPlusChip}>
                            <Plus size={12} color={theme.colors.dark} strokeWidth={2.6} />
                          </View>
                        </Pressable>
                      </View>

                      <View style={styles.dropdownDivider} />

                      {/* Grupo inferior */}
                      <View style={styles.dropdownSection}>
                        <Pressable
                          accessibilityRole="menuitem"
                          onPress={() => {
                            setProfileMenuOpen(false);
                            handleOpenDonate();
                          }}
                          onHoverIn={() => setHoveredDropdownItem('ajuda')}
                          onHoverOut={() => setHoveredDropdownItem(null)}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            hoveredDropdownItem === 'ajuda' && styles.dropdownItemHover,
                            pressed && styles.dropdownItemPress,
                          ]}
                        >
                          <HelpCircle size={17} color={theme.colors.dark} strokeWidth={2.2} />
                          <Text style={styles.dropdownItemLabel}>Como Ajudar</Text>
                        </Pressable>

                        <Pressable
                          accessibilityRole="menuitem"
                          onPress={handleSignOut}
                          onHoverIn={() => setHoveredDropdownItem('sair')}
                          onHoverOut={() => setHoveredDropdownItem(null)}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            hoveredDropdownItem === 'sair' && styles.dropdownItemDangerHover,
                            pressed && styles.dropdownItemPress,
                          ]}
                        >
                          <LogOut size={17} color="#DC2626" strokeWidth={2.3} />
                          <Text style={[styles.dropdownItemLabel, styles.dropdownItemDangerTxt]}>
                            Sair da conta
                          </Text>
                        </Pressable>
                      </View>
                    </Animated.View>
                  ) : null}
                </View>
              ) : (
                <>
                  {/* Botão Login */}
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleOpenLogin}
                    onHoverIn={() => setLoginBtnHovered(true)}
                    onHoverOut={() => setLoginBtnHovered(false)}
                    style={({ pressed }) => [
                      styles.loginButton,
                      loginBtnHovered && styles.buttonHovered,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Text style={styles.loginButtonText}>Login</Text>
                  </Pressable>

                  {/* Botão Cadastre-se */}
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleOpenRegister}
                    onHoverIn={() => setRegisterBtnHovered(true)}
                    onHoverOut={() => setRegisterBtnHovered(false)}
                    style={({ pressed }) => [
                      styles.registerButton,
                      registerBtnHovered && styles.registerButtonHovered,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Text style={styles.registerButtonText}>Cadastre-se</Text>
                  </Pressable>
                </>
              )
            )}

            {/* Menu Hambúrguer para Telas Pequenas */}
            {isMobile && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Abrir menu"
                onPress={() => setMobileMenuOpen(true)}
                style={styles.mobileMenuButton}
              >
                <MenuIcon size={20} color="#1F1F1F" />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Drawer / Menu Mobile */}
      <Modal
        visible={mobileMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMobileMenuOpen(false)}
      >
        <Pressable
          style={styles.mobileModalOverlay}
          onPress={() => setMobileMenuOpen(false)}
        >
          <Pressable
            style={styles.mobileMenuCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.mobileMenuHeader}>
              <UnbookLogo width={118} showBadge={false} />
              <Pressable
                onPress={() => setMobileMenuOpen(false)}
                style={styles.mobileCloseBtn}
              >
                <CloseIcon size={18} />
              </Pressable>
            </View>

            <View style={styles.mobileLinksList}>
              <Pressable
                style={styles.mobileLinkItem}
                onPress={() => {
                  setMobileMenuOpen(false);
                  onPressExplore?.();
                }}
              >
                <Text style={styles.mobileLinkText}>Explorar Catálogo</Text>
              </Pressable>

              <Pressable
                style={styles.mobileLinkItem}
                onPress={() => {
                  setMobileMenuOpen(false);
                  handleOpenCatalog();
                }}
              >
                <Text style={styles.mobileLinkText}>Catálogo de Disciplinas</Text>
              </Pressable>

              <Pressable
                style={styles.mobileLinkItem}
                onPress={() => {
                  setMobileMenuOpen(false);
                  handleOpenGrade();
                }}
              >
                <Text style={styles.mobileLinkText}>Simulador de Grade</Text>
              </Pressable>

              <Pressable
                style={styles.mobileLinkItem}
                onPress={() => {
                  setMobileMenuOpen(false);
                  onPressHowItWorks?.();
                }}
              >
                <Text style={styles.mobileLinkText}>Como Funciona</Text>
              </Pressable>

              <Pressable
                style={styles.mobileLinkItem}
                onPress={() => {
                  setMobileMenuOpen(false);
                  onPressDonate?.();
                }}
              >
                <Text style={styles.mobileLinkText}>Como Ajudar / Apoiar</Text>
              </Pressable>
            </View>

            <View style={styles.mobileAuthRow}>
              {usuario ? (
                <View style={styles.mobileProfileCard}>
                  <View style={styles.mobileProfileTop}>
                    <View
                      style={[
                        styles.dropdownAvatarInner,
                        styles.mobileProfileAvatar,
                        { backgroundColor: obterCorAvatar(usuario.sticker_avatar) },
                      ]}
                    >
                      <Text style={styles.mobileProfileEmoji}>
                        {obterEmojiAvatar(usuario.sticker_avatar)}
                      </Text>
                    </View>
                    <View style={styles.dropdownHeaderInfo}>
                      <Text style={styles.dropdownUserName} numberOfLines={1}>
                        {usuario.apelido_anonimo}
                      </Text>
                      <Text style={styles.dropdownUserEmail} numberOfLines={1}>
                        {usuario.email}
                      </Text>
                    </View>
                    <View style={styles.profileCoinBadge}>
                      <Text style={styles.profileCoinTxt}>U$ {usuario.unbookins}</Text>
                    </View>
                  </View>
                  <View style={styles.mobileProfileActions}>
                    <Pressable
                      accessibilityRole="button"
                      style={[styles.registerButton, styles.mobileProfileBtnFlex]}
                      onPress={() => {
                        setMobileMenuOpen(false);
                        handleOpenProfile();
                      }}
                    >
                      <Text style={styles.registerButtonText}>Meu Perfil</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      style={[styles.loginButton, styles.mobileDangerBtn]}
                      onPress={handleSignOut}
                    >
                      <LogOut size={15} color="#DC2626" strokeWidth={2.4} />
                      <Text style={styles.mobileDangerTxt}>Sair</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <>
                  <Pressable
                    style={styles.loginButton}
                    onPress={() => {
                      setMobileMenuOpen(false);
                      handleOpenLogin();
                    }}
                  >
                    <Text style={styles.loginButtonText}>Login</Text>
                  </Pressable>

                  <Pressable
                    style={styles.registerButton}
                    onPress={() => {
                      setMobileMenuOpen(false);
                      handleOpenRegister();
                    }}
                  >
                    <Text style={styles.registerButtonText}>Cadastre-se</Text>
                  </Pressable>
                </>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal de Autenticação / Tema Rápido */}
      <Modal
        visible={authModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setAuthModal(null)}
      >
        <Pressable
          style={styles.mobileModalOverlay}
          onPress={() => setAuthModal(null)}
        >
          <Pressable
            style={styles.authModalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.mobileMenuHeader}>
              <Text style={styles.authModalTitle}>
                {authModal === 'theme'
                  ? 'Estética Caderno Universitário'
                  : authModal === 'login'
                  ? 'Entrar no UnBook'
                  : 'Criar Conta Discente'}
              </Text>
              <Pressable
                onPress={() => setAuthModal(null)}
                style={styles.mobileCloseBtn}
              >
                <CloseIcon size={18} />
              </Pressable>
            </View>

            <View style={styles.betaPill}>
              <Text style={styles.betaPillText}>
                {authModal === 'theme'
                  ? 'TEMA NEO-BRUTALISTA ATIVO'
                  : 'BETA ABERTO — ACESSO LIVRE SEM LOGIN'}
              </Text>
            </View>

            <Text style={styles.authModalDesc}>
              {authModal === 'theme'
                ? 'O UnBook utiliza a identidade visual de Caderno Universitário de Alto Contraste (#FAF9F5) inspirada nas cores oficiais da UnB para leitura confortável de ementas e grades.'
                : 'Durante o período de Beta Aberto na UnB, todas as funcionalidades de consulta de matérias, perfil de docentes e simulador de horários estão 100% liberadas sem necessidade de cadastro.'}
            </Text>

            <Pressable
              style={styles.authConfirmBtn}
              onPress={() => setAuthModal(null)}
            >
              <Text style={styles.authConfirmBtnText}>Entendido</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  navWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 2,
    borderBottomColor: '#1F1F1F',
    width: '100%',
    zIndex: 999,
    ...(Platform.OS === 'web'
      ? ({
          position: 'sticky',
          top: 0,
          overflow: 'visible',
          animationKeyframes: 'navSlideDown',
          animationDuration: '450ms',
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        } as any)
      : {}),
  },
  navContainer: {
    maxWidth: 'auto',
    width: '100%',
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoPressable: {
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  centerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
  },
  linkItem: {
    paddingVertical: 6,
    paddingHorizontal: 4,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  linkText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#272725',
    ...(Platform.OS === 'web'
      ? ({
          transition: 'color 0.15s ease',
        } as any)
      : {}),
  },
  linkTextHovered: {
    color: '#1349EB',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  themeButton: {
    width: 36,
    height: 36,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        } as any)
      : {}),
  },
  loginButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    paddingVertical: 7,
    paddingHorizontal: 16,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        } as any)
      : {}),
  },
  loginButtonText: {
    color: '#1F1F1F',
    fontWeight: '800',
    fontSize: 13.5,
  },
  registerButton: {
    backgroundColor: '#009A5E', // Verde oficial UnB
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    paddingVertical: 7,
    paddingHorizontal: 18,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '2px 2px 0px #1F1F1F',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        } as any)
      : {}),
  },
  registerButtonHovered: {
    backgroundColor: '#007A4A',
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateY(-1px)',
          boxShadow: '3px 3px 0px #1F1F1F',
        } as any)
      : {}),
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
  },
  buttonHovered: {
    backgroundColor: '#FAF8F0',
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateY(-1px)',
          boxShadow: '3px 3px 0px #1F1F1F',
        } as any)
      : {}),
  },
  buttonPressed: {
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translate(1px, 1px)',
          boxShadow: '1px 1px 0px #1F1F1F',
        } as any)
      : {}),
  },
  mobileMenuButton: {
    width: 38,
    height: 38,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F6',
  },
  mobileModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  mobileMenuCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    padding: 20,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '5px 5px 0px #1F1F1F',
        } as any)
      : {}),
  },
  mobileMenuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 12,
  },
  mobileCloseBtn: {
    padding: 4,
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 3,
  },
  mobileLinksList: {
    gap: 14,
    marginBottom: 24,
  },
  mobileLinkItem: {
    paddingVertical: 8,
  },
  mobileLinkText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  mobileAuthRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
  },
  profileDropdownWrap: {
    position: 'relative',
    zIndex: 1001,
  },
  dropdownBackdrop: {
    ...(Platform.OS === 'web'
      ? ({
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          zIndex: 998,
          cursor: 'default',
        } as object)
      : {
          position: 'absolute',
          top: -2000,
          right: -2000,
          bottom: -2000,
          left: -2000,
          zIndex: 998,
        }),
  },
  profileTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    paddingLeft: 5,
    paddingRight: 9,
    paddingVertical: 4,
    maxWidth: 450,
    zIndex: 1000,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  profileTriggerHovered: {
    backgroundColor: '#FAF9F5',
    transform: [{ translateY: -1 }],
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '3px 3px 0px #1F1F1F' } as object)
      : {}),
  },
  profileTriggerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 0,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileTriggerEmoji: {
    fontSize: 16,
  },
  chevronWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
          transitionProperty: 'transform',
          transitionDuration: '180ms',
          transitionTimingFunction: curvaCss.saida,
        } as object)
      : {}),
  },
  chevronWrapOpen: {
    transform: [{ rotate: '180deg' }],
  },
  profilePillName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1F1F1F',
    maxWidth: 112,
  },
  profileCoinBadge: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  profileCoinTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  profileDropdownCard: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 10,
    width: 286,
    backgroundColor: theme.colors.white,
    borderWidth: 2.5,
    borderColor: theme.colors.dark,
    borderRadius: 10,
    padding: 10,
    zIndex: 1002,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 7,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  dropdownHeaderInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  dropdownUserName: {
    fontSize: 14.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  dropdownUserEmail: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  dropdownAvatarRing: {
    width: 48,
    height: 48,
    borderRadius: 0,
    borderWidth: 2.5,
    borderColor: '#009A5E',
    padding: 2,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  dropdownAvatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownAvatarEmoji: {
    fontSize: 21,
  },
  dropdownSection: {
    gap: 2,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color, border-color, transform',
          transitionDuration: '140ms',
          transitionTimingFunction: curvaCss.saida,
        } as object)
      : {}),
  },
  dropdownItemHighlight: {
    backgroundColor: '#F3F4F6',
  },
  dropdownItemHover: {
    backgroundColor: '#FEF9C3',
    borderColor: theme.colors.dark,
    transform: [{ translateX: 2 }],
  },
  dropdownItemDangerHover: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
    transform: [{ translateX: 2 }],
  },
  dropdownItemPress: {
    transform: [{ scale: 0.98 }],
  },
  dropdownItemLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  dropdownItemDangerTxt: {
    color: '#DC2626',
    fontWeight: '800',
  },
  dropdownCountBadge: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownCountTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  dropdownCoinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#86EFAC',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dropdownCoinPillTxt: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#065F46',
  },
  dropdownPlusChip: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownDivider: {
    height: 1.5,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  mobileProfileCard: {
    width: '100%',
    backgroundColor: '#FAF9F5',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 12,
    gap: 10,
  },
  mobileProfileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobileProfileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 0,
    flexShrink: 0,
  },
  mobileProfileEmoji: {
    fontSize: 20,
  },
  mobileProfileActions: {
    flexDirection: 'row',
    gap: 8,
  },
  mobileProfileBtnFlex: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileDangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderColor: '#DC2626',
  },
  mobileDangerTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: '#DC2626',
  },
  authModalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    padding: 24,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '6px 6px 0px #1F1F1F',
        } as any)
      : {}),
  },
  authModalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1F1F1F',
  },
  authModalDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#4B5563',
    marginBottom: 20,
  },
  authConfirmBtn: {
    backgroundColor: '#1F1F1F',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    paddingVertical: 12,
    alignItems: 'center',
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
        } as any)
      : {}),
  },
  authConfirmBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  betaPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#EAF7F0',
    borderWidth: 1.5,
    borderColor: '#009A5E',
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  betaPillText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#009A5E',
    letterSpacing: 0.6,
  },
  gradeModalCard: {
    width: '100%',
    maxWidth: 1120,
    maxHeight: '90%',
    backgroundColor: '#FAF9F5',
    borderWidth: 2.5,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '6px 6px 0px #1F1F1F',
        } as any)
      : {}),
  },
  gradeModalTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 2,
    borderBottomColor: '#1F1F1F',
  },
  gradeModalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  gradeModalScroll: {
    width: '100%',
  },
});
