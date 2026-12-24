import React from 'react';
import {
  ArrowLeftRight,
  Castle,
  Compass,
  Crown,
  Flame,
  GitFork,
  GraduationCap,
  Handshake,
  Layers,
  Lock,
  Maximize2,
  Pin,
  Scale,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
  Sword,
  Swords,
  Target,
  TrendingUp,
  Undo2,
  Zap,
} from 'lucide-react';
import type { LessonIcon } from '../types/curriculum';

interface PathIconProps {
  icon: LessonIcon;
  className?: string;
}

export const PathIcon: React.FC<PathIconProps> = ({ icon, className = 'w-6 h-6 text-white' }) => {
  switch (icon) {
    case 'king':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M11 2h2v2h2v2h-2v1.6c1.8-.4 4 .4 4.8 2.2.8 1.9.1 4.1-1.3 5.5L15 17H9l-1.5-1.7c-1.4-1.4-2.1-3.6-1.3-5.5C7 8 9.2 7.2 11 7.6V6H9V4h2V2zM7 18h10l1 2.5V22H6v-1.5L7 18z" />
        </svg>
      );
    case 'queen':
      return <Crown className={className} fill="currentColor" strokeWidth={1.6} />;
    case 'rook':
      return <Castle className={className} fill="currentColor" strokeWidth={1.4} />;
    case 'bishop':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <circle cx="12" cy="4" r="2" />
          <path d="M12 6.5c-3 2.2-4.5 5.2-4.5 8 0 1.9.9 3.3 2 4.2h5c1.1-.9 2-2.3 2-4.2 0-2.8-1.5-5.8-4.5-8zm1.5 5.5l-2 2-1-1 2-2 1 1zM7 19.5h10l1 2.5H6l1-2.5z" />
        </svg>
      );
    case 'knight':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M8 20v-1.8c.5-2.6 1.8-4.4 3.8-5.7-.9.5-2 .8-3.1.9-1.1.1-1.9-.6-1.9-1.7 0-.8.4-1.6 1.1-2.3 1-1.2 2.4-2.4 3.3-3.6L11.5 4l2 1.5c2.6.2 5 2 6 4.7.8 2.2.8 5.2.4 7.8v2H8zm-1.5.5h13V22h-13v-1.5z" />
        </svg>
      );
    case 'pawn':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <circle cx="12" cy="6.8" r="3.2" />
          <path d="M9.5 10.6c-1.2.8-1.5 2.4-.7 3.5.7.9 1.1 1.9.6 3.7h5.2c-.5-1.8-.1-2.8.6-3.7.8-1.1.5-2.7-.7-3.5-.8.4-1.6.6-2.5.6s-1.7-.2-2.5-.6zM6.5 19h11l1 3h-13l1-3z" />
        </svg>
      );
    case 'en-passant':
      return <ArrowLeftRight className={className} strokeWidth={2.2} />;
    case 'capture':
      return <Sword className={className} strokeWidth={2.2} />;
    case 'check':
      return <Zap className={className} fill="currentColor" strokeWidth={1.6} />;
    case 'shield':
      return <Shield className={className} fill="currentColor" strokeWidth={1.5} />;
    case 'checkmate':
      return <Flame className={className} fill="currentColor" strokeWidth={1.5} />;
    case 'castle':
      return <Castle className={className} strokeWidth={2} />;
    case 'scale':
      return <Scale className={className} strokeWidth={2} />;
    case 'retreat':
      return <Undo2 className={className} strokeWidth={2.2} />;
    case 'star':
      return <Star className={className} fill="currentColor" strokeWidth={1.5} />;
    case 'swords':
      return <Swords className={className} strokeWidth={2} />;
    case 'promote':
      return <TrendingUp className={className} strokeWidth={2.2} />;
    case 'draw':
      return <Handshake className={className} strokeWidth={2} />;
    case 'center':
      return <Target className={className} strokeWidth={2.2} />;
    case 'develop':
      return <Compass className={className} strokeWidth={2.1} />;
    case 'fork':
      return <GitFork className={className} strokeWidth={2.2} />;
    case 'pin':
      return <Pin className={className} strokeWidth={2.2} />;
    case 'skewer':
      return <Sword className={className} strokeWidth={2.2} />;
    case 'trap':
      return <Lock className={className} strokeWidth={2.1} />;
    case 'discovery':
      return <Sparkles className={className} strokeWidth={2.1} />;
    case 'strategy':
      return <Layers className={className} strokeWidth={2.1} />;
    case 'endgame':
      return <Target className={className} strokeWidth={2.1} />;
    case 'defense':
      return <ShieldAlert className={className} strokeWidth={2.1} />;
    case 'sacrifice':
      return <Flame className={className} strokeWidth={2.1} />;
    case 'trade':
      return <ArrowLeftRight className={className} strokeWidth={2.2} />;
    case 'tempo':
      return <Zap className={className} strokeWidth={2.2} />;
    case 'battery':
      return <Layers className={className} fill="currentColor" strokeWidth={1.5} />;
    case 'space':
      return <Maximize2 className={className} strokeWidth={2.1} />;
    case 'graduation':
      return <GraduationCap className={className} fill="currentColor" strokeWidth={1.4} />;
    default:
      return <Star className={className} fill="currentColor" strokeWidth={1.5} />;
  }
};
