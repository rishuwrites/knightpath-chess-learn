import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  GraduationCap,
  Lightbulb,
  MessageSquareText,
  MicOff,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LessonIcon, PieceCode } from '../types/curriculum';
import { CoachAvatar, type CoachMood } from './CoachAvatar';
import { ChessPiece } from './ChessPieces';
import { PathIcon } from './PathIcon';
import { voice } from '../lib/voice';

export type LessonStage = 'intro' | 'playing' | 'challenge-done' | 'complete';

interface LessonPlayerPanelProps {
  title: string;
  subtitle?: string;
  icon: LessonIcon;
  badgePiece: PieceCode;
  xp?: number;
  isGraduation?: boolean;
  stage: LessonStage;
  challengeIndex: number;
  totalChallenges: number;
  coachMessage: string;
  coachMood: CoachMood;
  hintText?: string;
  hintVisible: boolean;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  accentHex: string;
  keyTakeaways?: string[];
  canShowSolution: boolean;
  nextButtonLabel: string;
  onBack: () => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onReplayVoice: () => void;
  onOpenSettings?: () => void;
  onToggleHint: () => void;
  onShowSolution: () => void;
  onRetry: () => void;
  onRestartLesson?: () => void;
  onPrimaryAction: () => void;
}

export const LessonPlayerPanel: React.FC<LessonPlayerPanelProps> = ({
  title,
  subtitle,
  icon,
  badgePiece,
  xp,
  isGraduation = false,
  stage,
  challengeIndex,
  totalChallenges,
  coachMessage,
  coachMood,
  hintText,
  hintVisible,
  soundEnabled,
  voiceEnabled,
  accentHex,
  keyTakeaways = [],
  canShowSolution,
  nextButtonLabel,
  onBack,
  onToggleSound,
  onToggleVoice,
  onReplayVoice,
  onOpenSettings,
  onToggleHint,
  onShowSolution,
  onRetry,
  onRestartLesson,
  onPrimaryAction,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return voice.onSpeakingChange(setIsSpeaking);
  }, []);

  // Always reset inner scroll to top when moving between intro / challenges / completion
  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [stage, challengeIndex]);

  const completedCount =
    stage === 'complete'
      ? totalChallenges
      : stage === 'challenge-done'
      ? challengeIndex + 1
      : stage === 'intro'
      ? 0
      : challengeIndex;

  const progressPct = totalChallenges > 0 ? Math.min(100, (completedCount / totalChallenges) * 100) : 0;

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#262421] border-l border-white/10 overflow-hidden">
      {/* Top Bar */}
      <div className="shrink-0 px-3.5 py-2.5 sm:px-4 sm:py-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-[#21201d]">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-lg hover:bg-white/10 text-[#b0ada8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          title="Back to Learn path"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <GraduationCap className="w-5 h-5 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-lg font-extrabold text-white truncate leading-tight">
              {stage === 'complete' ? (isGraduation ? 'Exam Passed' : 'Lesson Complete') : title}
            </h1>
            {subtitle && (
              <div className="text-[11px] font-bold truncate" style={{ color: accentHex }}>
                {stage === 'complete' ? title : subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleVoice}
            className={`w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer ${
              voiceEnabled ? 'text-[#95c95e]' : 'text-[#7d7a75]'
            }`}
            title={voiceEnabled ? 'Mute Coach Voice' : 'Enable Coach Voice'}
          >
            {voiceEnabled ? <MessageSquareText className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="w-9 h-9 rounded-lg hover:bg-white/10 text-[#b0ada8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title={soundEnabled ? 'Mute Board Sounds' : 'Enable Board Sounds'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-9 h-9 rounded-lg hover:bg-white/10 text-[#b0ada8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Board Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div ref={scrollBodyRef} className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-5 flex flex-col gap-4">
        {/* Clean Mobile-Only Hero Banner on Lesson Complete (since dimmed board is hidden on phones) */}
        {stage === 'complete' && (
          <div className="lg:hidden rounded-2xl bg-gradient-to-b from-[#333c29] to-[#282622] border border-[#81b64c]/35 px-4 py-5 flex flex-col items-center text-center animate-modal-in">
            <div className="relative w-24 h-24 flex items-center justify-center mb-2 animate-float-bob">
              <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_20px_rgba(250,204,21,0.5)]">
                <defs>
                  <linearGradient id="mobileCompleteStar" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="55%" stopColor="#facc15" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                </defs>
                <path
                  d="M50 4l13.2 26.8L92.8 35 71.4 55.9l5 29.5L50 71.5 23.6 85.4l5-29.5L7.2 35l29.6-4.2L50 4z"
                  fill="url(#mobileCompleteStar)"
                  stroke="#92400e"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="absolute w-12 h-12 -mt-2">
                <ChessPiece piece={badgePiece} />
              </div>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
              {title}
            </h2>
            <p className="text-sm font-bold text-[#95c95e] mt-0.5">
              {isGraduation ? 'Course Exam Passed!' : 'Lesson Complete!'}
            </p>
            {xp !== undefined && xp > 0 && (
              <div className="mt-2.5 px-3.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold tracking-wide uppercase">
                +{xp} XP Earned
              </div>
            )}
          </div>
        )}

        {/* Coach Avatar + White Speech Bubble */}
        <div className="flex items-start gap-3">
          <div
            className={`relative rounded-2xl shrink-0 transition-all ${
              isSpeaking ? 'ring-2 ring-[#81b64c] ring-offset-2 ring-offset-[#262421]' : ''
            }`}
          >
            <CoachAvatar mood={coachMood} size={stage === 'complete' ? 56 : 62} />
            {isSpeaking && (
              <span className="absolute -bottom-1 -right-1 flex items-center gap-[2px] px-1.5 py-0.5 rounded-full bg-[#81b64c] shadow">
                <span className="w-[3px] h-2 bg-white rounded-full animate-pulse" />
                <span className="w-[3px] h-3 bg-white rounded-full animate-pulse [animation-delay:120ms]" />
                <span className="w-[3px] h-2 bg-white rounded-full animate-pulse [animation-delay:240ms]" />
              </span>
            )}
          </div>
          <div className="coach-bubble flex-1 px-3.5 py-3 pr-9 text-[14px] sm:text-[15px] font-semibold leading-snug">
            {coachMessage}
            <button
              type="button"
              onClick={onReplayVoice}
              title="Listen to Coach Alex"
              className="absolute top-2 right-2 w-6 h-6 rounded-full hover:bg-black/10 text-[#5c5954] hover:text-[#262421] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hint Box */}
        {hintVisible && hintText && stage === 'playing' && (
          <div className="rounded-xl bg-amber-500/12 border border-amber-400/35 px-3.5 py-2.5 flex items-start gap-2.5 animate-modal-in">
            <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-100 leading-relaxed">
              <strong className="text-amber-300">Hint: </strong>
              {hintText}
            </div>
          </div>
        )}

        {/* Challenge Progress Bar with Isometric Diamond Badge */}
        <div>
          <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-white mb-1.5">
            <span>
              {stage === 'complete'
                ? `Completed ${totalChallenges}/${totalChallenges} Challenges`
                : `Challenge ${Math.min(totalChallenges, stage === 'intro' ? 1 : challengeIndex + 1)}/${totalChallenges}`}
            </span>
            <span className="text-xs text-[#95c95e] font-bold">
              {Math.round(progressPct)}%
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-3.5 rounded-full bg-[#3c3a37] overflow-hidden p-[2px]">
              <div
                className="h-full rounded-full bg-[#81b64c] transition-all duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
              <div
                className="absolute inset-0 rotate-45 rounded-[6px] border-2"
                style={{
                  backgroundColor: stage === 'complete' ? '#81b64c' : '#3c3a37',
                  borderColor: stage === 'complete' ? '#d9f99d' : 'rgba(255,255,255,0.2)',
                }}
              />
              <PathIcon
                icon={icon}
                className={`relative z-10 w-4 h-4 ${stage === 'complete' ? 'text-white' : 'text-white/75'}`}
              />
            </div>
          </div>
        </div>

        {/* Utility Controls (Hint / Solution / Retry) */}
        {stage === 'playing' && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onToggleHint}
              disabled={!hintText}
              className="btn-3d-dark py-2.5 px-2 text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
              Hint
            </button>
            <button
              type="button"
              onClick={onShowSolution}
              disabled={!canShowSolution}
              className="btn-3d-dark py-2.5 px-2 text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Eye className="w-3.5 h-3.5 text-sky-300" />
              Show
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="btn-3d-dark py-2.5 px-2 text-xs flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#d6d3ce]" />
              Retry
            </button>
          </div>
        )}

        {/* Key Takeaways Card on Intro or Completion */}
        {(stage === 'intro' || stage === 'complete') && keyTakeaways.length > 0 && (
          <div className="rounded-xl bg-[#2d2b28] border border-white/10 p-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#95c95e] mb-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Key Takeaways
            </div>
            <ul className="space-y-2.5">
              {keyTakeaways.map((tip, idx) => (
                <li key={idx} className="text-[13px] sm:text-sm text-white/90 leading-relaxed flex gap-2.5">
                  <span className="text-[#81b64c] font-bold shrink-0">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Primary Bottom CTA */}
      <div className="shrink-0 p-3.5 sm:p-4 bg-[#1f1e1b] border-t border-white/10">
        {stage === 'complete' ? (
          <div className="flex items-center gap-2.5">
            {onRestartLesson && (
              <button
                type="button"
                onClick={onRestartLesson}
                className="btn-3d-dark px-3.5 h-12 flex items-center justify-center gap-1.5 text-xs sm:text-sm shrink-0"
                title="Replay this lesson"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPrimaryAction}
              className="btn-3d-green flex-1 h-12 text-sm sm:text-base flex items-center justify-center gap-2"
            >
              <span className="truncate">{nextButtonLabel}</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          </div>
        ) : stage !== 'playing' ? (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="btn-3d-green w-full h-12 text-base flex items-center justify-center gap-2"
          >
            <span>{nextButtonLabel}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="btn-3d-dark w-full h-11 text-sm opacity-60 cursor-default"
          >
            Make your move on the board...
          </button>
        )}
      </div>
    </div>
  );
};
