export type TrackId = 'learn-to-play' | 'beginner' | 'intermediate' | 'advanced';

export type LessonCategory = 'Basics' | 'Openings' | 'Tactics' | 'Strategy' | 'Endgames';

export type PieceCode =
  | 'wK' | 'wQ' | 'wR' | 'wB' | 'wN' | 'wP'
  | 'bK' | 'bQ' | 'bR' | 'bB' | 'bN' | 'bP';

export type Color = 'w' | 'b';

export type ArrowColor = 'green' | 'orange' | 'blue' | 'red';

export interface BoardArrow {
  from: string;
  to: string;
  color?: ArrowColor;
}

export interface SquareHighlight {
  square: string;
  color: 'yellow' | 'green' | 'red' | 'blue' | 'orange' | 'purple';
}

export interface ChallengeMoveStep {
  /** Expected player move in UCI (e.g. "e2e4", "e7e8q") or SAN (e.g. "Nf3", "O-O") */
  move: string;
  /** Optional alternative accepted moves in UCI or SAN */
  altMoves?: string[];
  /** Optional automatic opponent reply move in UCI or SAN after the player plays correctly */
  reply?: string;
  /** Coach feedback shown right after this step (before next step or completion) */
  feedback?: string;
  /** Arrows displayed after the reply to guide the next move */
  nextArrows?: BoardArrow[];
}

export type ChallengeMode = 'standard' | 'sandbox';

/**
 * A single interactive challenge inside a lesson.
 *
 * - `mode: 'standard'` (default): Uses `chess.js` full rules engine. `fen` must be a valid FEN with both kings.
 * - `mode: 'sandbox'`: Used for "Learn To Play" star-capture drills (e.g., single White King on an empty board).
 *   Enforces exact geometric movement rules for the piece type + capturing all stars on `stars`.
 */
export interface LessonChallenge {
  id: string;
  mode?: ChallengeMode;
  /** Position FEN (for sandbox, only piece-placement field is required, e.g. "8/8/8/8/8/8/8/4K3") */
  fen: string;
  /** Orientation of the board */
  orientation?: 'white' | 'black';
  /** Coach prompt text for this challenge */
  prompt: string;
  /** Optional hint shown when player asks for a hint */
  hint?: string;
  /** Guide arrows shown when the challenge begins */
  arrows?: BoardArrow[];
  /** Highlighted squares shown when the challenge begins */
  highlights?: SquareHighlight[];
  /** Gold star targets (for sandbox mode: player captures stars by moving piece onto them) */
  stars?: string[];
  /** Required hero piece square in sandbox mode (if omitted, any piece of activeColor can move) */
  activeColor?: Color;
  /** Sandbox: if true, capture ALL stars to finish; otherwise capturing 1 star finishes */
  captureAllStars?: boolean;
  /** Sandbox: optional allowed moves filter (otherwise full geometric movement is allowed and free-roam works!) */
  sandboxAllowFreeRoam?: boolean;
  /** Optional custom success message */
  successText?: string;
  /** Optional custom wrong-move message */
  wrongText?: string;
  /** Standard mode: move sequence required to solve the challenge */
  solution?: ChallengeMoveStep[];
  /** Optional custom predicate description checked by verifier */
  expectOutcome?: 'checkmate' | 'check' | 'stalemate' | 'draw' | 'capture' | 'promotion' | 'castle' | 'en-passant' | 'any';
  /** Optional informational step where the user reads the concept and clicks Continue (no move required) */
  isConcept?: boolean;
  /** Auto-play a move when the user enters the challenge (e.g. showing opponent's last move like a pawn double push for en passant) */
  setupMove?: string;
}

export type LessonIcon =
  | 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
  | 'en-passant' | 'capture' | 'check' | 'shield' | 'checkmate' | 'castle'
  | 'scale' | 'retreat' | 'star' | 'swords' | 'promote' | 'draw'
  | 'center' | 'develop' | 'fork' | 'pin' | 'skewer' | 'trap' | 'discovery'
  | 'strategy' | 'endgame' | 'defense' | 'sacrifice' | 'trade' | 'tempo'
  | 'battery' | 'space' | 'graduation';

export interface Lesson {
  slug: string;
  title: string;
  trackId: TrackId;
  courseId: string;
  category: LessonCategory;
  icon: LessonIcon;
  summary: string;
  introFen: string;
  introArrows?: BoardArrow[];
  introHighlights?: SquareHighlight[];
  introText: string;
  completionText: string;
  badgePiece?: PieceCode;
  xp: number;
  estimatedMinutes: number;
  keyTakeaways: string[];
  challenges: LessonChallenge[];
}

export interface Course {
  id: string;
  trackId: TrackId;
  title: string;
  category: LessonCategory;
  description: string;
  lessons: Lesson[];
  sculpturePiece: PieceCode;
}

export interface TrackTheme {
  id: TrackId;
  name: string;
  shortName: string;
  subtitle: string;
  ratingRange: string;
  accentHex: string;
  accentDarkHex: string;
  accentSoftHex: string;
  tileBgHex: string;
  tileTopHex: string;
  tileBorderHex: string;
  bgPatternA: string;
  bgPatternB: string;
  courses: Course[];
}

export type BoardThemeId = 'green' | 'brown' | 'blue' | 'slate';

export interface UserPreferences {
  boardTheme: BoardThemeId;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  showCoordinates: boolean;
  showLegalDots: boolean;
}

export interface UserProgress {
  completedLessons: string[];
  completedGraduations: string[];
  attemptsByLesson: Record<string, number>;
  streakDays: number;
  lastActiveDate: string;
  xp: number;
  preferences: UserPreferences;
}
