import React, { useCallback, useEffect, useState } from 'react';
import { theme } from '../constants';
import { curva, curvaCss } from '../constants/motion';
import {
  Animated,
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  useWindowDimensions,
  Modal,
} from 'react-native';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BadgeCheck,
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Coins,
  Compass,
  Heart,
  HelpCircle,
  Layers,
  LogOut,
  MessageSquareText,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react-native';
import Svg, { Line } from 'react-native-svg';
import { AccessibilityControlsInline, AccessibilityMenu } from './AccessibilityMenu';
import { CartoonButton } from './CartoonButton';
import { UnbookLogo } from './UnbookLogo';
import { useAuth } from '../contexts/AuthContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { obterCorAvatar, obterEmojiAvatar } from '../screens/perfil';

type AbaNav = 'explorar' | 'catalogo' | 'grade' | 'como-funciona' | 'apoiar';

const TAB_THEMES: Record<AbaNav, { bg: string; text: string; icon: string }> = {
  explorar: { bg: '#DBEAFE', text: '#1349EB', icon: '#1349EB' },
  catalogo: { bg: '#D1FAE5', text: '#047857', icon: '#009A5E' },
  grade: { bg: '#FEF3C7', text: '#92400E', icon: '#B45309' },
  'como-funciona': { bg: '#EDE9FE', text: '#6D28D9', icon: '#7C3AED' },
  apoiar: { bg: '#FFE4E6', text: '#BE123C', icon: '#E11D48' },
};

type NavSectionIcon =
  | 'search'
  | 'stats'
  | 'award'
  | 'shield'
  | 'faq'
  | 'book'
  | 'layers'
  | 'calendar'
  | 'sparkles'
  | 'alert'
  | 'heart'
  | 'coins'
  | 'users'
  | 'chat'
  | 'compass';

interface NavSectionItem {
  id: string;
  label: string;
  icon: NavSectionIcon;
}

interface NavTabSectionConfig {
  route: string;
  items: NavSectionItem[];
}

const NAV_TAB_SECTIONS: Record<AbaNav, NavTabSectionConfig> = {
  explorar: {
    route: '/',
    items: [
      { id: 'search-section', label: 'Buscar Matérias', icon: 'search' },
      { id: 'features-section', label: 'UnB em Números', icon: 'stats' },
      { id: 'badges-section', label: 'Sistema de Badges', icon: 'award' },
      { id: 'security-section', label: 'Segurança & Anonimato', icon: 'shield' },
      { id: 'faq-section', label: 'Dúvidas Comuns', icon: 'faq' },
    ],
  },
  catalogo: {
    route: '/catalogo',
    items: [
      { id: 'catalogo-estantes', label: 'Estantes BCE', icon: 'book' },
      { id: 'catalogo-cursos', label: 'Cursos & Fluxogramas', icon: 'layers' },
      { id: 'catalogo-busca', label: 'Busca Completa', icon: 'search' },
    ],
  },
  grade: {
    route: '/grade',
    items: [
      { id: 'grade-hero', label: 'Semestres & Visão Geral', icon: 'calendar' },
      { id: 'grade-ferramentas', label: 'Ferramentas da Grade', icon: 'sparkles' },
      { id: 'grade-codigos', label: 'Como Ler os Códigos', icon: 'layers' },
      { id: 'grade-conflito', label: 'Detector de Conflitos', icon: 'alert' },
      { id: 'grade-cta', label: 'Começar Grade', icon: 'compass' },
    ],
  },
  'como-funciona': {
    route: '/como-funciona',
    items: [
      { id: 'cf-avaliacoes', label: 'Avaliações Sinceras', icon: 'chat' },
      { id: 'guia-pesquisa', label: 'Guia da Pesquisa', icon: 'search' },
      { id: 'cf-modulos', label: 'Ecossistema UnBook', icon: 'layers' },
      { id: 'cf-minhocao', label: 'Mural do Minhocão', icon: 'award' },
      { id: 'cf-equipe', label: 'Quem Constrói', icon: 'users' },
      { id: 'cf-faq', label: 'Perguntas Frequentes', icon: 'faq' },
    ],
  },
  apoiar: {
    route: '/como-ajudar',
    items: [
      { id: 'apoio-vales', label: 'Vales & PIX', icon: 'heart' },
      { id: 'apoio-destino', label: 'Para Onde Vai', icon: 'coins' },
      { id: 'apoio-colaborar', label: 'Como Colaborar', icon: 'users' },
      { id: 'apoio-termometro', label: 'Termômetro da Meta', icon: 'stats' },
    ],
  },
};

function renderSectionIcon(icon: NavSectionIcon, color: string) {
  switch (icon) {
    case 'search':
      return <Search size={15} color={color} strokeWidth={2.3} />;
    case 'stats':
      return <BarChart3 size={15} color={color} strokeWidth={2.3} />;
    case 'award':
      return <Award size={15} color={color} strokeWidth={2.3} />;
    case 'shield':
      return <ShieldCheck size={15} color={color} strokeWidth={2.3} />;
    case 'book':
      return <BookOpen size={15} color={color} strokeWidth={2.3} />;
    case 'layers':
      return <Layers size={15} color={color} strokeWidth={2.3} />;
    case 'calendar':
      return <CalendarDays size={15} color={color} strokeWidth={2.3} />;
    case 'sparkles':
      return <Sparkles size={15} color={color} strokeWidth={2.3} />;
    case 'alert':
      return <AlertTriangle size={15} color={color} strokeWidth={2.3} />;
    case 'heart':
      return <Heart size={15} color={color} strokeWidth={2.3} />;
    case 'coins':
      return <Coins size={15} color={color} strokeWidth={2.3} />;
    case 'users':
      return <Users size={15} color={color} strokeWidth={2.3} />;
    case 'chat':
      return <MessageSquareText size={15} color={color} strokeWidth={2.3} />;
    case 'compass':
      return <Compass size={15} color={color} strokeWidth={2.3} />;
    case 'faq':
    default:
      return <HelpCircle size={15} color={color} strokeWidth={2.3} />;
  }
}

function lerAbaAtivaWeb(): AbaNav | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  const path = window.location.pathname.toLowerCase();
  if (path === '/' || path.startsWith('/busca')) return 'explorar';
  if (
    path.startsWith('/catalogo') ||
    path.startsWith('/curso') ||
    path.startsWith('/materias') ||
    path.startsWith('/professor')
  ) {
    return 'catalogo';
  }
  if (path.startsWith('/grade')) return 'grade';
  if (path.startsWith('/como-funciona') || path.startsWith('/sobre')) return 'como-funciona';
  if (path.startsWith('/como-ajudar')) return 'apoiar';
  return null;
}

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
  accentGreen?: boolean;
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
  accentGreen = false,
}: NavbarProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isCompactDesktop = !isMobile && width < 1160;
  const drawerWidth = Math.min(Math.round(width * 0.86), 380);
  const reducedMotion = useReducedMotion();
  const { usuario, sair } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileDrawerMounted, setMobileDrawerMounted] = useState(false);
  const [drawerAnim] = useState(() => new Animated.Value(0));
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [mobileSubPanel, setMobileSubPanel] = useState<AbaNav | 'a11y' | null>(null);
  const [mobileSubPanelVisible, setMobileSubPanelVisible] = useState<AbaNav | 'a11y' | null>(null);
  const [subPanelAnim] = useState(() => new Animated.Value(0));
  const [openNavTab, setOpenNavTab] = useState<AbaNav | null>(null);
  const [navDropdownClosing, setNavDropdownClosing] = useState(false);
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaNav | null>(lerAbaAtivaWeb);
  const [hoveredDropdownItem, setHoveredDropdownItem] = useState<string | null>(null);
  const [authModal, setAuthModal] = useState<'login' | 'register' | 'theme' | null>(null);
  const [dropdownAnim] = useState(() => new Animated.Value(0));
  const [navDropdownAnim] = useState(() => new Animated.Value(0));

  const [explorarHovered, setExplorarHovered] = useState(false);
  const [catalogoHovered, setCatalogoHovered] = useState(false);
  const [gradeHovered, setGradeHovered] = useState(false);
  const [comoFuncionaHovered, setComoFuncionaHovered] = useState(false);
  const [apoiarHovered, setApoiarHovered] = useState(false);

  const [loginBtnHovered, setLoginBtnHovered] = useState(false);

  const resetUiStates = useCallback(() => {
    setNavDropdownClosing(false);
    setExplorarHovered(false);
    setCatalogoHovered(false);
    setGradeHovered(false);
    setComoFuncionaHovered(false);
    setApoiarHovered(false);
    setLoginBtnHovered(false);
    setHoveredDropdownItem(null);
    setHoveredSectionId(null);
    setOpenNavTab(null);
    setProfileMenuOpen(false);
    setA11yOpen(false);
    setMobileMenuOpen(false);
    setMobileDrawerMounted(false);
    setMobileSubPanel(null);
    setMobileSubPanelVisible(null);
    drawerAnim.setValue(0);
    subPanelAnim.setValue(0);
  }, [drawerAnim, subPanelAnim]);

  const abrirMobileSubPanel = useCallback(
    (target: AbaNav | 'a11y') => {
      setMobileSubPanel(target);
      setMobileSubPanelVisible(target);
      if (reducedMotion) {
        subPanelAnim.setValue(1);
        return;
      }
      subPanelAnim.setValue(0);
      Animated.timing(subPanelAnim, {
        toValue: 1,
        duration: 220,
        easing: curva.saida,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    },
    [reducedMotion, subPanelAnim],
  );

  const voltarMobileSubPanel = useCallback(() => {
    setMobileSubPanel(null);
    if (reducedMotion) {
      subPanelAnim.setValue(0);
      setMobileSubPanelVisible(null);
      return;
    }
    Animated.timing(subPanelAnim, {
      toValue: 0,
      duration: 200,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => {
      setMobileSubPanelVisible(null);
    });
  }, [reducedMotion, subPanelAnim]);

  const abrirMobileMenu = useCallback(() => {
    setProfileMenuOpen(false);
    setA11yOpen(false);
    setOpenNavTab(null);
    setMobileSubPanel(null);
    setMobileSubPanelVisible(null);
    subPanelAnim.setValue(0);
    setMobileDrawerMounted(true);
    setMobileMenuOpen(true);
    if (reducedMotion) {
      drawerAnim.setValue(1);
      return;
    }
    drawerAnim.setValue(0);
    Animated.timing(drawerAnim, {
      toValue: 1,
      duration: 240,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [drawerAnim, reducedMotion, subPanelAnim]);

  const fecharMobileMenu = useCallback(() => {
    if (reducedMotion) {
      drawerAnim.setValue(0);
      subPanelAnim.setValue(0);
      setMobileSubPanel(null);
      setMobileSubPanelVisible(null);
      setMobileMenuOpen(false);
      setMobileDrawerMounted(false);
      return;
    }
    Animated.timing(drawerAnim, {
      toValue: 0,
      duration: 200,
      easing: curva.padrao,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => {
      subPanelAnim.setValue(0);
      setMobileSubPanel(null);
      setMobileSubPanelVisible(null);
      setMobileMenuOpen(false);
      setMobileDrawerMounted(false);
    });
  }, [drawerAnim, reducedMotion, subPanelAnim]);

  const abrirNavDropdown = useCallback((tab: AbaNav) => {
    if (!NAV_TAB_SECTIONS[tab]) return;
    setNavDropdownClosing(false);
    setProfileMenuOpen(false);
    setA11yOpen(false);
    setOpenNavTab(tab);
  }, []);

  const agendarFechamentoNav = useCallback(() => {
    setNavDropdownClosing(true);
  }, []);

  useEffect(() => {
    if (!navDropdownClosing) return;
    const t = setTimeout(() => {
      setOpenNavTab(null);
      setHoveredSectionId(null);
      setNavDropdownClosing(false);
    }, 140);
    return () => clearTimeout(t);
  }, [navDropdownClosing]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const syncAba = () => {
      resetUiStates();
      setAbaAtiva(lerAbaAtivaWeb());
    };
    window.addEventListener('popstate', syncAba);
    window.addEventListener('unbook:routechange', syncAba);
    return () => {
      window.removeEventListener('popstate', syncAba);
      window.removeEventListener('unbook:routechange', syncAba);
    };
  }, [resetUiStates]);

  useEffect(() => {
    if (!openNavTab) {
      navDropdownAnim.setValue(0);
      return;
    }
    if (reducedMotion) {
      navDropdownAnim.setValue(1);
      return;
    }
    navDropdownAnim.setValue(0);
    Animated.timing(navDropdownAnim, {
      toValue: 1,
      duration: 150,
      easing: curva.saida,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [openNavTab, navDropdownAnim, reducedMotion]);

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

  const handlePressLogo = () => {
    resetUiStates();
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
        window.dispatchEvent(new PopStateEvent('popstate'));
        return;
      }
      if (onPressLogo) {
        onPressLogo();
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    onPressLogo?.();
  };

  const handleOpenExplore = () => {
    resetUiStates();
    if (onPressExplore) {
      onPressExplore();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenHowItWorks = () => {
    resetUiStates();
    if (onPressHowItWorks) {
      onPressHowItWorks();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/como-funciona');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenLogin = () => {
    resetUiStates();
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
    resetUiStates();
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
    resetUiStates();
    if (onPressProfile) {
      onPressProfile();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/perfil');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenCatalog = () => {
    resetUiStates();
    if (onPressCatalog) {
      onPressCatalog();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/catalogo');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenGrade = () => {
    resetUiStates();
    if (onPressSchedule) {
      onPressSchedule();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/grade');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleOpenDonate = () => {
    resetUiStates();
    if (onPressDonate) {
      onPressDonate();
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', '/como-ajudar');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleSelectSection = (tab: AbaNav, sectionId: string) => {
    const config = NAV_TAB_SECTIONS[tab];
    resetUiStates();
    if (!config) return;

    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      if (window.location.pathname === config.route) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      try {
        window.sessionStorage.setItem('unbook_pending_section', sectionId);
      } catch {
        // Ignora erro de storage
      }
      window.history.pushState({}, '', config.route);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.dispatchEvent(new CustomEvent('unbook:scrolltosection', { detail: sectionId }));
      return;
    }

    onPressExplore?.();
  };

  const handleSignOut = () => {
    resetUiStates();
    void sair();
  };

  return (
    <>
      <View
        nativeID="app-navbar"
        // @ts-ignore
        id="app-navbar"
        style={[styles.navWrapper, accentGreen && styles.navWrapperGreen]}
      >
        <View style={[styles.navContainer, isMobile && styles.navContainerMobile]}>
          {/* LADO ESQUERDO: LOGO UNBOOK */}
          <View
            style={[
              styles.navLeftSlot,
              !isMobile && !isCompactDesktop && styles.navSideSlotFlex,
            ]}
          >
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="UnBook Página Inicial"
              onPress={handlePressLogo}
              style={styles.logoPressable}
            >
              <UnbookLogo width={isMobile ? 116 : 132} showBadge={false} />
            </Pressable>
          </View>

          {/* CENTRO: LINKS DE NAVEGAÇÃO (DESKTOP) */}
          {!isMobile && (
            <View
              style={[
                styles.centerLinks,
                isCompactDesktop && styles.centerLinksCompact,
              ]}
            >
                  {[
                    {
                      tab: 'explorar' as AbaNav,
                      label: 'Explorar',
                      hovered: explorarHovered,
                      setHovered: setExplorarHovered,
                      onPressTab: handleOpenExplore,
                      renderIcon: (color: string) => (
                        <Compass size={15} color={color} strokeWidth={2.2} />
                      ),
                    },
                    {
                      tab: 'catalogo' as AbaNav,
                      label: 'Catálogo',
                      hovered: catalogoHovered,
                      setHovered: setCatalogoHovered,
                      onPressTab: handleOpenCatalog,
                      renderIcon: (color: string) => (
                        <BookOpen size={15} color={color} strokeWidth={2.2} />
                      ),
                    },
                    {
                      tab: 'grade' as AbaNav,
                      label: 'Grade',
                      hovered: gradeHovered,
                      setHovered: setGradeHovered,
                      onPressTab: handleOpenGrade,
                      renderIcon: (color: string) => (
                        <CalendarDays size={15} color={color} strokeWidth={2.2} />
                      ),
                    },
                    {
                      tab: 'como-funciona' as AbaNav,
                      label: 'Como Funciona',
                      hovered: comoFuncionaHovered,
                      setHovered: setComoFuncionaHovered,
                      onPressTab: handleOpenHowItWorks,
                      renderIcon: (color: string) => (
                        <HelpCircle size={15} color={color} strokeWidth={2.2} />
                      ),
                    },
                    {
                      tab: 'apoiar' as AbaNav,
                      label: 'Apoiar',
                      hovered: apoiarHovered,
                      setHovered: setApoiarHovered,
                      onPressTab: handleOpenDonate,
                      renderIcon: (color: string) => (
                        <Heart size={15} color={color} strokeWidth={2.2} />
                      ),
                    },
                  ].map(({ tab, label, hovered, setHovered, onPressTab, renderIcon }) => {
                    const themeTab = TAB_THEMES[tab];
                    const sectionConfig = NAV_TAB_SECTIONS[tab];
                    const isOpen = openNavTab === tab;
                    const isHighlighted = hovered || abaAtiva === tab || isOpen;

                    if (!sectionConfig) {
                      const plainBg = accentGreen ? theme.colors.white : themeTab.bg;
                      const plainIconColor = isHighlighted
                        ? themeTab.icon
                        : accentGreen
                          ? theme.colors.white
                          : '#4B5563';
                      const plainTextColor = isHighlighted
                        ? themeTab.text
                        : accentGreen
                          ? theme.colors.white
                          : '#272725';
                      return (
                        <Pressable
                          key={tab}
                          onPress={onPressTab}
                          onHoverIn={() => setHovered(true)}
                          onHoverOut={() => setHovered(false)}
                          style={({ pressed }) => [
                            styles.linkItem,
                            isHighlighted && { backgroundColor: plainBg },
                            pressed && styles.linkItemPressed,
                          ]}
                        >
                          {renderIcon(plainIconColor)}
                          <Text
                            style={[
                              styles.linkText,
                              { color: plainTextColor },
                            ]}
                          >
                            {label}
                          </Text>
                        </Pressable>
                      );
                    }

                    const tabHighlightBg = accentGreen ? theme.colors.white : themeTab.bg;
                    const tabIconColor = isHighlighted
                      ? themeTab.icon
                      : accentGreen
                        ? theme.colors.white
                        : '#4B5563';
                    const tabTextColor = isHighlighted
                      ? themeTab.text
                      : accentGreen
                        ? theme.colors.white
                        : '#272725';
                    const tabChevronColor = isHighlighted
                      ? themeTab.icon
                      : accentGreen
                        ? 'rgba(255, 255, 255, 0.85)'
                        : '#6B7280';

                    return (
                      <View
                        key={tab}
                        style={styles.navTabDropdownWrap}
                        {...(Platform.OS === 'web'
                          ? ({
                              onMouseEnter: () => {
                                setHovered(true);
                                abrirNavDropdown(tab);
                              },
                              onMouseLeave: () => {
                                setHovered(false);
                                agendarFechamentoNav();
                              },
                            } as object)
                          : {})}
                      >
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ expanded: isOpen }}
                          onPress={onPressTab}
                          style={({ pressed }) => [
                            styles.linkItem,
                            isHighlighted && !isOpen && { backgroundColor: tabHighlightBg },
                            isOpen && [
                              styles.navTabTriggerOpen,
                              {
                                borderColor: themeTab.icon,
                                borderBottomColor: theme.colors.white,
                              },
                            ],
                            pressed && !isOpen && styles.linkItemPressed,
                          ]}
                        >
                          {renderIcon(tabIconColor)}
                          <Text
                            style={[
                              styles.linkText,
                              { color: tabTextColor },
                            ]}
                          >
                            {label}
                          </Text>
                          <View
                            style={[
                              styles.chevronWrap,
                              isOpen && styles.chevronWrapOpen,
                            ]}
                          >
                            <ChevronDown
                              size={13}
                              color={tabChevronColor}
                              strokeWidth={2.5}
                            />
                          </View>
                        </Pressable>

                        {isOpen ? (
                          <Animated.View
                            style={[
                              styles.navTabDropdownCard,
                              isCompactDesktop && tab === 'apoiar' && styles.navTabDropdownCardRight,
                              {
                                borderColor: themeTab.icon,
                                opacity: navDropdownAnim,
                                transform: [
                                  {
                                    translateY: navDropdownAnim.interpolate({
                                      inputRange: [0, 1],
                                      outputRange: [reducedMotion ? 0 : -4, 0],
                                    }),
                                  },
                                ],
                              },
                            ]}
                          >
                            {sectionConfig.items.map((item) => {
                              const itemHovered = hoveredSectionId === item.id;
                              return (
                                <Pressable
                                  key={item.id}
                                  accessibilityRole="menuitem"
                                  onPress={() => handleSelectSection(tab, item.id)}
                                  onHoverIn={() => setHoveredSectionId(item.id)}
                                  onHoverOut={() => setHoveredSectionId(null)}
                                  style={({ pressed }) => [
                                    styles.navSectionItem,
                                    itemHovered && { backgroundColor: themeTab.bg },
                                    pressed && styles.dropdownItemPress,
                                  ]}
                                >
                                  <View
                                    style={[
                                      styles.navSectionIconBox,
                                      {
                                        backgroundColor: itemHovered
                                          ? theme.colors.white
                                          : themeTab.bg,
                                      },
                                    ]}
                                  >
                                    {renderSectionIcon(item.icon, themeTab.icon)}
                                  </View>
                                  <Text
                                    style={[
                                      styles.navSectionLabel,
                                      itemHovered && { color: themeTab.text },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {item.label}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </Animated.View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
          )}

          {/* LADO DIREITO: ACESSIBILIDADE + DIVISOR + PERFIL/AUTH */}
          <View
            style={[
              styles.navRightSlot,
              !isMobile && !isCompactDesktop && styles.navSideSlotFlex,
            ]}
          >
            {!isMobile && (
              <>
                <AccessibilityMenu
                  open={a11yOpen}
                  inverted={Boolean(accentGreen)}
                  onOpenChange={(next) => {
                    setA11yOpen(next);
                    if (next) setProfileMenuOpen(false);
                  }}
                />
                <View style={[styles.navDivider, accentGreen && styles.navDividerGreen]} />
              </>
            )}

            {/* BOTÕES DE AÇÃO */}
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
                    onPress={() => {
                      setProfileMenuOpen((prev) => {
                        const next = !prev;
                        if (next) setA11yOpen(false);
                        return next;
                      });
                    }}
                    onHoverIn={() => setLoginBtnHovered(true)}
                    onHoverOut={() => setLoginBtnHovered(false)}
                    style={({ pressed }) => [
                      styles.profileTriggerBtn,
                      loginBtnHovered &&
                        !profileMenuOpen &&
                        (accentGreen
                          ? styles.profileTriggerHoveredGreen
                          : styles.profileTriggerHovered),
                      profileMenuOpen && styles.profileTriggerOpen,
                      pressed && !profileMenuOpen && styles.profileTriggerPressed,
                    ]}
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
                    <Text
                      style={[
                        styles.profilePillName,
                        accentGreen && !profileMenuOpen && styles.profilePillNameGreen,
                      ]}
                      numberOfLines={1}
                    >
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
                      <ChevronDown
                        size={15}
                        color={accentGreen && !profileMenuOpen ? theme.colors.white : theme.colors.dark}
                        strokeWidth={2.5}
                      />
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
                                outputRange: [reducedMotion ? 0 : -4, 0],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      {/* Grupo principal */}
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
                          onPress={() => {
                            setProfileMenuOpen(false);
                            setA11yOpen(true);
                          }}
                          onHoverIn={() => setHoveredDropdownItem('acessibilidade')}
                          onHoverOut={() => setHoveredDropdownItem(null)}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            hoveredDropdownItem === 'acessibilidade' && styles.dropdownItemHover,
                            pressed && styles.dropdownItemPress,
                          ]}
                        >
                          <Settings size={17} color={theme.colors.dark} strokeWidth={2.2} />
                          <Text style={styles.dropdownItemLabel}>
                            Configurações e Acessibilidade
                          </Text>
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
                  <CartoonButton
                    variant="white"
                    appearance="outline"
                    size="sm"
                    uppercase={false}
                    onPress={handleOpenLogin}
                  >
                    Login
                  </CartoonButton>

                  {/* Botão Cadastre-se */}
                  <CartoonButton
                    variant={accentGreen ? 'warning' : 'secondary'}
                    size="sm"
                    uppercase={false}
                    onPress={handleOpenRegister}
                  >
                    Cadastre-se
                  </CartoonButton>
                </>
              )
            )}

            {/* Menu Hambúrguer para Telas Pequenas */}
            {isMobile && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Abrir menu"
                onPress={abrirMobileMenu}
                style={({ pressed }) => [
                  styles.mobileMenuButton,
                  accentGreen && styles.mobileMenuButtonGreen,
                  pressed && styles.mobileMenuButtonPressed,
                ]}
              >
                <MenuIcon size={21} color="#1F1F1F" />
              </Pressable>
            )}
            </View>
          </View>
        </View>
      </View>

      {/* Drawer Lateral Deslizante (Mobile) */}
      <Modal
        visible={mobileDrawerMounted && mobileMenuOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={fecharMobileMenu}
      >
        <Animated.View
          style={[
            styles.mobileDrawerOverlay,
            { opacity: drawerAnim },
          ]}
        >
          <Pressable
            style={styles.mobileDrawerBackdrop}
            onPress={fecharMobileMenu}
            accessibilityRole="button"
            accessibilityLabel="Fechar menu lateral"
          />

          <Animated.View
            style={[
              styles.mobileDrawerPanel,
              {
                width: drawerWidth,
                transform: [
                  {
                    translateX: drawerAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [drawerWidth + 24, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {/* Cabeçalho fixo do drawer */}
            <View style={styles.mobileDrawerHeader}>
              <UnbookLogo width={126} showBadge={false} />
              <Pressable
                onPress={fecharMobileMenu}
                accessibilityRole="button"
                accessibilityLabel="Fechar menu"
                style={({ pressed }) => [
                  styles.mobileCloseBtn,
                  pressed && styles.mobileMenuButtonPressed,
                ]}
              >
                <CloseIcon size={20} />
              </Pressable>
            </View>

            {/* Corpo lateral em 2 níveis: lista principal ↔ subpainel */}
            <View style={styles.mobileDrawerViewport}>
              {(() => {
                const mobileNavItems = [
                  {
                    tab: 'explorar' as AbaNav,
                    label: 'Explorar',
                    onOpen: handleOpenExplore,
                    renderIcon: (color: string) => <Compass size={20} color={color} strokeWidth={2.2} />,
                  },
                  {
                    tab: 'catalogo' as AbaNav,
                    label: 'Catálogo de Disciplinas',
                    onOpen: handleOpenCatalog,
                    renderIcon: (color: string) => <BookOpen size={20} color={color} strokeWidth={2.2} />,
                  },
                  {
                    tab: 'grade' as AbaNav,
                    label: 'Simulador de Grade',
                    onOpen: handleOpenGrade,
                    renderIcon: (color: string) => <CalendarDays size={20} color={color} strokeWidth={2.2} />,
                  },
                  {
                    tab: 'como-funciona' as AbaNav,
                    label: 'Como Funciona',
                    onOpen: handleOpenHowItWorks,
                    renderIcon: (color: string) => <HelpCircle size={20} color={color} strokeWidth={2.2} />,
                  },
                  {
                    tab: 'apoiar' as AbaNav,
                    label: 'Como Ajudar / Apoiar',
                    onOpen: handleOpenDonate,
                    renderIcon: (color: string) => <Heart size={20} color={color} strokeWidth={2.2} />,
                  },
                ];

                const subItem =
                  mobileSubPanelVisible && mobileSubPanelVisible !== 'a11y'
                    ? mobileNavItems.find((i) => i.tab === mobileSubPanelVisible) ?? null
                    : null;
                const subTheme = subItem ? TAB_THEMES[subItem.tab] : null;
                const subConfig = subItem ? NAV_TAB_SECTIONS[subItem.tab] : null;

                return (
                  <>
                    {/* Nível 1: abas principais */}
                    <Animated.View
                      pointerEvents={mobileSubPanel ? 'none' : 'auto'}
                      style={[
                        styles.mobileDrawerLevel,
                        {
                          transform: [
                            {
                              translateX: subPanelAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, -drawerWidth],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <ScrollView
                        style={styles.mobileDrawerScroll}
                        contentContainerStyle={styles.mobileDrawerScrollContent}
                        showsVerticalScrollIndicator={false}
                      >
                        <View style={styles.mobileLinksList}>
                          {mobileNavItems.map(({ tab, label, renderIcon }) => {
                            const themeTab = TAB_THEMES[tab];
                            const ativo = abaAtiva === tab;
                            return (
                              <Pressable
                                key={tab}
                                accessibilityRole="button"
                                style={({ pressed }) => [
                                  styles.mobileLinkItem,
                                  ativo && {
                                    backgroundColor: themeTab.bg,
                                    borderColor: theme.colors.dark,
                                  },
                                  pressed && styles.mobileLinkItemPressed,
                                ]}
                                onPress={() => abrirMobileSubPanel(tab)}
                              >
                                {renderIcon(ativo ? themeTab.icon : '#272725')}
                                <Text
                                  style={[
                                    styles.mobileLinkText,
                                    styles.mobileLinkTextFlex,
                                    ativo && { color: themeTab.text },
                                  ]}
                                >
                                  {label}
                                </Text>
                                <ChevronRight
                                  size={18}
                                  color={ativo ? themeTab.icon : '#4B5563'}
                                  strokeWidth={2.5}
                                />
                              </Pressable>
                            );
                          })}
                        </View>

                        <View style={styles.mobileA11ySection}>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => abrirMobileSubPanel('a11y')}
                            style={({ pressed }) => [
                              styles.mobileLinkItem,
                              pressed && styles.mobileLinkItemPressed,
                            ]}
                          >
                            <Settings size={20} color={theme.colors.dark} strokeWidth={2.2} />
                            <Text style={[styles.mobileLinkText, styles.mobileLinkTextFlex]}>
                              Configurações e Acessibilidade
                            </Text>
                            <ChevronRight size={18} color="#4B5563" strokeWidth={2.5} />
                          </Pressable>
                        </View>
                      </ScrollView>
                    </Animated.View>

                    {/* Nível 2: subpainel lateral deslizante */}
                    <Animated.View
                      pointerEvents={mobileSubPanel ? 'auto' : 'none'}
                      style={[
                        styles.mobileDrawerLevel,
                        {
                          transform: [
                            {
                              translateX: subPanelAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [drawerWidth, 0],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <View style={styles.mobileSubHeaderBar}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Voltar para o menu principal"
                          onPress={voltarMobileSubPanel}
                          style={({ pressed }) => [
                            styles.mobileBackBtn,
                            pressed && styles.mobileMenuButtonPressed,
                          ]}
                        >
                          <ArrowLeft size={16} color={theme.colors.dark} strokeWidth={2.6} />
                          <Text style={styles.mobileBackBtnTxt}>Voltar</Text>
                        </Pressable>

                        <View
                          style={[
                            styles.mobileSubTitlePill,
                            subTheme ? { backgroundColor: subTheme.bg } : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.mobileSubTitleTxt,
                              subTheme ? { color: subTheme.text } : null,
                            ]}
                            numberOfLines={1}
                          >
                            {mobileSubPanelVisible === 'a11y'
                              ? 'Acessibilidade'
                              : subItem?.label ?? ''}
                          </Text>
                        </View>
                      </View>

                      <ScrollView
                        style={styles.mobileDrawerScroll}
                        contentContainerStyle={styles.mobileDrawerScrollContent}
                        showsVerticalScrollIndicator={false}
                      >
                        {mobileSubPanelVisible === 'a11y' ? (
                          <View style={styles.mobileA11yBody}>
                            <AccessibilityControlsInline />
                          </View>
                        ) : subItem && subTheme && subConfig ? (
                          <View style={styles.mobileLinksList}>
                            <Pressable
                              accessibilityRole="button"
                              style={({ pressed }) => [
                                styles.mobileOpenPageBtn,
                                { backgroundColor: subTheme.bg },
                                pressed && styles.mobileLinkItemPressed,
                              ]}
                              onPress={() => {
                                setMobileSubPanel(null);
                                setMobileSubPanelVisible(null);
                                subItem.onOpen();
                              }}
                            >
                              {subItem.renderIcon(subTheme.icon)}
                              <Text
                                style={[
                                  styles.mobileOpenPageTxt,
                                  { color: subTheme.text },
                                ]}
                              >
                                Abrir página
                              </Text>
                              <ChevronRight size={18} color={subTheme.icon} strokeWidth={2.5} />
                            </Pressable>

                            {subConfig.items.map((item) => (
                              <Pressable
                                key={item.id}
                                accessibilityRole="button"
                                style={({ pressed }) => [
                                  styles.mobileSubItem,
                                  pressed && styles.mobileLinkItemPressed,
                                ]}
                                onPress={() => {
                                  setMobileSubPanel(null);
                                  setMobileSubPanelVisible(null);
                                  handleSelectSection(subItem.tab, item.id);
                                }}
                              >
                                <View
                                  style={[
                                    styles.mobileSubIconBox,
                                    { backgroundColor: subTheme.bg },
                                  ]}
                                >
                                  {renderSectionIcon(item.icon, subTheme.icon)}
                                </View>
                                <Text style={styles.mobileSubLabel}>{item.label}</Text>
                                <ChevronRight size={16} color="#9CA3AF" strokeWidth={2.4} />
                              </Pressable>
                            ))}
                          </View>
                        ) : null}
                      </ScrollView>
                    </Animated.View>
                  </>
                );
              })()}
            </View>

            {/* Rodapé fixo do drawer com autenticação */}
            <View style={styles.mobileDrawerFooter}>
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
                  <View
                    style={[
                      styles.mobileProfileActions,
                      drawerWidth < 340 && styles.mobileAuthStack,
                    ]}
                  >
                    <CartoonButton
                      variant="secondary"
                      size="sm"
                      height={44}
                      fullWidth={drawerWidth < 340}
                      uppercase={false}
                      style={drawerWidth >= 340 ? styles.mobileProfileBtnFlex : undefined}
                      onPress={handleOpenProfile}
                    >
                      Meu Perfil
                    </CartoonButton>
                    <CartoonButton
                      variant="danger"
                      appearance="outline"
                      size="sm"
                      height={44}
                      fullWidth={drawerWidth < 340}
                      uppercase={false}
                      leftIcon={<LogOut size={15} color="#DC2626" strokeWidth={2.4} />}
                      style={drawerWidth >= 340 ? styles.mobileProfileBtnFlex : undefined}
                      onPress={handleSignOut}
                    >
                      Sair
                    </CartoonButton>
                  </View>
                </View>
              ) : (
                <View
                  style={[
                    styles.mobileAuthRow,
                    drawerWidth < 340 && styles.mobileAuthStack,
                  ]}
                >
                  <CartoonButton
                    variant="white"
                    appearance="outline"
                    size="sm"
                    height={44}
                    fullWidth={drawerWidth < 340}
                    uppercase={false}
                    style={drawerWidth >= 340 ? styles.mobileProfileBtnFlex : undefined}
                    onPress={handleOpenLogin}
                  >
                    Login
                  </CartoonButton>

                  <CartoonButton
                    variant="secondary"
                    size="sm"
                    height={44}
                    fullWidth={drawerWidth < 340}
                    uppercase={false}
                    style={drawerWidth >= 340 ? styles.mobileProfileBtnFlex : undefined}
                    onPress={handleOpenRegister}
                  >
                    Cadastre-se
                  </CartoonButton>
                </View>
              )}
            </View>
          </Animated.View>
        </Animated.View>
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

            <CartoonButton
              variant="dark"
              size="md"
              fullWidth
              uppercase={false}
              onPress={() => setAuthModal(null)}
            >
              Entendido
            </CartoonButton>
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
          transitionProperty: 'background-color',
          transitionDuration: '220ms',
          transitionTimingFunction: curvaCss.saida,
          animationKeyframes: 'navSlideDown',
          animationDuration: '450ms',
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        } as any)
      : {}),
  },
  navWrapperGreen: {
    backgroundColor: theme.colors.secondary,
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
  navContainerMobile: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  navLeftSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  navRightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 16,
  },
  navSideSlotFlex: {
    flex: 1,
    flexBasis: 0,
  },
  navDivider: {
    width: 1.5,
    height: 24,
    backgroundColor: '#D1D5DB',
    borderRadius: 1,
  },
  navDividerGreen: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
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
    justifyContent: 'center',
    gap: 6,
    flexShrink: 0,
  },
  centerLinksCompact: {
    gap: 2,
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 6,
    zIndex: 1000,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color, border-color, transform',
          transitionDuration: '160ms',
          transitionTimingFunction: curvaCss.saida,
        } as any)
      : {}),
  },
  navTabDropdownWrap: {
    position: 'relative',
    zIndex: 1002,
  },
  navTabTriggerOpen: {
    backgroundColor: theme.colors.white,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    zIndex: 1003,
  },
  navTabDropdownCard: {
    position: 'absolute',
    top: '100%',
    left: 0,
    marginTop: -2,
    width: 212,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    padding: 5,
    gap: 2,
    zIndex: 1002,
  },
  navTabDropdownCardRight: {
    left: undefined,
    right: 0,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 0,
  },
  navSectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 8,
    paddingVertical: 6.5,
    borderRadius: 4,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color',
          transitionDuration: '140ms',
        } as object)
      : {}),
  },
  navSectionIconBox: {
    width: 26,
    height: 26,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  navSectionLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  mobileLinkTextFlex: {
    flex: 1,
  },
  mobileSubList: {
    paddingLeft: 18,
    paddingTop: 4,
    paddingBottom: 6,
    gap: 2,
  },
  mobileSubItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  mobileSubIconBox: {
    width: 32,
    height: 32,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  mobileSubLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.darkCharcoal,
  },
  mobileDrawerViewport: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  mobileDrawerLevel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
  },
  mobileSubHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FAF9F5',
  },
  mobileBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 10,
    backgroundColor: theme.colors.white,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  mobileBackBtnTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  mobileSubTitlePill: {
    flexShrink: 1,
    backgroundColor: '#EFECE4',
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mobileSubTitleTxt: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  mobileOpenPageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    marginBottom: 6,
  },
  mobileOpenPageTxt: {
    flex: 1,
    fontSize: 15,
    fontWeight: '900',
  },
  linkItemPressed: {
    transform: [{ scale: 0.97 }],
  },
  linkText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#272725',
    ...(Platform.OS === 'web'
      ? ({
          transitionProperty: 'color',
          transitionDuration: '160ms',
          transitionTimingFunction: curvaCss.saida,
        } as any)
      : {}),
  },
  mobileA11ySection: {
    borderTopWidth: 1.5,
    borderColor: '#E5E7EB',
    marginTop: 10,
    paddingTop: 10,
  },
  mobileA11yBody: {
    paddingTop: 4,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mobileMenuButton: {
    width: 42,
    height: 42,
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F6',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  mobileMenuButtonGreen: {
    backgroundColor: '#FFFFFF',
    borderColor: '#1F1F1F',
  },
  mobileMenuButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
  mobileModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  mobileDrawerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  mobileDrawerBackdrop: {
    flex: 1,
  },
  mobileDrawerPanel: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 2.5,
    borderLeftColor: theme.colors.dark,
    flexDirection: 'column',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '-8px 0px 0px rgba(31, 31, 31, 0.18)',
        } as object)
      : {}),
  },
  mobileDrawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
    backgroundColor: '#FAF9F5',
  },
  mobileDrawerScroll: {
    flex: 1,
  },
  mobileDrawerScrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  mobileDrawerFooter: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 20,
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FAF9F5',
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
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  mobileLinksList: {
    gap: 8,
    marginBottom: 8,
  },
  mobileLinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  mobileLinkItemPressed: {
    backgroundColor: '#F3F4F6',
  },
  mobileLinkText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  mobileAuthRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  mobileAuthStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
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
    gap: 9,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    width: 256,
    zIndex: 1000,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transitionProperty: 'background-color, border-color, transform',
          transitionDuration: '160ms',
          transitionTimingFunction: curvaCss.saida,
        } as object)
      : {}),
  },
  profileTriggerHovered: {
    backgroundColor: '#F3F4F6',
  },
  profileTriggerHoveredGreen: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  profileTriggerOpen: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.dark,
    borderBottomColor: theme.colors.white,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    zIndex: 1003,
  },
  profileTriggerPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.88,
  },
  profileTriggerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 1.5,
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
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: '#1F1F1F',
  },
  profilePillNameGreen: {
    color: theme.colors.white,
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
    marginTop: -2,
    width: 256,
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    padding: 8,
    zIndex: 1002,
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
  dropdownAvatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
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
    minWidth: 0,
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
