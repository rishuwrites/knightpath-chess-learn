import type { Course, Lesson, TrackId, TrackTheme } from '../types/curriculum';
import { LEARN_TO_PLAY_LESSONS } from './learnToPlay';
import { BEGINNER_LESSONS } from './beginner';
import { INTERMEDIATE_LESSONS } from './intermediate';
import { ADVANCED_LESSONS } from './advanced';

const byCourse = (list: Lesson[], courseId: string) => list.filter((l) => l.courseId === courseId);

export const TRACKS: TrackTheme[] = [
  {
    id: 'learn-to-play',
    name: 'Learn To Play',
    shortName: 'Learn To Play',
    subtitle: 'Absolute basics — piece moves, captures, check, checkmate & special rules.',
    ratingRange: 'New to Chess',
    accentHex: '#0ea5b7',
    accentDarkHex: '#0a7280',
    accentSoftHex: 'rgba(14, 165, 183, 0.22)',
    tileBgHex: '#0d7e8d',
    tileTopHex: '#1ab8cc',
    tileBorderHex: '#5eead4',
    bgPatternA: '#1d4047',
    bgPatternB: '#224c54',
    courses: [
      {
        id: 'learn-to-play-basics',
        trackId: 'learn-to-play',
        title: 'Learn To Play',
        category: 'Basics',
        description: 'Master how every piece moves, capturing, special rules, check, and checkmate.',
        sculpturePiece: 'wK',
        lessons: LEARN_TO_PLAY_LESSONS,
      },
    ],
  },
  {
    id: 'beginner',
    name: 'Beginner',
    shortName: 'Beginner',
    subtitle: 'Play smarter games — piece values, free pieces, defending, promotion & draws.',
    ratingRange: '0 – 800',
    accentHex: '#81b64c',
    accentDarkHex: '#4f7c2b',
    accentSoftHex: 'rgba(129, 182, 76, 0.22)',
    tileBgHex: '#4e7a2b',
    tileTopHex: '#81b64c',
    tileBorderHex: '#bef264',
    bgPatternA: '#2c3d22',
    bgPatternB: '#354a28',
    courses: [
      {
        id: 'playing-the-game',
        trackId: 'beginner',
        title: 'Playing The Game',
        category: 'Basics',
        description: 'Build reliable habits: counting captures, retreating safely, promotion, and mate.',
        sculpturePiece: 'wN',
        lessons: BEGINNER_LESSONS,
      },
    ],
  },
  {
    id: 'intermediate',
    name: 'Intermediate',
    shortName: 'Intermediate',
    subtitle: 'Opening principles, core tactics, piece strategy & practical endgames.',
    ratingRange: '800 – 1400',
    accentHex: '#e58f2a',
    accentDarkHex: '#a35d11',
    accentSoftHex: 'rgba(229, 143, 42, 0.22)',
    tileBgHex: '#a85f10',
    tileTopHex: '#f09a32',
    tileBorderHex: '#fdba74',
    bgPatternA: '#4a321b',
    bgPatternB: '#593b1f',
    courses: [
      {
        id: 'inter-openings',
        trackId: 'intermediate',
        title: 'Openings',
        category: 'Openings',
        description: 'Control the center, develop harmoniously, and castle early.',
        sculpturePiece: 'wP',
        lessons: byCourse(INTERMEDIATE_LESSONS, 'inter-openings'),
      },
      {
        id: 'inter-tactics',
        trackId: 'intermediate',
        title: 'Tactics',
        category: 'Tactics',
        description: 'Forks, pins, skewers, trapped pieces, and discovered attacks.',
        sculpturePiece: 'wN',
        lessons: byCourse(INTERMEDIATE_LESSONS, 'inter-tactics'),
      },
      {
        id: 'inter-strategy',
        trackId: 'intermediate',
        title: 'Strategy',
        category: 'Strategy',
        description: 'Unlock the hidden strengths of pawns, bishops, rooks, knights, and queens.',
        sculpturePiece: 'wB',
        lessons: byCourse(INTERMEDIATE_LESSONS, 'inter-strategy'),
      },
      {
        id: 'inter-endgames',
        trackId: 'intermediate',
        title: 'Endgames',
        category: 'Endgames',
        description: 'Passed pawns, stopping promotion, and Queen + King checkmates.',
        sculpturePiece: 'wQ',
        lessons: byCourse(INTERMEDIATE_LESSONS, 'inter-endgames'),
      },
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced',
    shortName: 'Advanced',
    subtitle: 'Dynamic openings, deep tactics, positional mastery & technical endgames.',
    ratingRange: '1400+',
    accentHex: '#8b5cf6',
    accentDarkHex: '#5b34b0',
    accentSoftHex: 'rgba(139, 92, 246, 0.22)',
    tileBgHex: '#5c36b0',
    tileTopHex: '#9366f9',
    tileBorderHex: '#c4b5fd',
    bgPatternA: '#2f234a',
    bgPatternB: '#382a59',
    courses: [
      {
        id: 'adv-openings',
        trackId: 'advanced',
        title: 'Advanced Openings',
        category: 'Openings',
        description: 'Strike in the center, develop with tempo, and keep enemy kings trapped.',
        sculpturePiece: 'wP',
        lessons: byCourse(ADVANCED_LESSONS, 'adv-openings'),
      },
      {
        id: 'adv-tactics',
        trackId: 'advanced',
        title: 'Advanced Tactics',
        category: 'Tactics',
        description: 'Removing the defender, zwischenzugs, stubborn defense, and sacrifices.',
        sculpturePiece: 'wQ',
        lessons: byCourse(ADVANCED_LESSONS, 'adv-tactics'),
      },
      {
        id: 'adv-strategy',
        trackId: 'advanced',
        title: 'Advanced Strategy',
        category: 'Strategy',
        description: 'Smart trades, chess tempo, piece batteries, and seizing space.',
        sculpturePiece: 'wB',
        lessons: byCourse(ADVANCED_LESSONS, 'adv-strategy'),
      },
      {
        id: 'adv-endgames',
        trackId: 'advanced',
        title: 'Advanced Endgames',
        category: 'Endgames',
        description: 'Opposition, simplifying cleanly, active kings, and Rook + King checkmate.',
        sculpturePiece: 'wR',
        lessons: byCourse(ADVANCED_LESSONS, 'adv-endgames'),
      },
    ],
  },
];

export const ALL_COURSES: Course[] = TRACKS.flatMap((t) => t.courses);

export const ALL_LESSONS: Lesson[] = ALL_COURSES.flatMap((c) => c.lessons);

export function getLessonBySlug(slug: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.slug === slug);
}

export function getCourseById(courseId: string): Course | undefined {
  return ALL_COURSES.find((c) => c.id === courseId);
}

export function getTrackById(trackId: TrackId): TrackTheme {
  return TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
}

export function getNextLesson(currentSlug: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.slug === currentSlug);
  if (idx === -1 || idx + 1 >= ALL_LESSONS.length) return undefined;
  return ALL_LESSONS[idx + 1];
}

export function getFirstIncompleteLesson(completedSlugs: string[]): Lesson {
  const set = new Set(completedSlugs);
  return ALL_LESSONS.find((l) => !set.has(l.slug)) ?? ALL_LESSONS[0];
}

/**
 * Generates a 3-challenge graduation mastery checkpoint from the lessons inside a course.
 */
export function buildGraduationChallenges(courseId: string) {
  const course = getCourseById(courseId);
  if (!course) return [];
  const pool = course.lessons.flatMap((l) =>
    l.challenges.map((ch) => ({
      ...ch,
      id: `grad-${courseId}-${ch.id}`,
    }))
  );
  if (pool.length <= 3) return pool;
  const picks = [
    pool[0],
    pool[Math.floor(pool.length / 2)],
    pool[pool.length - 1],
  ];
  return picks;
}
