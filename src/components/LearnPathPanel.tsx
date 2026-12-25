import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Check,
  GraduationCap,
  List,
  Play,
  Swords,
  X,
} from 'lucide-react';
import type { Course, Lesson, PieceCode, TrackTheme, UserProgress } from '../types/curriculum';
import { TRACKS } from '../data/curriculum';
import { CoachAvatar } from './CoachAvatar';
import { PathIcon } from './PathIcon';
import { ChessPiece } from './ChessPieces';

interface LearnPathPanelProps {
  progress: UserProgress;
  nextLesson: Lesson;
  selectedLesson: Lesson;
  onPreviewLesson: (lesson: Lesson) => void;
  onOpenLesson: (lesson: Lesson) => void;
  onOpenGraduation: (course: Course) => void;
  onNavigate: (view: 'learn' | 'library' | 'practice' | 'progress') => void;
}

const ZIGZAG_OFFSETS = [-72, 0, 72, 0];

export const LearnPathPanel: React.FC<LearnPathPanelProps> = ({
  progress,
  nextLesson,
  selectedLesson,
  onPreviewLesson,
  onOpenLesson,
  onOpenGraduation,
  onNavigate,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeTileRef = useRef<HTMLButtonElement>(null);
  const [activeCourseTitle, setActiveCourseTitle] = useState<string>(TRACKS[0].courses[0].title);
  const [activeTrackAccent, setActiveTrackAccent] = useState<string>(TRACKS[0].accentHex);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const completedSet = useMemo(() => new Set(progress.completedLessons), [progress.completedLessons]);
  const gradSet = useMemo(() => new Set(progress.completedGraduations), [progress.completedGraduations]);

  const totalLessons = useMemo(
    () => TRACKS.reduce((acc, t) => acc + t.courses.reduce((s, c) => s + c.lessons.length, 0), 0),
    []
  );

  // Track which course header is currently in view for the sticky bottom bar
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const handleScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      const sections = container.querySelectorAll<HTMLElement>('[data-course-title]');
      let currentTitle = TRACKS[0].courses[0].title;
      let currentAccent = TRACKS[0].accentHex;
      sections.forEach((sec) => {
        const relTop = sec.getBoundingClientRect().top - containerTop;
        if (relTop <= 180) {
          currentTitle = sec.dataset.courseTitle ?? currentTitle;
          currentAccent = sec.dataset.trackAccent ?? currentAccent;
        }
      });
      setActiveCourseTitle(currentTitle);
      setActiveTrackAccent(currentAccent);
    };

    handleScroll();
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToActive = () => {
    activeTileRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const renderTrackSection = (track: TrackTheme) => {
    return (
      <section key={track.id} className="relative overflow-hidden">
        {/* Track Header */}
        <div
          className="px-5 py-4 border-y border-white/10 flex items-center justify-between"
          style={{
            background: `linear-gradient(135deg, ${track.bgPatternB} 0%, ${track.bgPatternA} 100%)`,
          }}
        >
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: track.accentHex }}
              />
              <h3 className="font-display text-lg font-extrabold text-white tracking-tight">
                {track.name}
              </h3>
            </div>
            <p className="text-xs text-white/70 mt-0.5">{track.subtitle}</p>
          </div>
          <span
            className="shrink-0 ml-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white/95 border border-white/15"
            style={{ backgroundColor: track.accentSoftHex }}
          >
            {track.ratingRange}
          </span>
        </div>

        {/* Courses inside track */}
        {track.courses.map((course, courseIdx) => {
          const courseCompletedCount = course.lessons.filter((l) => completedSet.has(l.slug)).length;
          const isGradDone = gradSet.has(course.id);
          const allCourseLessonsDone = courseCompletedCount === course.lessons.length;

          return (
            <div
              key={course.id}
              data-course-title={course.title}
              data-track-accent={track.accentHex}
              className="relative py-8 px-4"
              style={{
                backgroundColor: track.bgPatternA,
                backgroundImage: `linear-gradient(45deg, ${track.bgPatternB} 25%, transparent 25%), linear-gradient(-45deg, ${track.bgPatternB} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${track.bgPatternB} 75%), linear-gradient(-45deg, transparent 75%, ${track.bgPatternB} 75%)`,
                backgroundSize: '48px 48px',
                backgroundPosition: '0 0, 0 24px, 24px -24px, -24px 0',
              }}
            >
              {/* Course Pill Header */}
              <div className="relative z-10 flex items-center justify-between max-w-[340px] mx-auto mb-8 px-3.5 py-2 rounded-xl bg-black/35 border border-white/12 backdrop-blur-[2px]">
                <div>
                  <div className="font-display text-sm font-extrabold text-white leading-tight">
                    {course.title}
                  </div>
                  <div className="text-[11px] text-white/65 font-semibold">
                    {courseCompletedCount}/{course.lessons.length} lessons · {course.category}
                  </div>
                </div>
                <div className="w-12 h-1.5 rounded-full bg-black/40 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${(courseCompletedCount / course.lessons.length) * 100}%`,
                      backgroundColor: track.accentHex,
                    }}
                  />
                </div>
              </div>

              {/* Subtle 3D-style chess piece sculpture watermark */}
              <div
                className={`pointer-events-none absolute top-28 ${
                  courseIdx % 2 === 0 ? 'right-3' : 'left-3'
                } w-28 h-28 opacity-[0.16] drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]`}
              >
                <ChessPiece piece={course.sculpturePiece} />
              </div>

              {/* Winding Diamond Tile Path — crisp alternating diagonal checkerboard tiles with flanking chess piece sculptures */}
              <div className="relative z-10 flex flex-col items-center gap-3">
                {course.lessons.map((lesson, idx) => {
                  const offset = ZIGZAG_OFFSETS[idx % ZIGZAG_OFFSETS.length];
                  const isDone = completedSet.has(lesson.slug);
                  const isNext = nextLesson.slug === lesson.slug;
                  const isSelected = selectedLesson.slug === lesson.slug;
                  const sidePiece: PieceCode | null =
                    idx % 2 === 0
                      ? (['wN', 'wB', 'wR', 'wQ', 'wP', 'wK'] as PieceCode[])[Math.floor(idx / 2) % 6]
                      : null;
                  const pieceSideOffset = offset < 0 ? 72 : -72;

                  return (
                    <div key={lesson.slug} className="relative w-full flex items-center justify-center">
                      {/* Decorative 3D-style piece sitting in opposite checkerboard diamond */}
                      {sidePiece && (
                        <div
                          className="pointer-events-none absolute flex items-center justify-center w-[62px] h-[62px] opacity-85 drop-shadow-[0_10px_12px_rgba(0,0,0,0.45)]"
                          style={{ transform: `translateX(${pieceSideOffset}px)` }}
                        >
                          <div className="w-[52px] h-[52px]">
                            <ChessPiece piece={sidePiece} />
                          </div>
                        </div>
                      )}

                      <div
                        className="relative flex flex-col items-center"
                        style={{ transform: `translateX(${offset}px)` }}
                      >
                        {/* Floating "Next" speech-bubble tag on active lesson */}
                        {isNext && (
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 z-30 animate-float-bob pointer-events-none">
                            <div className="px-2.5 py-0.5 rounded-md bg-white text-[#262421] text-[11px] font-extrabold shadow-lg whitespace-nowrap relative">
                              Next
                              <span className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[5px] border-t-white" />
                            </div>
                          </div>
                        )}

                        <button
                          ref={isNext ? activeTileRef : undefined}
                          type="button"
                          onMouseEnter={() => onPreviewLesson(lesson)}
                          onClick={() => onOpenLesson(lesson)}
                          className={`group relative flex items-center justify-center w-[64px] h-[64px] cursor-pointer focus:outline-none ${
                            isNext ? 'animate-tile-glow' : ''
                          }`}
                          title={`${lesson.title} — ${lesson.summary}`}
                        >
                          {/* Isometric 3D Diamond */}
                          <div
                            className="absolute inset-0 rotate-45 rounded-[12px] transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
                            style={{
                              backgroundColor: isDone ? '#6ca83b' : track.tileBgHex,
                              transform: 'translateY(6px) rotate(45deg)',
                              boxShadow: '0 8px 16px rgba(0,0,0,0.4)',
                            }}
                          />
                          <div
                            className="absolute inset-0 rotate-45 rounded-[12px] border-[2.5px] transition-transform duration-150 group-hover:scale-105 group-active:translate-y-[3px]"
                            style={{
                              background: isDone
                                ? 'linear-gradient(135deg, #95c95e 0%, #6ba336 100%)'
                                : isNext || isSelected
                                ? `linear-gradient(135deg, ${track.tileBorderHex} 0%, ${track.tileTopHex} 55%, ${track.accentHex} 100%)`
                                : `linear-gradient(135deg, ${track.tileTopHex} 0%, ${track.accentDarkHex} 100%)`,
                              borderColor: isDone
                                ? '#d9f99d'
                                : isNext
                                ? '#ffffff'
                                : 'rgba(255,255,255,0.28)',
                            }}
                          />

                          {/* Center Icon */}
                          <div className="relative z-10 flex items-center justify-center">
                            <PathIcon icon={lesson.icon} className="w-6 h-6 text-white drop-shadow" />
                          </div>

                          {/* Completed mini check badge */}
                          {isDone && (
                            <span className="absolute -top-1 -right-1 z-20 w-5 h-5 rounded-full bg-white text-[#45753c] flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                        </button>

                        {/* Lesson Label */}
                        <span
                          className={`mt-2 text-[10.5px] font-bold px-2 py-0.5 rounded bg-black/50 backdrop-blur-[1px] text-center max-w-[130px] leading-tight ${
                            isNext ? 'text-white' : 'text-white/85'
                          }`}
                        >
                          {lesson.title}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* Graduation Checkpoint Tile */}
                <div className="relative flex flex-col items-center pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenGraduation(course)}
                    className="group relative flex items-center justify-center w-[70px] h-[70px] cursor-pointer focus:outline-none"
                    title={`${course.title} Graduation Checkpoint`}
                  >
                    <div
                      className="absolute inset-0 rotate-45 rounded-[14px]"
                      style={{
                        backgroundColor: isGradDone ? '#a16207' : '#2f2c28',
                        transform: 'translateY(7px) rotate(45deg)',
                        boxShadow: '0 10px 20px rgba(0,0,0,0.45)',
                      }}
                    />
                    <div
                      className="absolute inset-0 rotate-45 rounded-[14px] border-[3px] transition-transform duration-150 group-hover:scale-105"
                      style={{
                        background: isGradDone
                          ? 'linear-gradient(135deg, #fde047 0%, #eab308 100%)'
                          : allCourseLessonsDone
                          ? 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)'
                          : 'linear-gradient(135deg, #4b4741 0%, #302d29 100%)',
                        borderColor: isGradDone || allCourseLessonsDone ? '#fef08a' : 'rgba(255,255,255,0.28)',
                      }}
                    />
                    <div className="relative z-10">
                      <PathIcon
                        icon="graduation"
                        className={`w-7 h-7 ${
                          isGradDone || allCourseLessonsDone ? 'text-[#3a2604]' : 'text-white/90'
                        }`}
                      />
                    </div>
                  </button>
                  <span className="mt-3 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-black/50 text-amber-300">
                    {isGradDone ? 'Graduated!' : `${course.title} Exam`}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#262421] border-l border-white/10 relative">
      {/* Header */}
      <div className="shrink-0 px-5 pt-4 pb-3 border-b border-white/10 bg-[#262421]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/35 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-white leading-none">
                Learn
              </h1>
              <span className="text-[11px] text-[#b0ada8] font-semibold">
                {progress.completedLessons.length}/{totalLessons} lessons completed
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[11px] font-extrabold">
            {progress.xp} XP
          </span>
        </div>

        {/* Coach Bubble */}
        <div className="flex items-center gap-3.5">
          <CoachAvatar mood="happy" size={56} />
          <div className="coach-bubble px-3.5 py-2.5 text-[13px] font-semibold leading-snug flex-1">
            {selectedLesson.summary}
          </div>
        </div>
      </div>

      {/* Scrollable Diamond Tile Path */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scroll">
        {TRACKS.map(renderTrackSection)}
      </div>

      {/* Learn Drawer Menu (opened from footer list button) */}
      {drawerOpen && (
        <div className="absolute bottom-[74px] left-3 right-3 z-40 rounded-xl bg-[#2d2b28] border border-white/15 shadow-2xl p-2 animate-modal-in">
          <div className="flex items-center justify-between px-3 py-1.5 mb-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#b0ada8]">
              Quick Jump
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="text-[#b0ada8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onOpenLesson(nextLesson);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left text-sm font-bold text-white cursor-pointer"
          >
            <Play className="w-4 h-4 text-[#81b64c]" />
            Next Lesson: {nextLesson.title}
          </button>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onNavigate('practice');
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left text-sm font-bold text-white cursor-pointer"
          >
            <Swords className="w-4 h-4 text-amber-400" />
            Play Coach Bot
          </button>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onNavigate('library');
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left text-sm font-bold text-white cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-sky-400" />
            Lesson Library (58 Lessons)
          </button>
        </div>
      )}

      {/* Sticky Bottom Footer Bar */}
      <div className="shrink-0 px-4 py-3 bg-[#1f1e1b] border-t border-white/10 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="btn-3d-dark w-11 h-11 flex items-center justify-center shrink-0"
          title="Open Learn menu"
        >
          <List className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider truncate" style={{ color: activeTrackAccent }}>
            Current Course
          </div>
          <div className="font-display text-sm font-extrabold text-white truncate">
            {activeCourseTitle}
          </div>
        </div>

        <button
          type="button"
          onClick={scrollToActive}
          className="btn-3d-dark w-10 h-11 flex items-center justify-center shrink-0"
          title="Jump to active lesson"
        >
          <ArrowUp className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onOpenLesson(nextLesson)}
          className="btn-3d-green px-4 h-11 text-sm whitespace-nowrap flex items-center gap-1.5 shrink-0"
        >
          Next Lesson
        </button>
      </div>
    </div>
  );
};
