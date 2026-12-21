import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, Pattern, Circle, Rect } from 'react-native-svg';

interface CtaGradeSectionProps {
  onPressStartBuilding: () => void;
  onPressExploreCatalog: () => void;
}

export function CtaGradeSection({
  onPressStartBuilding,
}: CtaGradeSectionProps) {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.container}>
        <View style={[styles.mintBanner, isMobile && styles.mintBannerMobile]}>
          {/* Textura sutil de pontos geométricos no fundo do banner */}
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
            <Defs>
              <Pattern
                id="cta-mint-dots"
                width="22"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <Circle cx="11" cy="11" r="1.2" fill="rgba(15, 53, 40, 0.10)" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#cta-mint-dots)" />
          </Svg>

          <Text style={[styles.bannerTitle, isMobile && styles.bannerTitleMobile]}>
            Pronto para organizar sua grade{'\n'}semestral com o UnBook?
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={onPressStartBuilding}
            style={styles.bannerBtn}
          >
            <Text style={styles.bannerBtnText}>MONTAR MINHA GRADE</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    paddingVertical: 64,
    borderBottomWidth: 2,
    borderBottomColor: '#1F1F1F',
  },
  container: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  mintBanner: {
    backgroundColor: '#DCF5E7',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 14,
    paddingVertical: 42,
    paddingHorizontal: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: '5px 5px 0px #1F1F1F' } as any) : {}),
  },
  mintBannerMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingVertical: 30,
    paddingHorizontal: 24,
  },
  bannerTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: '#0F3528',
    lineHeight: 37,
    letterSpacing: -0.7,
    zIndex: 2,
  },
  bannerTitleMobile: {
    fontSize: 23,
    lineHeight: 29,
  },
  bannerBtn: {
    backgroundColor: '#0F3528',
    borderWidth: 2,
    borderColor: '#1F1F1F',
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 26,
    zIndex: 2,
    shadowColor: '#1F1F1F',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '3px 3px 0px #1F1F1F',
          cursor: 'pointer',
        } as any)
      : {}),
  },
  bannerBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.7,
  },
});
