import type { ImageSourcePropType } from 'react-native';

export type GifStickerId =
  | 'byuntear'
  | 'dancing'
  | 'gato_palmas'
  | 'john_travolta'
  | 'nick_wilde'
  | 'spongebob';

export interface GifStickerItem {
  id: GifStickerId;
  rotulo: string;
  source: ImageSourcePropType;
}

export const GIF_STICKERS: GifStickerItem[] = [
  {
    id: 'nick_wilde',
    rotulo: 'Tranquilo',
    source: require('../../../assets/nick-wilde-zootopia.gif'),
  },
  {
    id: 'dancing',
    rotulo: 'Passei!',
    source: require('../../../assets/dancing.gif'),
  },
  {
    id: 'gato_palmas',
    rotulo: 'Palmas',
    source: require('../../../assets/gato-palmas.gif'),
  },
  {
    id: 'john_travolta',
    rotulo: 'Perdido',
    source: require('../../../assets/john-travolta.gif'),
  },
  {
    id: 'spongebob',
    rotulo: 'Surtando',
    source: require('../../../assets/spongebob-squarepants-spongebob.gif'),
  },
  {
    id: 'byuntear',
    rotulo: 'Drama',
    source: require('../../../assets/byuntear-meme.gif'),
  },
];

export function obterGifSticker(id?: string | null): GifStickerItem | null {
  if (!id) return null;
  const limpo = id.trim().toLowerCase();
  return GIF_STICKERS.find((item) => item.id === limpo) ?? null;
}
