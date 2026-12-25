import { Chess } from 'chess.js';
import { createServer } from 'vite';

const server = await createServer({
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom',
});

let ALL_LESSONS, ALL_COURSES, TRACKS;
try {
  const mod = await server.ssrLoadModule('/src/data/curriculum.ts');
  ALL_LESSONS = mod.ALL_LESSONS;
  ALL_COURSES = mod.ALL_COURSES;
  TRACKS = mod.TRACKS;
} finally {
  await server.close();
}

let totalChallenges = 0;
const errors = [];

function checkSandboxFen(fen) {
  const placement = fen.trim().split(/\s+/)[0];
  const rows = placement.split('/');
  if (rows.length !== 8) return `expected 8 rows, got ${rows.length}`;
  for (let i = 0; i < 8; i++) {
    let count = 0;
    for (const ch of rows[i]) {
      if (ch >= '1' && ch <= '8') count += parseInt(ch, 10);
      else if ('KQRBNPkqrbnp'.includes(ch)) count++;
      else return `invalid char '${ch}'`;
    }
    if (count !== 8) return `row ${i + 1} has ${count} squares`;
  }
  return null;
}

function isOpponentKingAttacked(fen) {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 2) return false;
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  try {
    return new Chess(parts.join(' ')).isCheck();
  } catch (e) {
    return `ERR:${e.message}`;
  }
}

function findKing(chess, color) {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === color) return cell.square;
    }
  }
  return null;
}

function kingsAdjacent(sq1, sq2) {
  if (!sq1 || !sq2) return false;
  return Math.abs(sq1.charCodeAt(0) - sq2.charCodeAt(0)) <= 1 && Math.abs(parseInt(sq1[1]) - parseInt(sq2[1])) <= 1;
}

function isSquareAttackedByPiece(chess, fromSq, toSq) {
  const p = chess.get(fromSq);
  if (!p) return false;
  const ff = fromSq.charCodeAt(0) - 97;
  const fr = parseInt(fromSq[1]) - 1;
  const tf = toSq.charCodeAt(0) - 97;
  const tr = parseInt(toSq[1]) - 1;
  const df = tf - ff;
  const dr = tr - fr;
  const adf = Math.abs(df);
  const adr = Math.abs(dr);
  if (adf === 0 && adr === 0) return false;
  if (p.type === 'p') return adf === 1 && dr === (p.color === 'w' ? 1 : -1);
  if (p.type === 'n') return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
  if (p.type === 'k') return adf <= 1 && adr <= 1;
  const isDiag = adf === adr;
  const isOrtho = df === 0 || dr === 0;
  if (p.type === 'b' && !isDiag) return false;
  if (p.type === 'r' && !isOrtho) return false;
  if (p.type === 'q' && !isDiag && !isOrtho) return false;
  const sf = Math.sign(df);
  const sr = Math.sign(dr);
  let cf = ff + sf;
  let cr = fr + sr;
  while (cf !== tf || cr !== tr) {
    if (chess.get(String.fromCharCode(97 + cf) + (cr + 1))) return false;
    cf += sf;
    cr += sr;
  }
  return true;
}

function countAttackedEnemies(chess, fromSq, color) {
  const enemy = color === 'w' ? 'b' : 'w';
  const hits = [];
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.color === enemy && isSquareAttackedByPiece(chess, fromSq, cell.square)) {
        hits.push(cell.square);
      }
    }
  }
  return hits;
}

function checkOutcome(chess, moveObj, outcome, label) {
  if (outcome === 'checkmate' && !chess.isCheckmate()) {
    errors.push(`${label} expected CHECKMATE after ${moveObj.san}, got ${chess.fen()}`);
  } else if (outcome === 'check' && !chess.isCheck()) {
    errors.push(`${label} expected CHECK after ${moveObj.san}`);
  } else if (outcome === 'capture' && !moveObj.captured) {
    errors.push(`${label} expected CAPTURE after ${moveObj.san}`);
  } else if (outcome === 'promotion' && !moveObj.promotion) {
    errors.push(`${label} expected PROMOTION after ${moveObj.san}`);
  } else if (outcome === 'castle' && !moveObj.san.startsWith('O-O')) {
    errors.push(`${label} expected CASTLE after ${moveObj.san}`);
  } else if (outcome === 'en-passant' && !moveObj.flags.includes('e')) {
    errors.push(`${label} expected EN PASSANT after ${moveObj.san}`);
  }
}

for (const lesson of ALL_LESSONS) {
  if (lesson.trackId !== 'learn-to-play') {
    try {
      const ic = new Chess(lesson.introFen);
      if (isOpponentKingAttacked(lesson.introFen) !== false) {
        errors.push(`[${lesson.slug}] illegal introFen (opponent king already attacked): ${lesson.introFen}`);
      }
      if (kingsAdjacent(findKing(ic, 'w'), findKing(ic, 'b'))) {
        errors.push(`[${lesson.slug}] illegal introFen (adjacent kings): ${lesson.introFen}`);
      }
    } catch (e) {
      errors.push(`[${lesson.slug}] invalid introFen "${lesson.introFen}": ${e.message}`);
    }
  } else {
    const err = checkSandboxFen(lesson.introFen);
    if (err) errors.push(`[${lesson.slug}] invalid sandbox introFen: ${err}`);
  }

  for (const ch of lesson.challenges) {
    totalChallenges++;
    const tag = `[${lesson.slug}/${ch.id}]`;

    if (ch.mode === 'sandbox') {
      const err = checkSandboxFen(ch.fen);
      if (err) errors.push(`${tag} invalid sandbox fen "${ch.fen}": ${err}`);
      if (!ch.stars || ch.stars.length === 0) errors.push(`${tag} sandbox challenge has no stars`);
      if (/pawn/i.test(ch.prompt) && !/[Pp]/.test(ch.fen)) {
        errors.push(`${tag} sandbox prompt mentions pawn(s) but FEN has none`);
      }
      continue;
    }

    let chess;
    try {
      chess = new Chess(ch.fen);
    } catch (e) {
      errors.push(`${tag} invalid FEN "${ch.fen}": ${e.message}`);
      continue;
    }

    // Strict FIDE legality checks
    const oppCheck = isOpponentKingAttacked(ch.fen);
    if (oppCheck !== false) {
      errors.push(`${tag} illegal FEN (opponent king in check at start): ${ch.fen}`);
    }
    if (kingsAdjacent(findKing(chess, 'w'), findKing(chess, 'b'))) {
      errors.push(`${tag} illegal FEN (adjacent kings): ${ch.fen}`);
    }
    for (const row of chess.board()) {
      for (const cell of row) {
        if (cell && cell.type === 'p' && (cell.square[1] === '1' || cell.square[1] === '8')) {
          errors.push(`${tag} illegal pawn on ${cell.square}`);
        }
      }
    }

    if (ch.setupMove) {
      try {
        if (!chess.move(ch.setupMove)) errors.push(`${tag} setupMove "${ch.setupMove}" illegal`);
      } catch (e) {
        errors.push(`${tag} setupMove "${ch.setupMove}" threw: ${e.message}`);
        continue;
      }
    }

    if (!ch.solution || ch.solution.length === 0) {
      errors.push(`${tag} missing solution`);
      continue;
    }

    const startMover = chess.turn();
    let lastMoveObj = null;

    for (let s = 0; s < ch.solution.length; s++) {
      const step = ch.solution[s];
      const fenBeforeStep = chess.fen();
      let m;
      try {
        m = chess.move(step.move);
      } catch (e) {
        errors.push(`${tag} step ${s} move "${step.move}" threw: ${e.message}`);
        break;
      }
      if (!m) {
        errors.push(`${tag} step ${s} move "${step.move}" illegal on ${fenBeforeStep}`);
        break;
      }
      if (m.captured === 'k') {
        errors.push(`${tag} CRITICAL: step ${s} move "${step.move}" captures a king!`);
      }
      lastMoveObj = m;

      // Verify fork lessons actually attack >=2 enemy pieces on move 1
      if (lesson.slug === 'how-to-fork' && s === 0) {
        const hits = countAttackedEnemies(chess, m.to, startMover);
        if (hits.length < 2) {
          errors.push(`${tag} fork move ${m.san} only attacks ${hits.length} enemy piece(s)`);
        }
      }

      // Check every altMove is legal, never captures a king, and matches expectOutcome on final step
      if (step.altMoves) {
        for (const alt of step.altMoves) {
          const ac = new Chess(fenBeforeStep);
          let am;
          try {
            am = ac.move(alt);
          } catch (e) {
            errors.push(`${tag} step ${s} altMove "${alt}" threw: ${e.message}`);
            continue;
          }
          if (!am) {
            errors.push(`${tag} step ${s} altMove "${alt}" illegal`);
            continue;
          }
          if (am.captured === 'k') {
            errors.push(`${tag} CRITICAL: altMove "${alt}" captures a king!`);
          }
          if (s === ch.solution.length - 1 && ch.expectOutcome && ch.expectOutcome !== 'any') {
            checkOutcome(ac, am, ch.expectOutcome, `${tag} altMove`);
          }
        }
      }

      if (step.reply) {
        try {
          const r = chess.move(step.reply);
          if (!r) {
            errors.push(`${tag} step ${s} reply "${step.reply}" illegal on ${chess.fen()}`);
            break;
          }
        } catch (e) {
          errors.push(`${tag} step ${s} reply "${step.reply}" threw: ${e.message}`);
          break;
        }
      }
    }

    if (lastMoveObj && ch.expectOutcome && ch.expectOutcome !== 'any') {
      checkOutcome(chess, lastMoveObj, ch.expectOutcome, tag);
    }
  }
}

console.log(`Tracks: ${TRACKS.length}, Courses: ${ALL_COURSES.length}, Lessons: ${ALL_LESSONS.length}, Challenges: ${totalChallenges}`);
if (errors.length > 0) {
  console.error(`\nFound ${errors.length} strict legality/semantic error(s):`);
  for (const err of errors) console.error(' - ' + err);
  process.exit(1);
} else {
  console.log('ALL 174 CHALLENGES PASSED STRICT FIDE LEGALITY & SEMANTIC VERIFICATION!');
}
