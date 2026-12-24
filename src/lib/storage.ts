import type { UserPreferences, UserProgress } from '../types/curriculum';

const STORAGE_KEY = 'knightpath_progress_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  boardTheme: 'green',
  soundEnabled: true,
  voiceEnabled: true,
  showCoordinates: true,
  showLegalDots: true,
};

export function createInitialProgress(): UserProgress {
  return {
    completedLessons: [],
    completedGraduations: [],
    attemptsByLesson: {},
    streakDays: 1,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    xp: 0,
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const base = createInitialProgress();
    return {
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      completedGraduations: Array.isArray(parsed.completedGraduations) ? parsed.completedGraduations : [],
      attemptsByLesson: parsed.attemptsByLesson && typeof parsed.attemptsByLesson === 'object' ? parsed.attemptsByLesson : {},
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 1,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : base.lastActiveDate,
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function updateStreak(progress: UserProgress): UserProgress {
  const today = new Date().toISOString().slice(0, 10);
  if (progress.lastActiveDate === today) return progress;
  const last = new Date(progress.lastActiveDate + 'T00:00:00Z').getTime();
  const now = new Date(today + 'T00:00:00Z').getTime();
  const diffDays = Math.round((now - last) / 86400000);
  return {
    ...progress,
    lastActiveDate: today,
    streakDays: diffDays === 1 ? progress.streakDays + 1 : 1,
  };
}

export interface RankInfo {
  title: string;
  minXp: number;
  nextXp: number;
  level: number;
}

const RANKS: Array<{ title: string; minXp: number }> = [
  { title: 'Pawn', minXp: 0 },
  { title: 'Knight', minXp: 250 },
  { title: 'Bishop', minXp: 650 },
  { title: 'Rook', minXp: 1200 },
  { title: 'Queen', minXp: 1900 },
  { title: 'Master', minXp: 2600 },
];

export function getRankInfo(xp: number): RankInfo {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1] ?? { title: 'Grandmaster', minXp: current.minXp + 500 };
  return {
    title: current.title,
    minXp: current.minXp,
    nextXp: next.minXp,
    level: idx + 1,
  };
}
