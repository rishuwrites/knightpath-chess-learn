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

for (const lesson of ALL_LESSONS) {
  if (lesson.trackId !== 'learn-to-play') {
    try {
      new Chess(lesson.introFen);
    } catch (e) {
      errors.push(`[${lesson.slug}] invalid introFen "${lesson.introFen}": ${e.message}`);
    }
  } else {
    const err = checkSandboxFen(lesson.introFen);
    if (err) errors.push(`[${lesson.slug}] invalid sandbox introFen: ${err}`);
  }

  for (const ch of lesson.challenges) {
    totalChallenges++;
    if (ch.mode === 'sandbox') {
      const err = checkSandboxFen(ch.fen);
      if (err) errors.push(`[${lesson.slug}/${ch.id}] invalid sandbox fen "${ch.fen}": ${err}`);
      if (!ch.stars || ch.stars.length === 0) {
        errors.push(`[${lesson.slug}/${ch.id}] sandbox challenge has no stars`);
      }
      continue;
    }

    let chess;
    try {
      chess = new Chess(ch.fen);
    } catch (e) {
      errors.push(`[${lesson.slug}/${ch.id}] invalid FEN "${ch.fen}": ${e.message}`);
      continue;
    }

    if (ch.setupMove) {
      try {
        const sm = chess.move(ch.setupMove);
        if (!sm) errors.push(`[${lesson.slug}/${ch.id}] setupMove "${ch.setupMove}" illegal`);
      } catch (e) {
        errors.push(`[${lesson.slug}/${ch.id}] setupMove "${ch.setupMove}" threw: ${e.message}`);
        continue;
      }
    }

    if (!ch.solution || ch.solution.length === 0) {
      errors.push(`[${lesson.slug}/${ch.id}] missing solution`);
      continue;
    }

    let lastMoveObj = null;
    for (let s = 0; s < ch.solution.length; s++) {
      const step = ch.solution[s];
      try {
        const m = chess.move(step.move);
        if (!m) {
          errors.push(`[${lesson.slug}/${ch.id}] step ${s} move "${step.move}" illegal on ${chess.fen()}`);
          break;
        }
        lastMoveObj = m;
      } catch (e) {
        errors.push(`[${lesson.slug}/${ch.id}] step ${s} move "${step.move}" threw: ${e.message}`);
        break;
      }

      if (step.altMoves) {
        chess.undo();
        for (const alt of step.altMoves) {
          try {
            const am = chess.move(alt);
            if (!am) errors.push(`[${lesson.slug}/${ch.id}] step ${s} altMove "${alt}" illegal`);
            else chess.undo();
          } catch (e) {
            errors.push(`[${lesson.slug}/${ch.id}] step ${s} altMove "${alt}" threw: ${e.message}`);
          }
        }
        chess.move(step.move);
      }

      if (step.reply) {
        try {
          const r = chess.move(step.reply);
          if (!r) {
            errors.push(`[${lesson.slug}/${ch.id}] step ${s} reply "${step.reply}" illegal on ${chess.fen()}`);
            break;
          }
        } catch (e) {
          errors.push(`[${lesson.slug}/${ch.id}] step ${s} reply "${step.reply}" threw: ${e.message}`);
          break;
        }
      }
    }

    if (lastMoveObj && ch.expectOutcome) {
      if (ch.expectOutcome === 'checkmate' && !chess.isCheckmate()) {
        errors.push(`[${lesson.slug}/${ch.id}] expected CHECKMATE after ${lastMoveObj.san}, but not mate (FEN: ${chess.fen()})`);
      } else if (ch.expectOutcome === 'check' && !chess.isCheck()) {
        errors.push(`[${lesson.slug}/${ch.id}] expected CHECK after ${lastMoveObj.san}, but not check`);
      } else if (ch.expectOutcome === 'capture' && !lastMoveObj.captured) {
        errors.push(`[${lesson.slug}/${ch.id}] expected CAPTURE after ${lastMoveObj.san}, but not capture`);
      } else if (ch.expectOutcome === 'promotion' && !lastMoveObj.promotion) {
        errors.push(`[${lesson.slug}/${ch.id}] expected PROMOTION after ${lastMoveObj.san}, but not promotion`);
      } else if (ch.expectOutcome === 'castle' && !lastMoveObj.san.startsWith('O-O')) {
        errors.push(`[${lesson.slug}/${ch.id}] expected CASTLE after ${lastMoveObj.san}`);
      } else if (ch.expectOutcome === 'en-passant' && !lastMoveObj.flags.includes('e')) {
        errors.push(`[${lesson.slug}/${ch.id}] expected EN PASSANT after ${lastMoveObj.san} (flags=${lastMoveObj.flags})`);
      }
    }
  }
}

console.log(`Tracks: ${TRACKS.length}, Courses: ${ALL_COURSES.length}, Lessons: ${ALL_LESSONS.length}, Challenges: ${totalChallenges}`);
if (errors.length > 0) {
  console.error(`\nFound ${errors.length} curriculum error(s):`);
  for (const err of errors) console.error(' - ' + err);
  process.exit(1);
} else {
  console.log('ALL CURRICULUM CHALLENGES VERIFIED LEGAL AND ACCURATE!');
}
