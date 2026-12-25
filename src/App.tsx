import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  GraduationCap,
  Settings,
  Swords,
} from 'lucide-react';
import type { Course, Lesson, UserPreferences, UserProgress } from './types/curriculum';
import {
  buildGraduationChallenges,
  getFirstIncompleteLesson,
  getTrackById,
} from './data/curriculum';
import {
  createInitialProgress,
  getRankInfo,
  loadProgress,
  saveProgress,
  updateStreak,
} from './lib/storage';
import { sounds } from './lib/audio';
import { voice } from './lib/voice';
import { ChessBoard } from './components/ChessBoard';
import { LearnPathPanel } from './components/LearnPathPanel';
import { LessonPlayer, type ActiveSession } from './components/LessonPlayer';
import { LibraryView } from './components/LibraryView';
import { PracticeView } from './components/PracticeView';
import { ProgressView } from './components/ProgressView';
import { SettingsModal } from './components/SettingsModal';

type AppView = 'learn' | 'library' | 'practice' | 'progress';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function lessonToSession(lesson: Lesson): ActiveSession {
  const track = getTrackById(lesson.trackId);
  return {
    kind: 'lesson',
    lesson,
    title: lesson.title,
    subtitle: `${track.name} · ${lesson.category}`,
    trackId: lesson.trackId,
    icon: lesson.icon,
    badgePiece: lesson.badgePiece ?? 'wK',
    introFen: lesson.introFen,
    introArrows: lesson.introArrows,
    introHighlights: lesson.introHighlights,
    introText: lesson.introText,
    completionText: lesson.completionText,
    keyTakeaways: lesson.keyTakeaways,
    xp: lesson.xp,
    challenges: lesson.challenges,
  };
}

function graduationToSession(course: Course): ActiveSession {
  const track = getTrackById(course.trackId);
  const challenges = buildGraduationChallenges(course.id);
  return {
    kind: 'graduation',
    course,
    title: `${course.title} Exam`,
    subtitle: `${track.name} · Graduation Checkpoint`,
    trackId: course.trackId,
    icon: 'graduation',
    badgePiece: course.sculpturePiece,
    introFen: challenges[0]?.fen ?? START_FEN,
    introText: `Ready to graduate from ${course.title}? Solve these ${challenges.length} mastery challenges to earn your golden trophy!`,
    completionText: `You graduated from ${course.title}! That golden diamond is yours.`,
    keyTakeaways: [
      `Completed mastery review for ${course.title}.`,
      'Keep practicing by jumping to the next course or playing Coach Alex!',
    ],
    xp: 75,
    challenges,
  };
}

export function App() {
  const [progress, setProgress] = useState<UserProgress>(() => updateStreak(loadProgress()));
  const [view, setView] = useState<AppView>('learn');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const nextLesson = useMemo(
    () => getFirstIncompleteLesson(progress.completedLessons),
    [progress.completedLessons]
  );
  const [previewLesson, setPreviewLesson] = useState<Lesson>(nextLesson);

  useEffect(() => {
    setPreviewLesson(nextLesson);
  }, [nextLesson]);

  useEffect(() => {
    sounds.enabled = progress.preferences.soundEnabled;
    voice.enabled = progress.preferences.voiceEnabled;
    if (!progress.preferences.voiceEnabled) {
      voice.stop();
    }
    saveProgress(progress);
  }, [progress]);

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setProgress((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  };

  const handleCompleteSession = (session: ActiveSession) => {
    setProgress((prev) => {
      if (session.kind === 'lesson' && session.lesson) {
        const alreadyDone = prev.completedLessons.includes(session.lesson.slug);
        return {
          ...prev,
          completedLessons: alreadyDone
            ? prev.completedLessons
            : [...prev.completedLessons, session.lesson.slug],
          attemptsByLesson: {
            ...prev.attemptsByLesson,
            [session.lesson.slug]: (prev.attemptsByLesson[session.lesson.slug] ?? 0) + 1,
          },
          xp: prev.xp + (alreadyDone ? 10 : session.xp),
        };
      }
      if (session.kind === 'graduation' && session.course) {
        const alreadyDone = prev.completedGraduations.includes(session.course.id);
        return {
          ...prev,
          completedGraduations: alreadyDone
            ? prev.completedGraduations
            : [...prev.completedGraduations, session.course.id],
          xp: prev.xp + (alreadyDone ? 15 : session.xp),
        };
      }
      return prev;
    });
  };

  const handleOpenLesson = (lesson: Lesson) => {
    setActiveSession(lessonToSession(lesson));
    setView('learn');
  };

  const handleOpenGraduation = (course: Course) => {
    setActiveSession(graduationToSession(course));
    setView('learn');
  };

  const handleNavigate = (target: AppView) => {
    setActiveSession(null);
    setView(target);
  };

  const rank = getRankInfo(progress.xp);

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'learn', label: 'Learn', icon: <GraduationCap className="w-5 h-5" /> },
    { id: 'library', label: 'Library', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'practice', label: 'Practice', icon: <Swords className="w-5 h-5" /> },
    { id: 'progress', label: 'Progress', icon: <Award className="w-5 h-5" /> },
  ];

  return (
    <div className="h-[100dvh] w-[100dvw] overflow-hidden flex flex-col md:flex-row bg-[#21201d] text-[#f5f5f5] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {/* Left Vertical Navigation Rail (Desktop) */}
      <aside className="hidden md:flex flex-col w-[164px] shrink-0 bg-[#21201d] border-r border-white/8 py-4 px-2.5 select-none">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavigate('learn')}
          className="flex items-center gap-2 px-2.5 py-2 mb-5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer text-left"
        >
          <div className="w-8 h-8 rounded-lg bg-[#81b64c] shadow-[0_3px_0_#45753c] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="currentColor">
              <path d="M8 20v-1.8c.5-2.6 1.8-4.4 3.8-5.7-.9.5-2 .8-3.1.9-1.1.1-1.9-.6-1.9-1.7 0-.8.4-1.6 1.1-2.3 1-1.2 2.4-2.4 3.3-3.6L11.5 4l2 1.5c2.6.2 5 2 6 4.7.8 2.2.8 5.2.4 7.8v2H8z" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-extrabold text-white leading-none">
              KnightPath
            </div>
            <div className="text-[10px] font-bold text-[#95c95e] mt-0.5">
              Learn Chess
            </div>
          </div>
        </button>

        {/* Main Nav Items */}
        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/10 text-white shadow-inner'
                    : 'text-[#b0ada8] hover:text-white hover:bg-white/5'
                }`}
              >
                <span className={active ? 'text-[#81b64c]' : ''}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Rank Pill + Settings */}
        <div className="space-y-2 pt-3 border-t border-white/10">
          <div className="px-2.5 py-2 rounded-lg bg-[#2a2824] border border-white/8">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              {rank.title}
            </div>
            <div className="text-xs font-bold text-white/90">{progress.xp} XP</div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-[#b0ada8] hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        {view === 'learn' && activeSession ? (
          <LessonPlayer
            session={activeSession}
            preferences={progress.preferences}
            onToggleSound={() => updatePreferences({ soundEnabled: !progress.preferences.soundEnabled })}
            onToggleVoice={() => updatePreferences({ voiceEnabled: !progress.preferences.voiceEnabled })}
            onOpenSettings={() => setSettingsOpen(true)}
            onComplete={handleCompleteSession}
            onExit={() => {
              voice.stop();
              setActiveSession(null);
            }}
            onOpenNextLesson={handleOpenLesson}
          />
        ) : view === 'learn' ? (
          <div className="flex-1 h-full min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_430px] grid-rows-[minmax(0,1fr)] overflow-hidden">
            {/* Center Preview Chessboard */}
            <div className="hidden lg:flex flex-col items-center justify-center p-4 xl:p-6 bg-[#302e2b] min-h-0 overflow-hidden">
              <div className="w-full max-w-[min(620px,calc(100vh-110px))]">
                <ChessBoard
                  fen={previewLesson.introFen}
                  interactive={false}
                  boardTheme={progress.preferences.boardTheme}
                  showCoordinates={progress.preferences.showCoordinates}
                  showLegalDots={false}
                  arrows={previewLesson.introArrows}
                  highlights={previewLesson.introHighlights}
                  onOpenSettings={() => setSettingsOpen(true)}
                  maxWidthClass="max-w-full"
                />
                <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#b0ada8] font-semibold">
                  <span>
                    Previewing:{' '}
                    <strong className="text-white">{previewLesson.title}</strong>
                  </span>
                  <span className="text-[#95c95e]">
                    {getTrackById(previewLesson.trackId).name} · +{previewLesson.xp} XP
                  </span>
                </div>
              </div>
            </div>

            {/* Right Winding Learn Path Panel */}
            <div className="h-full min-h-0 overflow-hidden">
              <LearnPathPanel
                progress={progress}
                nextLesson={nextLesson}
                selectedLesson={previewLesson}
                onPreviewLesson={setPreviewLesson}
                onOpenLesson={handleOpenLesson}
                onOpenGraduation={handleOpenGraduation}
                onNavigate={handleNavigate}
              />
            </div>
          </div>
        ) : view === 'library' ? (
          <LibraryView progress={progress} onOpenLesson={handleOpenLesson} />
        ) : view === 'practice' ? (
          <PracticeView
            boardTheme={progress.preferences.boardTheme}
            showCoordinates={progress.preferences.showCoordinates}
            showLegalDots={progress.preferences.showLegalDots}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : (
          <ProgressView
            progress={progress}
            onResetProgress={() => setProgress(createInitialProgress())}
          />
        )}
      </main>

      {/* Mobile Bottom Nav — hidden inside active lesson player for maximum focus & breathing room */}
      {!(view === 'learn' && activeSession) && (
        <nav className="md:hidden shrink-0 bg-[#21201d] border-t border-white/10 grid grid-cols-5 h-14">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                  active ? 'text-[#81b64c]' : 'text-[#b0ada8]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-[#b0ada8] cursor-pointer"
          >
            <Settings className="w-5 h-5" />
            Settings
          </button>
        </nav>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          preferences={progress.preferences}
          onChange={updatePreferences}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
