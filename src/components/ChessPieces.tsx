import React from 'react';
import type { PieceCode } from '../types/curriculum';

interface PieceProps {
  piece: PieceCode;
  className?: string;
}

/**
 * Original high-contrast Neo-inspired vector chess pieces (zero external image dependencies).
 */
export const ChessPiece: React.FC<PieceProps> = ({ piece, className = 'w-full h-full' }) => {
  const isWhite = piece[0] === 'w';
  const type = piece[1];
  const fill = isWhite ? '#f8f8f5' : '#2a2826';
  const stroke = isWhite ? '#32302d' : '#11100f';
  const accent = isWhite ? '#dcdcd4' : '#524f4a';

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
    >
      {type === 'K' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 5v6M19.5 7.6h6" stroke={stroke} strokeWidth="2.4" fill="none" />
          <path d="M22.5 11.5c-2.2 0-3.4 1.6-3.4 3.4 0 1.4.8 2.6 1.7 3.2-2.6-1.4-6.4-2.1-9.3-.1-2.8 1.9-3.1 6-1.4 9.1 1.4 2.5 3.6 4.4 4.2 6.8h16.4c.6-2.4 2.8-4.3 4.2-6.8 1.7-3.1 1.4-7.2-1.4-9.1-2.9-2-6.7-1.3-9.3.1.9-.6 1.7-1.8 1.7-3.2 0-1.8-1.2-3.4-3.4-3.4z" />
          <path d="M12.5 33.9h20v4.1a2 2 0 0 1-2 2h-16a2 2 0 0 1-2-2v-4.1z" fill={accent} />
          <path d="M13 33.9c3.2-1.8 15.8-1.8 19 0" fill="none" stroke={stroke} strokeWidth="1.6" />
          <path d="M13.5 37h18" fill="none" stroke={isWhite ? '#7c7a74' : '#6c6862'} strokeWidth="1.3" />
          <path d="M22.5 18.2v12" fill="none" stroke={isWhite ? '#c9c7bf' : '#4a4742'} strokeWidth="1.4" />
        </g>
      )}
      {type === 'Q' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9.5 29L6.5 14l8 9 8-13 8 13 8-9-3 15H9.5z" />
          <path d="M10.5 29h24l-1.3 4.8H11.8L10.5 29z" fill={accent} />
          <path d="M11 33.8h23v4a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-4z" />
          <circle cx="6.2" cy="12" r="2.1" />
          <circle cx="14.2" cy="9.2" r="2.1" />
          <circle cx="22.5" cy="7.6" r="2.3" />
          <circle cx="30.8" cy="9.2" r="2.1" />
          <circle cx="38.8" cy="12" r="2.1" />
          <path d="M12.5 36.7h20" fill="none" stroke={isWhite ? '#7c7a74' : '#6c6862'} strokeWidth="1.3" />
        </g>
      )}
      {type === 'R' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 9h5v4.2h4V9h5v4.2h4V9h5v6.5L30.8 18v12l3.4 3.8v4.2a2 2 0 0 1-2 2H12.8a2 2 0 0 1-2-2v-4.2L14.2 30V18L11 15.5V9z" />
          <path d="M14.2 18h16.6M14.2 30h16.6" fill="none" stroke={stroke} strokeWidth="1.5" />
          <path d="M10.8 34h23.4v4a2 2 0 0 1-2 2H12.8a2 2 0 0 1-2-2v-4z" fill={accent} />
          <path d="M12.5 37h20" fill="none" stroke={isWhite ? '#7c7a74' : '#6c6862'} strokeWidth="1.3" />
        </g>
      )}
      {type === 'B' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="7.4" r="2.3" />
          <path d="M22.5 9.8c-5.4 3.8-8.2 9.4-8.2 14.5 0 3.7 1.8 6.4 3.8 8.2h8.8c2-1.8 3.8-4.5 3.8-8.2 0-5.1-2.8-10.7-8.2-14.5z" />
          <path d="M18.2 17.6l6.2 6.2M22.5 16v7" fill="none" stroke={isWhite ? '#32302d' : '#a8a49c'} strokeWidth="1.9" />
          <path d="M14.5 32.5h16l1.5 3.2H13l1.5-3.2z" fill={accent} />
          <path d="M11 35.7h23v2.3a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-2.3z" />
        </g>
      )}
      {type === 'N' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 34c1-5.5 3.5-8.5 7.5-11.2-2.1 1-4.8 1.9-7.1 2.2-1.3.2-2.6-.7-2.8-2-.2-1.4.4-3.1 1.6-4.5 1.8-2.2 4.3-4.6 6.2-6.8l.4-4.2 3.8 2.8c4.8.2 9.6 3.5 11.4 8.6 1.5 4.2 1.6 10.2.8 15.1H12z" />
          <path d="M11 34h23v4a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-4z" fill={accent} />
          <circle cx="17.8" cy="14.5" r="1.35" fill={isWhite ? '#32302d' : '#e0ddd7'} stroke="none" />
          <path d="M12.2 21.8l1.2-1.1" fill="none" stroke={isWhite ? '#32302d' : '#a8a49c'} strokeWidth="1.5" />
          <path d="M23.5 10.5c3.8 1.7 6.8 6.4 7 13.5" fill="none" stroke={isWhite ? '#c9c7bf' : '#58544e'} strokeWidth="1.6" />
        </g>
      )}
      {type === 'P' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="13.5" r="5.3" />
          <path d="M17.2 19.6c-2.2 1.4-2.8 4.4-1.3 6.3 1.4 1.8 2.2 3.6 1.2 6.8h10.8c-1-3.2-.2-5 1.2-6.8 1.5-1.9.9-4.9-1.3-6.3-1.4.8-3.3 1.2-5.3 1.2s-3.9-.4-5.3-1.2z" />
          <path d="M12 32.7h21v5.3a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2v-5.3z" fill={accent} />
          <path d="M14.5 36.4h16" fill="none" stroke={isWhite ? '#7c7a74' : '#6c6862'} strokeWidth="1.3" />
        </g>
      )}
    </svg>
  );
};
