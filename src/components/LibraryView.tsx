import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Search } from 'lucide-react';
import type { Lesson, LessonCategory, TrackId, UserProgress } from '../types/curriculum';
import { ALL_LESSONS, TRACKS, getTrackById } from '../data/curriculum';
import { getRankInfo } from '../lib/storage';
import { PathIcon } from './PathIcon';

interface LibraryViewProps {
  progress: UserProgress;
  onOpenLesson: (lesson: Lesson) => void;
}

const CATEGORIES: Array<'All' | LessonCategory> = ['All', 'Basics', 'Openings', 'Tactics', 'Strategy', 'Endgames'];
const TRACK_FILTERS: Array<{ id: 'all' | TrackId; label: string }> = [
  { id: 'all', label: 'All Tracks' },
  { id: 'learn-to-play', label: 'Learn To Play' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

export const LibraryView: React.FC<LibraryViewProps> = ({ progress, onOpenLesson }) => {
  const [category, setCategory] = useState<'All' | LessonCategory>('All');
  const [trackFilter, setTrackFilter] = useState<'all' | TrackId>('all');
  const [search, setSearch] = useState('');

  const completedSet = useMemo(() => new Set(progress.completedLessons), [progress.completedLessons]);
  const rank = getRankInfo(progress.xp);
  const rankPct = Math.min(100, ((progress.xp - rank.minXp) / Math.max(1, rank.nextXp - rank.minXp)) * 100);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_LESSONS.filter((l) => {
      if (category !== 'All' && l.category !== category) return false;
      if (trackFilter !== 'all' && l.trackId !== trackFilter) return false;
      if (q && !l.title.toLowerCase().includes(q) && !l.summary.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, trackFilter, search]);

  return (
    <div className="flex-1 h-full overflow-y-auto custom-scroll p-5 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header + Learning Rank Widget */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              Lesson Library
            </h1>
            <p className="text-sm text-[#b0ada8] mt-1">
              Explore all {ALL_LESSONS.length} interactive lessons across {TRACKS.length} mastery tracks.
            </p>
          </div>

          <div className="bg-[#262421] border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3 min-w-[240px]">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-white">Rank: {rank.title}</span>
                <span className="text-amber-300">{progress.xp}/{rank.nextXp} XP</span>
              </div>
              <div className="h-2 rounded-full bg-[#3c3a37] mt-1.5 overflow-hidden">
                <div className="h-full bg-[#81b64c] rounded-full transition-all" style={{ width: `${rankPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#81b64c] text-white shadow'
                  : 'bg-[#262421] text-[#c7c4bf] hover:bg-[#34312d] border border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Track Filter + Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#b0ada8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lessons (e.g., Fork, Castling, Queen)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#262421] border border-white/10 text-sm text-white placeholder:text-[#8c8984] focus:outline-none focus:border-[#81b64c]"
            />
          </div>
          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as 'all' | TrackId)}
            className="px-3 py-2.5 rounded-lg bg-[#262421] border border-white/10 text-sm font-semibold text-white focus:outline-none focus:border-[#81b64c] cursor-pointer"
          >
            {TRACK_FILTERS.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#262421]">
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Lesson Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((lesson) => {
            const track = getTrackById(lesson.trackId);
            const isDone = completedSet.has(lesson.slug);
            return (
              <button
                key={lesson.slug}
                type="button"
                onClick={() => onOpenLesson(lesson)}
                className="group text-left bg-[#262421] hover:bg-[#2e2c28] border border-white/10 hover:border-white/25 rounded-xl p-4 transition-all flex flex-col gap-3 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: track.accentSoftHex, border: `1px solid ${track.accentHex}55` }}
                  >
                    <PathIcon icon={lesson.icon} className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isDone && <CheckCircle2 className="w-4 h-4 text-[#81b64c]" />}
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: track.accentDarkHex }}
                    >
                      {track.shortName}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-base font-extrabold text-white group-hover:text-[#95c95e] transition-colors">
                    {lesson.title}
                  </h3>
                  <p className="text-xs text-[#b0ada8] mt-1 line-clamp-2 leading-relaxed">
                    {lesson.summary}
                  </p>
                </div>

                <div className="mt-auto pt-2 border-t border-white/8 flex items-center justify-between text-[11px] font-bold text-[#9c9994]">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {lesson.estimatedMinutes} min · {lesson.challenges.length} puzzles
                  </span>
                  <span className="text-amber-300">+{lesson.xp} XP</span>
                </div>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12 text-[#b0ada8] text-sm">
            No lessons match your filter. Try clearing the search box.
          </div>
        )}
      </div>
    </div>
  );
};
