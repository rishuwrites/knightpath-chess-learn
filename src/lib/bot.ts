import { Chess, type Move } from 'chess.js';

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const CENTER_BONUS: Record<string, number> = {
  d4: 35, e4: 35, d5: 35, e5: 35,
  c3: 15, d3: 20, e3: 20, f3: 15,
  c6: 15, d6: 20, e6: 20, f6: 15,
  c4: 20, f4: 20, c5: 20, f5: 20,
};

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -100000 : 100000;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      const base = PIECE_VALUES[cell.type] ?? 0;
      const center = CENTER_BONUS[cell.square] ?? 0;
      const pawnPush = cell.type === 'p'
        ? (cell.color === 'w' ? (6 - r) * 8 : (r - 1) * 8)
        : 0;
      const val = base + (cell.type === 'p' || cell.type === 'n' || cell.type === 'b' ? center : center * 0.25) + pawnPush;
      score += cell.color === 'w' ? val : -val;
    }
  }
  return score;
}

function negamax(chess: Chess, depth: number, alpha: number, beta: number): number {
  if (depth === 0 || chess.isGameOver()) {
    const raw = evaluateBoard(chess);
    return chess.turn() === 'w' ? raw : -raw;
  }

  const moves = chess.moves({ verbose: true });
  // Order captures and checks first for better alpha-beta pruning
  moves.sort((a, b) => {
    const sa = (a.captured ? 10 : 0) + (a.promotion ? 9 : 0) + (a.san.includes('+') ? 4 : 0);
    const sb = (b.captured ? 10 : 0) + (b.promotion ? 9 : 0) + (b.san.includes('+') ? 4 : 0);
    return sb - sa;
  });

  let best = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const val = -negamax(chess, depth - 1, -beta, -alpha);
    chess.undo();
    if (val > best) best = val;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export type BotLevel = 'beginner' | 'intermediate' | 'advanced';

export function pickBotMove(fen: string, level: BotLevel): Move | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  if (level === 'beginner') {
    // Occasional reasonable capture or random active move
    const captures = moves.filter((m) => m.captured);
    if (captures.length > 0 && Math.random() < 0.55) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depth = level === 'advanced' ? 2 : 1;
  const scored: Array<{ move: Move; score: number }> = [];

  for (const m of moves) {
    chess.move(m);
    const score = -negamax(chess, depth - 1, -Infinity, Infinity) + (Math.random() * (level === 'intermediate' ? 85 : 18));
    chess.undo();
    scored.push({ move: m, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.move ?? moves[0];
}
