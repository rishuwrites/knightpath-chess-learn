# KnightPath — Interactive Chess Learning Replica

An original, offline-capable interactive chess learning platform mirroring the 4-track curriculum structure of Chess.com's `/learn` guide:

- **Learn To Play** (Teal — 1 course, **12 lessons** + Graduation Exam)
  - The King, The Queen, The Rook, The Bishop, The Knight, The Pawn, En Passant, Capturing, Check, Getting Out Of Check, Checkmate, Castling
- **Beginner** (Green — 1 course, **15 lessons** + Graduation Exam)
  - Playing The Game: Capture Pieces, Piece Values, Retreating, Free Pieces, Defending Pieces, Capturing Decisions, Counting Captures, Saving The Correct Piece, Promotion, How To En Passant, How To Castle, The Check, Get Out Of Check, The Checkmate, Draws
- **Intermediate** (Orange — 4 courses, **16 lessons** + 4 Graduation Exams)
  - Openings (3), Tactics (5), Strategy (5), Endgames (3)
- **Advanced** (Purple — 4 courses, **15 lessons** + 4 Graduation Exams)
  - Advanced Openings (3), Advanced Tactics (4), Advanced Strategy (4), Advanced Endgames (4)

**Total: 4 Tracks · 10 Courses · 58 Interactive Lessons · 10 Graduation Checkpoints (68 diamond path tiles) · 174 Verified Challenges**

## Features

- **Winding Isometric Diamond Path**: Color-coded tracks with checkerboard backgrounds, floating `"Next"` beacon, completed checkmarks, piece sculpture accents, graduation checkpoint exams, and sticky course-tracking footer bar.
- **Dual Chess Engine**:
  - **Sandbox Piece-Move Engine** (`src/lib/sandboxBoard.ts`) for kingless *Learn To Play* star-capture drills.
  - **Full `chess.js` Rules Engine** for checks, checkmates, stalemates, castling, en passant, promotions, and multi-move sequences with automatic opponent replies.
- **Interactive Chessboard**: Click-to-move and drag-and-drop pointer events, custom Neo-style offline SVG pieces, legal move dots/rings, SVG guide arrows (including L-shaped knight arrows), square highlights, pawn promotion picker, synthesized Web Audio sound effects, and 4 board themes.
- **Coach Alex**: Dynamic SVG coach avatar with speech bubble guidance, hints, show-solution arrows, retry, and completion celebrations.
- **Lesson Library**: Filterable catalog by Category (`Basics`, `Openings`, `Tactics`, `Strategy`, `Endgames`), Track, and search query.
- **Practice vs. Coach Bot**: Free-play board with 3 AI levels (`beginner`, `intermediate`, `advanced`), undo, flip board, and move list.
- **Local Progress & Ranks**: Persisted in `localStorage` (`Pawn` → `Knight` → `Bishop` → `Rook` → `Queen` → `Master`), daily streak, XP, and track mastery bars.

## Live Web App & Android APK

- **Web (Laptop & Mobile Browser)**: https://rishuwrites.github.io/knightpath-chess-learn/
- **Android APK Download**: https://github.com/rishuwrites/knightpath-chess-learn/releases/latest
- **Install as App (PWA)**: Open the GitHub Pages link in Chrome/Edge (laptop or Android) or Safari (iOS) → **Install App** / **Add to Home Screen** for full offline play.

## Commands

```bash
npm install
npm run dev       # Start local dev server
npm run verify    # Verify every FEN, move, altMove, reply, and outcome with chess.js
npm run build     # Type-check and build production bundle
npm run preview   # Preview production build
```

## Notes on Content & `morluto/rea`

- All instructional writing, coach character artwork, SVG chess pieces, sound synthesis, and interactive positions are **100% original** (no copyrighted Chess.com lesson text, videos, brand assets, or paid content were scraped or copied).
- [`morluto/rea`](https://github.com/morluto/rea) (Reverse Engineer Anything) is a local MCP toolkit for inspecting binaries, Electron/JS bundles, and recorded HAR archives. For this public web app, the visible layout and curriculum outline were inspected directly in a browser without bypassing authentication or paywalls. If you ever inspect your own local build artifacts or HAR captures, you can optionally pair this repo with `npx rea-agents@latest setup`.
