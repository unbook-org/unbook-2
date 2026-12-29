import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Check, SmilePlus, X } from 'lucide-react-native';
import { theme } from '../../../constants/theme';
import { sombra } from '../../materia/estilos';
import { GIF_STICKERS, obterGifSticker } from '../gifStickers';

interface BotaoGifToggleProps {
  selecionado: string | null;
  aberto: boolean;
  onToggle: () => void;
  compacto?: boolean;
}

export function BotaoGifToggle({
  selecionado,
  aberto,
  onToggle,
  compacto = false,
}: BotaoGifToggleProps) {
  const ativo = Boolean(obterGifSticker(selecionado)) || aberto;

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={aberto ? 'Fechar seletor de GIFs' : 'Abrir seletor de GIFs'}
      style={({ pressed }) => [
        styles.toggleBtn,
        compacto && styles.toggleBtnCompacto,
        ativo && styles.toggleBtnAtivo,
        pressed && styles.pressed,
      ]}
    >
      <SmilePlus
        size={compacto ? 14 : 15}
        color={theme.colors.dark}
        strokeWidth={2.4}
      />
      <Text style={[styles.toggleTxt, compacto && styles.toggleTxtCompacto]}>
        GIF
      </Text>
    </Pressable>
  );
}

interface BandejaGifPickerProps {
  selecionado: string | null;
  onSelect: (gifId: string | null) => void;
  onFechar: () => void;
  compacto?: boolean;
}

export function BandejaGifPicker({
  selecionado,
  onSelect,
  onFechar,
  compacto = false,
}: BandejaGifPickerProps) {
  const { width } = useWindowDimensions();
  const colunas = width >= 900 ? 6 : width >= 540 ? 3 : 2;

  return (
    <View style={[styles.trayBox, compacto && styles.trayBoxCompacto]}>
      <View style={styles.trayHeader}>
        <Text style={styles.trayTitle}>Escolha uma reação em GIF</Text>
        <Pressable
          onPress={onFechar}
          accessibilityRole="button"
          accessibilityLabel="Fechar bandeja de GIFs"
          style={({ pressed }) => [styles.trayCloseBtn, pressed && styles.pressed]}
        >
          <X size={13} color={theme.colors.dark} strokeWidth={2.6} />
        </Pressable>
      </View>

      <View
        style={[
          styles.trayGrid,
          Platform.OS === 'web'
            ? ({
                display: 'grid',
                gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`,
                gap: '8px',
              } as object)
            : null,
        ]}
      >
        {GIF_STICKERS.map((gif) => {
          const isSel = selecionado === gif.id;
          return (
            <Pressable
              key={gif.id}
              onPress={() => {
                onSelect(isSel ? null : gif.id);
                onFechar();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Selecionar figurinha ${gif.rotulo}`}
              style={({ pressed }) => [
                styles.thumbCard,
                Platform.OS !== 'web' && styles.thumbCardNative,
                isSel && styles.thumbCardSel,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.thumbImgWrap}>
                <Image
                  source={gif.source}
                  style={compacto ? styles.thumbImgCompacto : styles.thumbImg}
                  resizeMode="cover"
                />
                {isSel ? (
                  <View style={styles.thumbCheck}>
                    <Check size={11} color={theme.colors.white} strokeWidth={3} />
                  </View>
                ) : null}
              </View>
              <Text style={styles.thumbLabel} numberOfLines={1}>
                {gif.rotulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

interface PreviewGifSelecionadoProps {
  gifId: string | null;
  onRemover: () => void;
  compacto?: boolean;
}

export function PreviewGifSelecionado({
  gifId,
  onRemover,
  compacto = false,
}: PreviewGifSelecionadoProps) {
  const gif = obterGifSticker(gifId);
  if (!gif) return null;

  return (
    <View style={[styles.previewWrap, compacto && styles.previewWrapCompacto]}>
      <Image
        source={gif.source}
        style={compacto ? styles.previewImgCompacto : styles.previewImg}
        resizeMode="cover"
      />
      <View style={styles.previewFooter}>
        <Text style={styles.previewLabel} numberOfLines={1}>
          GIF • {gif.rotulo}
        </Text>
      </View>
      <Pressable
        onPress={onRemover}
        accessibilityRole="button"
        accessibilityLabel={`Remover GIF ${gif.rotulo}`}
        style={({ pressed }) => [styles.previewRemoveBtn, pressed && styles.pressed]}
      >
        <X size={12} color={theme.colors.white} strokeWidth={2.8} />
      </Pressable>
    </View>
  );
}

export function GifStickerExibicao({
  gifId,
  compacto = false,
}: {
  gifId?: string | null;
  compacto?: boolean;
}) {
  const gif = obterGifSticker(gifId);
  if (!gif) return null;

  return (
    <View style={[styles.displayCard, compacto && styles.displayCardCompacto]}>
      <Image
        source={gif.source}
        style={compacto ? styles.displayImgCompacto : styles.displayImg}
        resizeMode="cover"
      />
      <View style={styles.displayBadge}>
        <Text style={styles.displayBadgeTxt}>GIF • {gif.rotulo.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 1.8,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs + 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'background-color 0.14s ease, transform 0.14s ease' } as object)
      : {}),
  },
  toggleBtnCompacto: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  toggleBtnAtivo: {
    backgroundColor: theme.colors.warning,
  },
  toggleTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.4,
  },
  toggleTxtCompacto: {
    fontSize: 11,
  },
  trayBox: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    padding: 10,
    gap: 8,
    ...sombra(3),
  },
  trayBoxCompacto: {
    padding: 8,
  },
  trayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  trayTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.text.secondary,
  },
  trayCloseBtn: {
    width: 24,
    height: 24,
    borderRadius: theme.borderRadius.xs,
    borderWidth: 1.5,
    borderColor: theme.colors.dark,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  trayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  thumbCard: {
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs + 2,
    overflow: 'hidden',
    backgroundColor: theme.colors.white,
    ...(Platform.OS === 'web'
      ? ({ cursor: 'pointer', transition: 'transform 0.14s ease, border-color 0.14s ease' } as object)
      : {}),
  },
  thumbCardNative: {
    width: '30%',
    minWidth: 90,
  },
  thumbCardSel: {
    borderColor: theme.colors.primary,
    ...sombra(2),
  },
  thumbImgWrap: {
    position: 'relative',
  },
  thumbImg: {
    width: '100%',
    height: 68,
  },
  thumbImgCompacto: {
    width: '100%',
    height: 54,
  },
  thumbCheck: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.dark,
    textAlign: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
    backgroundColor: theme.colors.white,
  },
  previewWrap: {
    position: 'relative',
    alignSelf: 'flex-start',
    width: 156,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.xs + 2,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface.cardWarm,
    ...sombra(2),
  },
  previewWrapCompacto: {
    width: 126,
  },
  previewImg: {
    width: '100%',
    height: 98,
  },
  previewImgCompacto: {
    width: '100%',
    height: 78,
  },
  previewFooter: {
    backgroundColor: theme.colors.dark,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  previewLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.warning,
    letterSpacing: 0.4,
  },
  previewRemoveBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.dark,
    borderWidth: 1.5,
    borderColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
  },
  displayCard: {
    alignSelf: 'flex-start',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface.cardWarm,
    width: 196,
    marginTop: 6,
    ...sombra(2),
  },
  displayCardCompacto: {
    width: 164,
  },
  displayImg: {
    width: '100%',
    height: 128,
  },
  displayImgCompacto: {
    width: '100%',
    height: 108,
  },
  displayBadge: {
    backgroundColor: theme.colors.dark,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  displayBadgeTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: theme.colors.warning,
    letterSpacing: 0.6,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
});
