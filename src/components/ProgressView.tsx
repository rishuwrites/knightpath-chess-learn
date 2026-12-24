import React from 'react';
import { Award, Flame, GraduationCap, RotateCcw, Trophy } from 'lucide-react';
import type { UserProgress } from '../types/curriculum';
import { ALL_COURSES, ALL_LESSONS, TRACKS } from '../data/curriculum';
import { getRankInfo } from '../lib/storage';

interface ProgressViewProps {
  progress: UserProgress;
  onResetProgress: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({ progress, onResetProgress }) => {
  const rank = getRankInfo(progress.xp);
  const completedSet = new Set(progress.completedLessons);
  const gradSet = new Set(progress.completedGraduations);
  const totalPct = Math.round((progress.completedLessons.length / Math.max(1, ALL_LESSONS.length)) * 100);

  return (
    <div className="flex-1 h-full overflow-y-auto custom-scroll p-5 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Your Progress</h1>
            <p className="text-sm text-[#b0ada8] mt-1">All progress is saved locally in your browser.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all completed lessons, graduations, and XP?')) {
                onResetProgress();
              }
            }}
            className="btn-3d-dark px-4 py-2 text-xs flex items-center gap-1.5 text-red-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Progress
          </button>
        </div>

        {/* Stat Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="bg-[#262421] border border-white/10 rounded-xl p-4">
            <Award className="w-5 h-5 text-amber-300 mb-2" />
            <div className="font-display text-2xl font-extrabold text-white">{rank.title}</div>
            <div className="text-xs text-[#b0ada8]">{progress.xp} Total XP</div>
          </div>
          <div className="bg-[#262421] border border-white/10 rounded-xl p-4">
            <GraduationCap className="w-5 h-5 text-sky-400 mb-2" />
            <div className="font-display text-2xl font-extrabold text-white">
              {progress.completedLessons.length}/{ALL_LESSONS.length}
            </div>
            <div className="text-xs text-[#b0ada8]">{totalPct}% Lessons Done</div>
          </div>
          <div className="bg-[#262421] border border-white/10 rounded-xl p-4">
            <Trophy className="w-5 h-5 text-[#95c95e] mb-2" />
            <div className="font-display text-2xl font-extrabold text-white">
              {progress.completedGraduations.length}/{ALL_COURSES.length}
            </div>
            <div className="text-xs text-[#b0ada8]">Course Exams Passed</div>
          </div>
          <div className="bg-[#262421] border border-white/10 rounded-xl p-4">
            <Flame className="w-5 h-5 text-orange-400 mb-2" />
            <div className="font-display text-2xl font-extrabold text-white">{progress.streakDays}</div>
            <div className="text-xs text-[#b0ada8]">Day Streak</div>
          </div>
        </div>

        {/* Track Mastery Bars */}
        <div className="space-y-4">
          {TRACKS.map((track) => {
            const lessons = track.courses.flatMap((c) => c.lessons);
            const done = lessons.filter((l) => completedSet.has(l.slug)).length;
            const pct = Math.round((done / Math.max(1, lessons.length)) * 100);
            const gradsDone = track.courses.filter((c) => gradSet.has(c.id)).length;

            return (
              <div
                key={track.id}
                className="bg-[#262421] border border-white/10 rounded-xl p-5"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: track.accentHex }} />
                    <h2 className="font-display text-base font-extrabold text-white">{track.name}</h2>
                    <span className="text-xs text-[#b0ada8]">({track.ratingRange})</span>
                  </div>
                  <span className="text-sm font-extrabold text-white">{pct}%</span>
                </div>
                <div className="h-3 rounded-full bg-[#3c3a37] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: track.accentHex }}
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-[#b0ada8] font-semibold">
                  <span>{done}/{lessons.length} lessons completed</span>
                  <span>{gradsDone}/{track.courses.length} graduations earned</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
