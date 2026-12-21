import React from 'react';
import {
  Angry,
  Award,
  Brain,
  Coffee,
  Flame,
  Frown,
  Laugh,
  Meh,
  Smile,
  Sparkles,
} from 'lucide-react-native';
import { theme } from '../constants/theme';

export interface VibeMeta {
  emoji: string;
  badge: string;
  bg: string;
  rot: string;
}

export const VIBES_TURMA: VibeMeta[] = [
  { emoji: '😠', badge: 'TENSO', bg: '#FCA5A5', rot: '-8deg' },
  { emoji: '🫠', badge: 'DESAFIADOR', bg: '#FDBA74', rot: '6deg' },
  { emoji: '🥱', badge: 'SONO', bg: '#FEF08A', rot: '-6deg' },
  { emoji: '🤔', badge: 'COMPLEXO', bg: '#FDE68A', rot: '8deg' },
  { emoji: '🙂', badge: 'TRANQUILO', bg: '#A7F3D0', rot: '-5deg' },
  { emoji: '😎', badge: 'DIDÁTICA TOP', bg: '#93C5FD', rot: '7deg' },
];

export function VibeIcon({
  vibe,
  size = 28,
  color = theme.colors.dark,
}: {
  vibe: string;
  size?: number;
  color?: string;
}) {
  switch (vibe) {
    case '😠':
    case '😡':
    case 'TENSO':
      return <Angry size={size} color={color} strokeWidth={2.2} />;
    case '🫠':
    case 'DESAFIADOR':
      return <Flame size={size} color={color} strokeWidth={2.2} />;
    case '🥱':
    case 'SONO':
      return <Coffee size={size} color={color} strokeWidth={2.2} />;
    case '🤔':
    case '🧐':
    case '🤯':
    case 'COMPLEXO':
      return <Brain size={size} color={color} strokeWidth={2.2} />;
    case '🙂':
    case 'TRANQUILO':
      return <Smile size={size} color={color} strokeWidth={2.2} />;
    case '😎':
    case 'DIDÁTICA TOP':
      return <Award size={size} color={color} strokeWidth={2.2} />;
    case 'frown':
      return <Frown size={size} color={color} strokeWidth={2.2} />;
    case 'meh':
      return <Meh size={size} color={color} strokeWidth={2.2} />;
    case 'laugh':
      return <Laugh size={size} color={color} strokeWidth={2.2} />;
    default:
      return <Sparkles size={size} color={color} strokeWidth={2.2} />;
  }
}
