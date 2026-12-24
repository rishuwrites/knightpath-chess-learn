import React from 'react';

export type CoachMood = 'neutral' | 'happy' | 'thinking' | 'celebrate' | 'oops';

interface CoachAvatarProps {
  mood?: CoachMood;
  size?: number;
  className?: string;
}

/**
 * Original friendly Coach Alex avatar rendered cleanly as inline SVG.
 */
export const CoachAvatar: React.FC<CoachAvatarProps> = ({
  mood = 'neutral',
  size = 64,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`shrink-0 select-none ${className}`}
      aria-label="Coach Alex"
    >
      <defs>
        <clipPath id="coachClip">
          <rect x="0" y="0" width="80" height="80" rx="16" />
        </clipPath>
      </defs>
      <g clipPath="url(#coachClip)">
        {/* Subtle warm background */}
        <rect
          width="80"
          height="80"
          rx="16"
          fill={
            mood === 'celebrate'
              ? '#3f5a2c'
              : mood === 'oops'
              ? '#5a322d'
              : '#363c44'
          }
        />
        {/* Shoulders / collar */}
        <path d="M10 80c2-15 15-22 30-22s28 7 30 22H10z" fill="#2d4c5c" />
        <path d="M31 58l9 14 9-14H31z" fill="#e8eef2" />
        <path d="M31 58l-4 6 9 6-5-12zm18 0l4 6-9 6 5-12z" fill="#3f6a7d" />
        {/* Neck */}
        <rect x="33" y="48" width="14" height="14" rx="5" fill="#eab996" />
        {/* Ears */}
        <circle cx="20" cy="36" r="5" fill="#eab996" />
        <circle cx="60" cy="36" r="5" fill="#eab996" />
        {/* Head */}
        <rect x="21" y="15" width="38" height="40" rx="18" fill="#f3c6a5" />
        {/* Hair */}
        <path
          d="M20 31c0-13 8-21 20-21s20 8 20 21c-2-8-6-12-11-12-4 0-5 2-9 2s-7-2-10-2c-5 0-8 4-10 12z"
          fill="#5c3d28"
        />
        {/* Beard / subtle stubble */}
        <path
          d="M22 41c1 10 8 15 18 15s17-5 18-15c-2 4-5 6-10 6h-16c-5 0-8-2-10-6z"
          fill="#5c3d28"
          opacity="0.88"
        />
        {/* Eyebrows */}
        {mood === 'thinking' ? (
          <>
            <path d="M27 29q5-2 9 0" stroke="#472d1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M44 28q5-4 9 0" stroke="#472d1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        ) : mood === 'oops' ? (
          <>
            <path d="M27 30q5-3 9 1" stroke="#472d1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M44 31q5-4 9-1" stroke="#472d1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M27 29q5-3 9-1" stroke="#472d1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M44 28q5-2 9 1" stroke="#472d1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        )}
        {/* Glasses */}
        <rect x="25.5" y="31.5" width="12.5" height="9" rx="3" fill="rgba(255,255,255,0.22)" stroke="#232220" strokeWidth="2" />
        <rect x="42" y="31.5" width="12.5" height="9" rx="3" fill="rgba(255,255,255,0.22)" stroke="#232220" strokeWidth="2" />
        <line x1="38" y1="35" x2="42" y2="35" stroke="#232220" strokeWidth="2" />
        {/* Eyes */}
        <circle cx="31.8" cy="36" r="1.9" fill="#232220" />
        <circle cx="48.2" cy="36" r="1.9" fill="#232220" />
        <circle cx="32.4" cy="35.3" r="0.6" fill="#ffffff" />
        <circle cx="48.8" cy="35.3" r="0.6" fill="#ffffff" />
        {/* Nose */}
        <path d="M40 37v5q-2 1-3 0" stroke="#cf9a78" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {/* Mouth */}
        {mood === 'happy' || mood === 'celebrate' ? (
          <path d="M33 46.5q7 6 14 0z" fill="#ffffff" stroke="#472d1b" strokeWidth="1.3" strokeLinejoin="round" />
        ) : mood === 'oops' ? (
          <ellipse cx="40" cy="48.5" rx="3.2" ry="2.2" fill="#2c1c12" />
        ) : mood === 'thinking' ? (
          <path d="M35 48h9" stroke="#2c1c12" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path d="M34 46.8q6 4.2 12 0" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        )}
        {/* Celebrate sparkles */}
        {mood === 'celebrate' && (
          <>
            <path d="M12 18l1.6 3.5 3.4 1.5-3.4 1.5L12 28l-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#facc15" />
            <path d="M68 15l1.2 2.6 2.8 1.2-2.8 1.2-1.2 2.6-1.2-2.6-2.8-1.2 2.8-1.2z" fill="#81b64c" />
          </>
        )}
      </g>
    </svg>
  );
};
