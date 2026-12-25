import React, { useMemo, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import type {
  ArrowColor,
  BoardArrow,
  BoardThemeId,
  Color,
  PieceCode,
  SquareHighlight,
} from '../types/curriculum';
import { ChessPiece } from './ChessPieces';
import { parsePlacement } from '../lib/sandboxBoard';

export const BOARD_THEMES: Record<BoardThemeId, { label: string; light: string; dark: string; highlight: string }> = {
  green: { label: 'Classic Green', light: '#ebecd0', dark: '#779556', highlight: 'rgba(255, 255, 51, 0.5)' },
  brown: { label: 'Walnut', light: '#f0d9b5', dark: '#b58863', highlight: 'rgba(255, 238, 60, 0.48)' },
  blue: { label: 'Ocean Slate', light: '#dee3e6', dark: '#8ca2ad', highlight: 'rgba(255, 240, 80, 0.48)' },
  slate: { label: 'Icy Dusk', light: '#cfd4d8', dark: '#5b6770', highlight: 'rgba(130, 210, 255, 0.42)' },
};

const ARROW_COLORS: Record<ArrowColor, string> = {
  green: 'rgba(129, 182, 76, 0.85)',
  orange: 'rgba(245, 158, 11, 0.86)',
  blue: 'rgba(56, 189, 248, 0.85)',
  red: 'rgba(239, 68, 68, 0.85)',
};

const HIGHLIGHT_STYLES: Record<SquareHighlight['color'], string> = {
  yellow: 'rgba(247, 236, 91, 0.52)',
  green: 'rgba(129, 182, 76, 0.58)',
  red: 'rgba(239, 68, 68, 0.52)',
  blue: 'rgba(56, 189, 248, 0.45)',
  orange: 'rgba(245, 158, 11, 0.5)',
  purple: 'rgba(167, 139, 250, 0.5)',
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function squareToView(sq: string, orientation: 'white' | 'black'): { col: number; row: number } {
  const f = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const r = parseInt(sq[1], 10) - 1;
  if (orientation === 'white') {
    return { col: f, row: 7 - r };
  }
  return { col: 7 - f, row: r };
}

function viewToSquare(col: number, row: number, orientation: 'white' | 'black'): string {
  if (orientation === 'white') {
    return `${FILES[col]}${8 - row}`;
  }
  return `${FILES[7 - col]}${row + 1}`;
}

export interface FloatingBadge {
  square: string;
  label: string;
  color: 'green' | 'red' | 'gold';
  id: number;
}

export interface CompletionOverlayInfo {
  title: string;
  subtitle: string;
  piece: PieceCode;
  xp?: number;
  isGraduation?: boolean;
}

interface ChessBoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  interactive?: boolean;
  boardTheme: BoardThemeId;
  showCoordinates?: boolean;
  showLegalDots?: boolean;
  arrows?: BoardArrow[];
  highlights?: SquareHighlight[];
  stars?: string[];
  lastMove?: { from: string; to: string } | null;
  checkSquare?: string | null;
  correctBadgeSquare?: string | null;
  floatingBadge?: FloatingBadge | null;
  shake?: boolean;
  mobileEdgeToEdge?: boolean;
  getLegalTargets?: (square: string) => string[];
  canSelectPiece?: (square: string, piece: PieceCode) => boolean;
  onMove?: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => void;
  promotionPrompt?: { from: string; to: string; color: Color } | null;
  onSelectPromotion?: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onCancelPromotion?: () => void;
  completionOverlay?: CompletionOverlayInfo | null;
  onOpenSettings?: () => void;
  maxWidthClass?: string;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'white',
  interactive = true,
  boardTheme,
  showCoordinates = true,
  showLegalDots = true,
  arrows = [],
  highlights = [],
  stars = [],
  lastMove = null,
  checkSquare = null,
  correctBadgeSquare = null,
  floatingBadge = null,
  shake = false,
  mobileEdgeToEdge = false,
  getLegalTargets,
  canSelectPiece,
  onMove,
  promotionPrompt = null,
  onSelectPromotion,
  onCancelPromotion,
  completionOverlay = null,
  onOpenSettings,
  maxWidthClass = 'max-w-[660px]',
}) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const [selectedSq, setSelectedSq] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{
    from: string;
    piece: PieceCode;
    x: number;
    y: number;
  } | null>(null);

  const pieceMap = useMemo(() => {
    try {
      return parsePlacement(fen);
    } catch {
      return new Map<string, PieceCode>();
    }
  }, [fen]);

  const theme = BOARD_THEMES[boardTheme] ?? BOARD_THEMES.green;
  const starSet = useMemo(() => new Set(stars), [stars]);

  const legalTargets = useMemo(() => {
    const active = dragging?.from ?? selectedSq;
    if (!active || !getLegalTargets) return new Set<string>();
    return new Set(getLegalTargets(active));
  }, [dragging?.from, selectedSq, getLegalTargets]);

  const highlightMap = useMemo(() => {
    const map = new Map<string, string>();
    if (lastMove) {
      map.set(lastMove.from, theme.highlight);
      map.set(lastMove.to, theme.highlight);
    }
    for (const h of highlights) {
      map.set(h.square, HIGHLIGHT_STYLES[h.color]);
    }
    return map;
  }, [highlights, lastMove, theme.highlight]);

  const squareFromClientPoint = (clientX: number, clientY: number): string | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const col = Math.floor((x / rect.width) * 8);
    const row = Math.floor((y / rect.height) * 8);
    return viewToSquare(col, row, orientation);
  };

  const handleSquarePointerDown = (e: React.PointerEvent, sq: string) => {
    if (!interactive || promotionPrompt || completionOverlay) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const piece = pieceMap.get(sq);

    // If a piece is already selected and user taps a legal target square, perform the move immediately
    if (selectedSq && selectedSq !== sq && legalTargets.has(sq)) {
      onMove?.(selectedSq, sq);
      setSelectedSq(null);
      setDragging(null);
      return;
    }

    // Try selecting / dragging this piece
    if (piece && (!canSelectPiece || canSelectPiece(sq, piece))) {
      e.preventDefault();
      setSelectedSq(sq);
      setDragging({ from: sq, piece, x: e.clientX, y: e.clientY });
      try {
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore synthetic pointer events without an active pointer ID
      }
    } else {
      setSelectedSq(null);
    }
  };

  const handleBoardPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragging((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
  };

  const handleBoardPointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    const targetSq = squareFromClientPoint(e.clientX, e.clientY);
    const fromSq = dragging.from;
    setDragging(null);
    if (targetSq && targetSq !== fromSq && legalTargets.has(targetSq)) {
      onMove?.(fromSq, targetSq);
      setSelectedSq(null);
    }
  };

  const squares: Array<{ sq: string; col: number; row: number; isLight: boolean }> = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = viewToSquare(col, row, orientation);
      const isLight = (row + col) % 2 === 0;
      squares.push({ sq, col, row, isLight });
    }
  }

  return (
    <div className={`relative w-full ${maxWidthClass} mx-auto select-none`}>
      <div
        ref={boardRef}
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={() => setDragging(null)}
        className={`relative w-full aspect-square overflow-hidden shadow-[0_14px_38px_rgba(0,0,0,0.45)] touch-none ${
          mobileEdgeToEdge ? 'rounded-none lg:rounded-[4px]' : 'rounded-[4px]'
        } ${shake ? 'animate-shake-x' : ''}`}
      >
        {/* 8x8 Grid */}
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
          {squares.map(({ sq, col, row, isLight }) => {
            const piece = pieceMap.get(sq);
            const isDraggingSource = dragging?.from === sq;
            const isSelected = selectedSq === sq;
            const isLegal = legalTargets.has(sq);
            const isStar = starSet.has(sq);
            const isCheck = checkSquare === sq;
            const customHighlight = highlightMap.get(sq);
            const coordColor = isLight ? theme.dark : theme.light;
            const rankLabel = row >= 0 && col === 0 ? sq[1] : null;
            const fileLabel = row === 7 ? sq[0] : null;

            return (
              <div
                key={sq}
                data-square={sq}
                onPointerDown={(e) => handleSquarePointerDown(e, sq)}
                style={{ backgroundColor: isLight ? theme.light : theme.dark }}
                className="relative w-full h-full flex items-center justify-center cursor-pointer"
              >
                {/* Highlights */}
                {customHighlight && (
                  <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: customHighlight }} />
                )}
                {isSelected && (
                  <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: theme.highlight }} />
                )}
                {isCheck && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255, 0, 0, 0.85) 0%, rgba(231, 0, 0, 0.55) 45%, rgba(169, 0, 0, 0) 80%)',
                    }}
                  />
                )}

                {/* Coordinates */}
                {showCoordinates && rankLabel && (
                  <span
                    className="absolute top-[3px] left-[4px] text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none"
                    style={{ color: coordColor }}
                  >
                    {rankLabel}
                  </span>
                )}
                {showCoordinates && fileLabel && (
                  <span
                    className="absolute bottom-[2px] right-[4px] text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none"
                    style={{ color: coordColor }}
                  >
                    {fileLabel}
                  </span>
                )}

                {/* Gold Star target for Learn To Play drills */}
                {isStar && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                    <svg
                      viewBox="0 0 48 48"
                      className="w-[62%] h-[62%] animate-star-pulse"
                      aria-label="Star target"
                    >
                      <defs>
                        <linearGradient id={`goldStar-${sq}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#fef08a" />
                          <stop offset="55%" stopColor="#facc15" />
                          <stop offset="100%" stopColor="#ca8a04" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M24 3l6.1 12.6L44 17.5 34 27.2l2.4 13.8L24 34.4 11.6 41 14 27.2 4 17.5l13.9-1.9L24 3z"
                        fill={`url(#goldStar-${sq})`}
                        stroke="#854d0e"
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}

                {/* Piece */}
                {piece && (
                  <div
                    className={`w-[88%] h-[88%] z-20 pointer-events-none transition-transform duration-75 ${
                      isDraggingSource ? 'opacity-30' : ''
                    }`}
                  >
                    <ChessPiece piece={piece} />
                  </div>
                )}

                {/* Legal move dot / capture ring */}
                {showLegalDots && isLegal && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                    {piece || isStar ? (
                      <div className="w-[84%] h-[84%] rounded-full border-[5px] sm:border-[6px] border-black/20" />
                    ) : (
                      <div className="w-[30%] h-[30%] rounded-full bg-black/20" />
                    )}
                  </div>
                )}

                {/* Persistent Green Checkmark Badge on correct move / star capture */}
                {correctBadgeSquare === sq && (
                  <div className="absolute top-[2px] right-[2px] z-35 w-[34%] h-[34%] min-w-[18px] min-h-[18px] rounded-full bg-[#81b64c] border-2 border-white shadow-md flex items-center justify-center pointer-events-none animate-modal-in">
                    <svg viewBox="0 0 16 16" className="w-[68%] h-[68%] text-white" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.2 8.5l3 3 6.6-6.6" />
                    </svg>
                  </div>
                )}

                {/* Floating +1 / feedback badge */}
                {floatingBadge && floatingBadge.square === sq && (
                  <div
                    key={floatingBadge.id}
                    className={`absolute -top-1 -right-1 z-40 px-2 py-0.5 rounded-full text-xs font-extrabold text-white shadow-lg animate-badge-pop pointer-events-none ${
                      floatingBadge.color === 'green'
                        ? 'bg-[#81b64c] border border-white/60'
                        : floatingBadge.color === 'gold'
                        ? 'bg-amber-500 border border-white/70'
                        : 'bg-red-500 border border-white/70'
                    }`}
                  >
                    {floatingBadge.label}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* SVG Guide Arrows */}
        {arrows.length > 0 && (
          <svg
            viewBox="0 0 800 800"
            className="absolute inset-0 w-full h-full pointer-events-none z-[15]"
          >
            <defs>
              {(Object.keys(ARROW_COLORS) as ArrowColor[]).map((colorKey) => (
                <marker
                  key={colorKey}
                  id={`arrowHead-${colorKey}`}
                  markerWidth="2.5"
                  markerHeight="2.5"
                  refX="1.4"
                  refY="1.25"
                  orient="auto"
                >
                  <polygon points="0 0, 2.5 1.25, 0 2.5" fill={ARROW_COLORS[colorKey]} />
                </marker>
              ))}
            </defs>
            {arrows.map((arrow, idx) => {
              const fromPos = squareToView(arrow.from, orientation);
              const toPos = squareToView(arrow.to, orientation);
              const x1 = fromPos.col * 100 + 50;
              const y1 = fromPos.row * 100 + 50;
              const x2 = toPos.col * 100 + 50;
              const y2 = toPos.row * 100 + 50;
              const dx = x2 - x1;
              const dy = y2 - y1;
              const len = Math.hypot(dx, dy);
              if (len < 1) return null;
              const ux = dx / len;
              const uy = dy / len;
              const startX = x1 + ux * 28;
              const startY = y1 + uy * 28;
              const endX = x2 - ux * 22;
              const endY = y2 - uy * 22;
              const colorKey: ArrowColor = arrow.color ?? 'green';

              // L-shape arrow for knight moves
              const isKnightJump =
                (Math.abs(fromPos.col - toPos.col) === 1 && Math.abs(fromPos.row - toPos.row) === 2) ||
                (Math.abs(fromPos.col - toPos.col) === 2 && Math.abs(fromPos.row - toPos.row) === 1);

              if (isKnightJump) {
                const elbowX = Math.abs(dx) > Math.abs(dy) ? x2 : x1;
                const elbowY = Math.abs(dx) > Math.abs(dy) ? y1 : y2;
                const ldx = x2 - elbowX;
                const ldy = y2 - elbowY;
                const llen = Math.hypot(ldx, ldy);
                const lux = ldx / llen;
                const luy = ldy / llen;
                return (
                  <path
                    key={`${arrow.from}-${arrow.to}-${idx}`}
                    d={`M ${x1} ${y1} L ${elbowX} ${elbowY} L ${x2 - lux * 22} ${y2 - luy * 22}`}
                    fill="none"
                    stroke={ARROW_COLORS[colorKey]}
                    strokeWidth="15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    markerEnd={`url(#arrowHead-${colorKey})`}
                  />
                );
              }

              return (
                <line
                  key={`${arrow.from}-${arrow.to}-${idx}`}
                  x1={startX}
                  y1={startY}
                  x2={endX}
                  y2={endY}
                  stroke={ARROW_COLORS[colorKey]}
                  strokeWidth="15"
                  strokeLinecap="round"
                  markerEnd={`url(#arrowHead-${colorKey})`}
                />
              );
            })}
          </svg>
        )}

        {/* Pawn Promotion Picker */}
        {promotionPrompt && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] z-50 flex items-center justify-center">
            <div className="bg-[#262421] border border-white/15 rounded-xl p-4 shadow-2xl animate-modal-in flex flex-col items-center gap-3">
              <div className="text-sm font-bold text-white/90">Choose promotion piece</div>
              <div className="flex items-center gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((p) => {
                  const code = `${promotionPrompt.color}${p.toUpperCase()}` as PieceCode;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onSelectPromotion?.(p)}
                      className="w-16 h-16 rounded-lg bg-[#3c3a37] hover:bg-[#81b64c] transition-colors flex items-center justify-center p-2 cursor-pointer shadow"
                    >
                      <ChessPiece piece={code} />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onCancelPromotion}
                className="text-xs text-[#b0ada8] hover:text-white underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Lesson Complete Overlay */}
        {completionOverlay && (
          <div className="absolute inset-0 bg-black/68 backdrop-blur-[1.5px] z-40 flex flex-col items-center justify-center text-center p-6 animate-modal-in">
            <div className="relative flex flex-col items-center">
              {/* Glowing gold star behind piece */}
              <div className="relative w-32 h-32 flex items-center justify-center mb-3 animate-float-bob">
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_24px_rgba(250,204,21,0.55)]">
                  <defs>
                    <linearGradient id="completeStar" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="55%" stopColor="#facc15" />
                      <stop offset="100%" stopColor="#d97706" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M50 4l13.2 26.8L92.8 35 71.4 55.9l5 29.5L50 71.5 23.6 85.4l5-29.5L7.2 35l29.6-4.2L50 4z"
                    fill="url(#completeStar)"
                    stroke="#92400e"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="absolute w-16 h-16 -mt-3">
                  <ChessPiece piece={completionOverlay.piece} />
                </div>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow">
                {completionOverlay.title}
              </h2>
              <p className="text-base sm:text-lg font-bold text-[#95c95e] mt-1">
                {completionOverlay.subtitle}
              </p>
              {completionOverlay.xp !== undefined && completionOverlay.xp > 0 && (
                <div className="mt-3 px-3.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold tracking-wide uppercase">
                  +{completionOverlay.xp} XP Earned
                </div>
              )}
            </div>
          </div>
        )}

        {/* Board Settings Icon */}
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            title="Board settings"
            className="hidden sm:flex absolute top-2 right-2 z-30 w-8 h-8 rounded-md bg-black/45 hover:bg-black/70 text-white/85 items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Floating dragged piece */}
      {dragging && (
        <div
          className="fixed z-[100] pointer-events-none"
          style={{
            left: dragging.x,
            top: dragging.y,
            width: 72,
            height: 72,
            transform: 'translate(-50%, -55%)',
          }}
        >
          <ChessPiece piece={dragging.piece} />
        </div>
      )}
    </div>
  );
};
