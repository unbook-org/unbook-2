import React, { useState } from 'react';
import {
  ActivityIndicator,
  DimensionValue,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import {
  BUTTON_GEOMETRY,
  BUTTON_SIZES,
  BUTTON_TONES,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../constants/buttons';
import { curvaCss, duracao, transicaoCss } from '../constants/motion';
import { theme } from '../constants/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { ShineSweep } from './ShineSweep';

export type { ButtonAppearance, ButtonSize, ButtonVariant };

export interface CartoonButtonProps {
  children?: React.ReactNode;
  label?: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  appearance?: ButtonAppearance;
  size?: ButtonSize;
  width?: DimensionValue;
  height?: number;
  minWidth?: number;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Alias retrocompatível para `leftIcon`. */
  icon?: React.ReactNode;
  iconOnly?: boolean;
  showSlideArrow?: boolean;
  uppercase?: boolean;
  loading?: boolean;
  disabled?: boolean;
  shine?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export function CartoonButton({
  children,
  label,
  onPress,
  variant = 'primary',
  appearance = 'solid',
  size = 'md',
  width,
  height,
  minWidth,
  fullWidth = false,
  leftIcon,
  rightIcon,
  icon,
  iconOnly = false,
  showSlideArrow = false,
  uppercase = true,
  loading = false,
  disabled = false,
  shine = true,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: CartoonButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const reducedMotion = useReducedMotion();

  const interativo = !disabled && !loading;
  const tone = BUTTON_TONES[variant] ?? BUTTON_TONES.primary;
  const sizeToken = BUTTON_SIZES[size] ?? BUTTON_SIZES.md;

  const isGhost = appearance === 'ghost';
  const isSoft = appearance === 'soft';
  const isOutline = appearance === 'outline';

  const resolvedBackground = (() => {
    if (isGhost) {
      return isHovered && interativo ? tone.ghostHoverBg : 'transparent';
    }
    if (isSoft) {
      return isHovered && interativo ? tone.softBgHover : tone.softBg;
    }
    if (isOutline) {
      return isHovered && interativo ? tone.ghostHoverBg : theme.colors.white;
    }
    return isHovered && interativo ? tone.bgHover : tone.bg;
  })();

  const resolvedBorderColor = (() => {
    if (isGhost) return 'transparent';
    if (isOutline) return tone.outlineBorder;
    return BUTTON_GEOMETRY.shadowColor;
  })();

  const resolvedTextColor = (() => {
    if (isGhost) return tone.ghostText;
    if (isSoft) return tone.softText;
    if (isOutline) return tone.outlineText;
    return tone.textOnSolid;
  })();

  const resolvedShineVariant = (() => {
    if (isOutline) return 'dark' as const;
    if (isSoft) return variant === 'warning' ? 'warning' : 'dark';
    return tone.shineMode;
  })();

  const restShadow = isGhost || disabled
    ? null
    : isSoft
      ? BUTTON_GEOMETRY.softShadowRest
      : BUTTON_GEOMETRY.shadowRest;

  const hoverShadow = isGhost || !interativo
    ? null
    : isSoft
      ? BUTTON_GEOMETRY.softShadowHover
      : BUTTON_GEOMETRY.shadowHover;

  const pressedShadow = isGhost || !interativo ? null : BUTTON_GEOMETRY.shadowPressed;

  const resolvedHeight = height ?? sizeToken.height;
  const resolvedWidth: DimensionValue | undefined = iconOnly
    ? resolvedHeight
    : fullWidth
      ? '100%'
      : width;

  const resolvedLeftIcon = leftIcon ?? icon;
  const content = children ?? label;
  const allowShine = shine && !isGhost && interativo;
  const btnMode = isGhost ? 'ghost' : isSoft ? 'soft' : 'tactile';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (typeof content === 'string' ? content : undefined)}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={interativo ? onPress : undefined}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      {...(Platform.OS === 'web' ? ({ dataSet: { unbookBtn: btnMode } } as object) : {})}
      style={({ pressed }) => {
        const useHoverState = isHovered && interativo && !pressed;
        const usePressedState = pressed && interativo;
        const activeShadow = usePressedState
          ? pressedShadow
          : useHoverState
            ? hoverShadow
            : restShadow;

        return [
          styles.baseButton,
          {
            backgroundColor: resolvedBackground,
            borderColor: resolvedBorderColor,
            borderWidth: isGhost ? 0 : BUTTON_GEOMETRY.borderWidth,
            borderRadius: BUTTON_GEOMETRY.borderRadius,
            minHeight: resolvedHeight,
            height: height !== undefined || iconOnly ? resolvedHeight : undefined,
            width: resolvedWidth,
            minWidth,
            paddingHorizontal: iconOnly ? 0 : sizeToken.paddingHorizontal,
            paddingVertical: iconOnly ? 0 : 6,
            opacity: disabled ? 0.5 : loading ? 0.85 : 1,
          },
          activeShadow && {
            shadowColor: BUTTON_GEOMETRY.shadowColor,
            shadowOffset: { width: activeShadow.x, height: activeShadow.y },
            shadowOpacity: 1,
            shadowRadius: 0,
            elevation: Math.max(activeShadow.x, 1),
            ...(Platform.OS === 'web'
              ? ({
                  boxShadow: `${activeShadow.x}px ${activeShadow.y}px 0px ${BUTTON_GEOMETRY.shadowColor}`,
                } as object)
              : {}),
          },
          Platform.OS === 'web' &&
            ({
              cursor: interativo ? 'pointer' : disabled ? 'not-allowed' : 'wait',
              userSelect: 'none',
              transition: usePressedState
                ? 'none'
                : transicaoCss(
                    ['transform', 'box-shadow', 'background-color', 'border-color'],
                    160,
                    'saida',
                  ),
            } as object),
          !reducedMotion &&
            useHoverState &&
            !isGhost &&
            (Platform.OS === 'web'
              ? ({
                  transform: `translateY(${BUTTON_GEOMETRY.hoverLiftY}px)`,
                } as object)
              : {
                  transform: [{ translateY: BUTTON_GEOMETRY.hoverLiftY }],
                }),
          usePressedState &&
            (isGhost
              ? {
                  opacity: 0.85,
                  transform: [{ scale: reducedMotion ? 1 : 0.97 }],
                }
              : Platform.OS === 'web'
                ? ({
                    transform: reducedMotion
                      ? 'none'
                      : `translate(${BUTTON_GEOMETRY.pressTranslate.x}px, ${BUTTON_GEOMETRY.pressTranslate.y}px)`,
                  } as object)
                : {
                    transform: reducedMotion
                      ? undefined
                      : [
                          { translateX: BUTTON_GEOMETRY.pressTranslateNative.x },
                          { translateY: BUTTON_GEOMETRY.pressTranslateNative.y },
                        ],
                  }),
          style,
        ];
      }}
    >
      {allowShine && <ShineSweep hovered={isHovered} variant={resolvedShineVariant} />}

      <View style={[styles.contentRow, { gap: sizeToken.gap }]}>
        {loading ? (
          <ActivityIndicator size="small" color={resolvedTextColor} />
        ) : (
          resolvedLeftIcon && <View style={styles.iconContainer}>{resolvedLeftIcon}</View>
        )}

        {!iconOnly && content !== undefined && content !== null ? (
          typeof content === 'string' || typeof content === 'number' ? (
            <Text
              numberOfLines={1}
              style={[
                styles.baseText,
                {
                  color: resolvedTextColor,
                  fontSize: sizeToken.fontSize,
                  textTransform: uppercase ? 'uppercase' : 'none',
                },
                textStyle,
              ]}
            >
              {content}
            </Text>
          ) : (
            content
          )
        ) : null}

        {!loading && !iconOnly && (
          rightIcon ? (
            <View style={styles.iconContainer}>{rightIcon}</View>
          ) : showSlideArrow ? (
            <View
              style={[
                styles.slideArrowWrap,
                !reducedMotion && isHovered && interativo && styles.slideArrowHovered,
              ]}
            >
              <ArrowRight size={sizeToken.iconSize} color={resolvedTextColor} strokeWidth={2.6} />
            </View>
          ) : null
        )}
      </View>
    </Pressable>
  );
}

export { CartoonButton as UnbookButton };

const styles = StyleSheet.create({
  baseButton: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  baseText: {
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  slideArrowWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
          transitionProperty: 'transform',
          transitionDuration: `${duracao.rapida}ms`,
          transitionTimingFunction: curvaCss.saida,
        } as object)
      : {}),
  },
  slideArrowHovered: {
    ...(Platform.OS === 'web'
      ? ({
          transform: 'translateX(3px)',
        } as object)
      : {
          transform: [{ translateX: 3 }],
        }),
  },
});
