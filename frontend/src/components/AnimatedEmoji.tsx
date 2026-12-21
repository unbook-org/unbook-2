import React from 'react';
import { Image, Platform, Text, View } from 'react-native';

const EMOJI_CODEPOINTS: Record<string, string> = {
  '😠': '1f620',
  '😡': '1f621',
  '🫠': '1fae0',
  '🥱': '1f971',
  '🤔': '1f914',
  '🙂': '1f642',
  '😎': '1f60e',
};

interface AnimatedEmojiProps {
  emoji: string;
  size?: number;
}

export function AnimatedEmoji({ emoji, size = 48 }: AnimatedEmojiProps) {
  const codepoint = EMOJI_CODEPOINTS[emoji];

  if (!codepoint) {
    return <Text style={{ fontSize: size * 0.85, lineHeight: size }}>{emoji}</Text>;
  }

  const webpUrl = `https://fonts.gstatic.com/s/e/notoemoji/latest/${codepoint}/512.webp`;
  const gifUrl = `https://fonts.gstatic.com/s/e/notoemoji/latest/${codepoint}/512.gif`;

  if (Platform.OS === 'web') {
    return (
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <picture style={{ display: 'flex', width: size, height: size }}>
          <source srcSet={webpUrl} type="image/webp" />
          <img
            src={gifUrl}
            alt={emoji}
            width={size}
            height={size}
            style={{
              width: size,
              height: size,
              objectFit: 'contain',
              display: 'block',
            }}
          />
        </picture>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: gifUrl }}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel={emoji}
    />
  );
}
