import React, { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { FlipVertical, RotateCcw, Settings, Undo2 } from 'lucide-react';
import type { BoardThemeId, PieceCode } from '../types/curriculum';
import { ChessBoard } from './ChessBoard';
import { CoachAvatar } from './CoachAvatar';
import { pickBotMove, type BotLevel } from '../lib/bot';
import { sounds } from '../lib/audio';
import { voice } from '../lib/voice';

interface PracticeViewProps {
  boardTheme: BoardThemeId;
  showCoordinates: boolean;
  showLegalDots: boolean;
  onOpenSettings: () => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  boardTheme,
  showCoordinates,
  showLegalDots,
  onOpenSettings,
}) => {
  const [chess, setChess] = useState(() => new Chess());
  const [fen, setFen] = useState(() => new Chess().fen());
  const [history, setHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [botLevel, setBotLevel] = useState<BotLevel>('beginner');
  const [coachTip, setCoachTip] = useState('Play a game against Coach Alex! Start with a center pawn like e4 or d4.');
  const [thinking, setThinking] = useState(false);

  React.useEffect(() => {
    if (coachTip && coachTip !== 'Nice move! Let me think about my reply...') {
      voice.speak(coachTip);
    }
  }, [coachTip]);

  React.useEffect(() => () => voice.stop(), []);

  const checkSquare = useMemo(() => {
    const c = new Chess(fen);
    if (!c.isCheck()) return null;
    const turn = c.turn();
    for (const row of c.board()) {
      for (const cell of row) {
        if (cell && cell.type === 'k' && cell.color === turn) {
          return cell.square;
        }
      }
    }
    return null;
  }, [fen]);

  const statusText = useMemo(() => {
    const c = new Chess(fen);
    if (c.isCheckmate()) return c.turn() === 'w' ? 'Checkmate — Coach Alex wins!' : 'Checkmate — You win!';
    if (c.isStalemate()) return 'Draw by stalemate!';
    if (c.isDraw()) return 'Draw!';
    if (c.isCheck()) return 'Check!';
    return c.turn() === 'w' ? 'Your turn (White)' : 'Coach Alex is thinking...';
  }, [fen]);

  const getLegalTargets = (square: string) => {
    const c = new Chess(fen);
    return c.moves({ square: square as Square, verbose: true }).map((m) => m.to);
  };

  const canSelectPiece = (_square: string, piece: PieceCode) => {
    const c = new Chess(fen);
    return !thinking && !c.isGameOver() && piece[0] === c.turn();
  };

  const handleMove = (from: string, to: string) => {
    const c = new Chess(chess.fen());
    const move = c.move({ from, to, promotion: 'q' });
    if (!move) return;

    if (c.isCheckmate()) sounds.complete();
    else if (c.isCheck()) sounds.check();
    else if (move.captured) sounds.capture();
    else if (move.san.startsWith('O-O')) sounds.castle();
    else sounds.move();

    setChess(c);
    setFen(c.fen());
    setHistory(c.history());
    setLastMove({ from: move.from, to: move.to });

    if (c.isCheckmate()) {
      setCoachTip('What a checkmate! Great game — click New Game to play again.');
      return;
    }
    if (c.isDraw()) {
      setCoachTip('Hard-fought draw! Well played.');
      return;
    }

    // Trigger bot reply
    setThinking(true);
    setCoachTip('Nice move! Let me think about my reply...');
    setTimeout(() => {
      const reply = pickBotMove(c.fen(), botLevel);
      if (reply) {
        c.move(reply);
        if (c.isCheckmate()) sounds.complete();
        else if (c.isCheck()) sounds.check();
        else if (reply.captured) sounds.capture();
        else sounds.move();
        setChess(new Chess(c.fen()));
        setFen(c.fen());
        setHistory(c.history());
        setLastMove({ from: reply.from, to: reply.to });
        if (c.isCheckmate()) {
          setCoachTip('Got you with checkmate! Hit New Game for a rematch.');
        } else if (c.isCheck()) {
          setCoachTip('Check! Keep your king safe — Capture, Block, or Move.');
        } else {
          setCoachTip('Your turn! Watch for forks, pins, and undefended pieces.');
        }
      }
      setThinking(false);
    }, 350);
  };

  const handleReset = () => {
    const fresh = new Chess();
    setChess(fresh);
    setFen(fresh.fen());
    setHistory([]);
    setLastMove(null);
    setThinking(false);
    setCoachTip('Fresh board! Claim the center and develop your pieces early.');
  };

  const handleUndo = () => {
    if (history.length < 2 || thinking) return;
    const c = new Chess();
    const trimmed = history.slice(0, -2);
    trimmed.forEach((san) => c.move(san));
    setChess(c);
    setFen(c.fen());
    setHistory(trimmed);
    setLastMove(null);
    setCoachTip('Took back the last pair of moves. Try a new idea!');
  };

  return (
    <div className="flex-1 h-full min-h-0 flex flex-col lg:grid lg:grid-cols-[1fr_390px] lg:grid-rows-[minmax(0,1fr)] overflow-hidden">
      {/* Mobile Coach Header ABOVE the Board */}
      <div className="flex lg:hidden items-center gap-2.5 px-3 py-2.5 bg-[#262421] border-b border-white/8 shrink-0">
        <CoachAvatar mood={thinking ? 'thinking' : 'happy'} size={48} />
        <div className="coach-bubble flex-1 px-3 py-2 text-[13px] font-semibold leading-snug">
          {coachTip}
        </div>
      </div>

      <div className="shrink-0 lg:flex-1 flex items-center justify-center lg:p-6 min-h-0 overflow-hidden bg-[#302e2b]">
        <ChessBoard
          mobileEdgeToEdge
          maxWidthClass="max-w-[min(100vw,54dvh)] lg:max-w-[min(620px,calc(100dvh-80px))]"
          fen={fen}
          orientation={orientation}
          boardTheme={boardTheme}
          showCoordinates={showCoordinates}
          showLegalDots={showLegalDots}
          lastMove={lastMove}
          checkSquare={checkSquare}
          getLegalTargets={getLegalTargets}
          canSelectPiece={canSelectPiece}
          onMove={handleMove}
          onOpenSettings={onOpenSettings}
        />
      </div>

      <div className="flex flex-col h-full bg-[#262421] border-l border-white/10">
        <div className="px-5 py-4 border-b border-white/10 bg-[#21201d] flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-extrabold text-white">Practice vs. Coach</h1>
            <p className="text-xs text-[#95c95e] font-bold mt-0.5">{statusText}</p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-9 h-9 rounded-lg hover:bg-white/10 text-[#b0ada8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Board Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 lg:p-5 flex-1 overflow-y-auto custom-scroll space-y-4">
          <div className="hidden lg:flex items-start gap-3">
            <CoachAvatar mood={thinking ? 'thinking' : 'happy'} size={58} />
            <div className="coach-bubble flex-1 px-3.5 py-2.5 text-sm font-semibold">
              {coachTip}
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#b0ada8] mb-2">
              Coach Strength
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['beginner', 'intermediate', 'advanced'] as BotLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setBotLevel(lvl)}
                  className={`py-2 rounded-lg text-xs font-extrabold capitalize transition-colors cursor-pointer ${
                    botLevel === lvl
                      ? 'bg-[#81b64c] text-white'
                      : 'bg-[#3c3a37] text-[#c7c4bf] hover:bg-[#4a4743]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#1f1e1b] border border-white/10 rounded-xl p-3 max-h-[240px] overflow-y-auto custom-scroll">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#b0ada8] mb-2">
              Move List
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-[#7d7a75]">No moves played yet.</p>
            ) : (
              <div className="grid grid-cols-[32px_1fr_1fr] gap-y-1 text-xs font-mono">
                {Array.from({ length: Math.ceil(history.length / 2) }).map((_, i) => (
                  <React.Fragment key={i}>
                    <span className="text-[#8a8782]">{i + 1}.</span>
                    <span className="text-white font-bold">{history[i * 2]}</span>
                    <span className="text-white/80">{history[i * 2 + 1] ?? ''}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-white/10 bg-[#1f1e1b] grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length < 2 || thinking}
            className="btn-3d-dark py-2.5 text-xs flex items-center justify-center gap-1 disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            className="btn-3d-dark py-2.5 text-xs flex items-center justify-center gap-1"
          >
            <FlipVertical className="w-4 h-4" />
            Flip
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="btn-3d-green py-2.5 text-xs flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-4 h-4" />
            New Game
          </button>
        </div>
      </div>
    </div>
  );
};
