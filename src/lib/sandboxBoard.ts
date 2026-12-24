import type { Color, PieceCode } from '../types/curriculum';

export type BoardMap = Map<string, PieceCode>;

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function squareToCoords(sq: string): [number, number] {
  const file = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rank = parseInt(sq[1], 10) - 1;
  return [file, rank];
}

export function coordsToSquare(file: number, rank: number): string | null {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}`;
}

export function parsePlacement(fen: string): BoardMap {
  const placement = fen.trim().split(/\s+/)[0];
  const map: BoardMap = new Map();
  const rows = placement.split('/');
  if (rows.length !== 8) {
    throw new Error(`Invalid FEN placement: ${fen}`);
  }
  const pieceMap: Record<string, PieceCode> = {
    K: 'wK', Q: 'wQ', R: 'wR', B: 'wB', N: 'wN', P: 'wP',
    k: 'bK', q: 'bQ', r: 'bR', b: 'bB', n: 'bN', p: 'bP',
  };
  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        f += parseInt(ch, 10);
      } else if (pieceMap[ch]) {
        const sq = coordsToSquare(f, 7 - r);
        if (sq) map.set(sq, pieceMap[ch]);
        f++;
      } else {
        throw new Error(`Unknown FEN char "${ch}" in ${fen}`);
      }
    }
    if (f !== 8) {
      throw new Error(`FEN rank ${8 - r} does not have 8 squares: ${fen}`);
    }
  }
  return map;
}

export function serializePlacement(map: BoardMap): string {
  const codeToChar: Record<PieceCode, string> = {
    wK: 'K', wQ: 'Q', wR: 'R', wB: 'B', wN: 'N', wP: 'P',
    bK: 'k', bQ: 'q', bR: 'r', bB: 'b', bN: 'n', bP: 'p',
  };
  const rows: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let empty = 0;
    let row = '';
    for (let file = 0; file < 8; file++) {
      const sq = coordsToSquare(file, rank)!;
      const p = map.get(sq);
      if (p) {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += codeToChar[p];
      } else {
        empty++;
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }
  return rows.join('/');
}

/**
 * Generates geometrically legal moves for a piece in sandbox/star-capture drills.
 * Works cleanly even when one or both kings are absent.
 */
export function getSandboxLegalMoves(
  map: BoardMap,
  from: string,
  allowedStars: string[] = []
): string[] {
  const piece = map.get(from);
  if (!piece) return [];
  const color = piece[0] as Color;
  const type = piece[1];
  const [f, r] = squareToCoords(from);
  const starSet = new Set(allowedStars);
  const targets: string[] = [];

  const isEnemy = (sq: string) => {
    const p = map.get(sq);
    return !!p && p[0] !== color;
  };
  const isFriendly = (sq: string) => {
    const p = map.get(sq);
    return !!p && p[0] === color;
  };

  const addRay = (df: number, dr: number) => {
    let nf = f + df;
    let nr = r + dr;
    while (nf >= 0 && nf <= 7 && nr >= 0 && nr <= 7) {
      const sq = coordsToSquare(nf, nr)!;
      if (isFriendly(sq)) break;
      targets.push(sq);
      if (isEnemy(sq)) break;
      // Stars are collectible tokens — we let rays stop on stars too in tutorials so the player captures sequentially, or continue past?
      // Stopping doesn't block moving further in a second move, and makes path arrows clearer!
      nf += df;
      nr += dr;
    }
  };

  switch (type) {
    case 'K':
      for (let df = -1; df <= 1; df++) {
        for (let dr = -1; dr <= 1; dr++) {
          if (df === 0 && dr === 0) continue;
          const sq = coordsToSquare(f + df, r + dr);
          if (sq && !isFriendly(sq)) targets.push(sq);
        }
      }
      break;
    case 'Q':
      addRay(1, 0); addRay(-1, 0); addRay(0, 1); addRay(0, -1);
      addRay(1, 1); addRay(1, -1); addRay(-1, 1); addRay(-1, -1);
      break;
    case 'R':
      addRay(1, 0); addRay(-1, 0); addRay(0, 1); addRay(0, -1);
      break;
    case 'B':
      addRay(1, 1); addRay(1, -1); addRay(-1, 1); addRay(-1, -1);
      break;
    case 'N':
      for (const [df, dr] of [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]]) {
        const sq = coordsToSquare(f + df, r + dr);
        if (sq && !isFriendly(sq)) targets.push(sq);
      }
      break;
    case 'P': {
      const dir = color === 'w' ? 1 : -1;
      const startRank = color === 'w' ? 1 : 6;
      const one = coordsToSquare(f, r + dir);
      if (one && !map.has(one)) {
        targets.push(one);
        if (r === startRank) {
          const two = coordsToSquare(f, r + 2 * dir);
          if (two && !map.has(two)) targets.push(two);
        }
      }
      for (const df of [-1, 1]) {
        const diag = coordsToSquare(f + df, r + dir);
        if (diag && (isEnemy(diag) || starSet.has(diag))) {
          targets.push(diag);
        }
      }
      break;
    }
  }

  return targets;
}

export function applySandboxMove(map: BoardMap, from: string, to: string): {
  next: BoardMap;
  captured: PieceCode | null;
} {
  const next = new Map(map);
  const piece = next.get(from);
  if (!piece) return { next, captured: null };
  const captured = next.get(to) ?? null;
  next.delete(from);
  // Promote pawn automatically to queen in sandbox drills if it reaches back rank
  if (piece === 'wP' && to[1] === '8') {
    next.set(to, 'wQ');
  } else if (piece === 'bP' && to[1] === '1') {
    next.set(to, 'bQ');
  } else {
    next.set(to, piece);
  }
  return { next, captured };
}
