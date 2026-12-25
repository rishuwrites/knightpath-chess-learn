import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  Check,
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
import type {
  BoardArrow,
  ChallengeMoveStep,
  Course,
  Lesson,
  LessonChallenge,
  PieceCode,
  SquareHighlight,
  UserPreferences,
} from '../types/curriculum';
import {
  applySandboxMove,
  getSandboxLegalMoves,
  parsePlacement,
  serializePlacement,
  type BoardMap,
} from '../lib/sandboxBoard';
import { getNextLesson, getTrackById } from '../data/curriculum';
import { sounds } from '../lib/audio';
import { voice } from '../lib/voice';
import { ChessBoard, type FloatingBadge } from './ChessBoard';
import { ChessPiece } from './ChessPieces';
import { LessonPlayerPanel, type LessonStage } from './LessonPlayerPanel';
import { CoachAvatar, type CoachMood } from './CoachAvatar';
import { PathIcon } from './PathIcon';

export interface ActiveSession {
  kind: 'lesson' | 'graduation';
  lesson?: Lesson;
  course?: Course;
  title: string;
  subtitle: string;
  trackId: Lesson['trackId'];
  icon: Lesson['icon'];
  badgePiece: PieceCode;
  introFen: string;
  introArrows?: BoardArrow[];
  introHighlights?: SquareHighlight[];
  introText: string;
  completionText: string;
  keyTakeaways: string[];
  xp: number;
  challenges: LessonChallenge[];
}

interface LessonPlayerProps {
  session: ActiveSession;
  preferences: UserPreferences;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onOpenSettings: () => void;
  onComplete: (session: ActiveSession) => void;
  onExit: () => void;
  onOpenNextLesson: (lesson: Lesson) => void;
}

function normalizeUci(from: string, to: string, promotion?: string): string {
  return `${from}${to}${promotion ?? ''}`.toLowerCase();
}

function matchExpectedMove(
  expected: string,
  from: string,
  to: string,
  promotion: string | undefined,
  san: string
): boolean {
  const cleanExp = expected.trim();
  const uciFull = normalizeUci(from, to, promotion);
  const uciBase = normalizeUci(from, to);
  if (cleanExp.toLowerCase() === uciFull) return true;
  if (cleanExp.length === 4 && cleanExp.toLowerCase() === uciBase) return true;
  const normSan = san.replace(/[+#!?]/g, '');
  const normExp = cleanExp.replace(/[+#!?]/g, '');
  return normSan === normExp;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  session,
  preferences,
  onToggleSound,
  onToggleVoice,
  onOpenSettings,
  onComplete,
  onExit,
  onOpenNextLesson,
}) => {
  const track = getTrackById(session.trackId);
  const [stage, setStage] = useState<LessonStage>('intro');
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  // Board state
  const [fen, setFen] = useState(session.introFen);
  const [sandboxMap, setSandboxMap] = useState<BoardMap>(() => new Map());
  const [stars, setStars] = useState<string[]>([]);
  const [arrows, setArrows] = useState<BoardArrow[]>(session.introArrows ?? []);
  const [highlights, setHighlights] = useState<SquareHighlight[]>(session.introHighlights ?? []);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [correctBadgeSquare, setCorrectBadgeSquare] = useState<string | null>(null);
  const [correctMoveTitle, setCorrectMoveTitle] = useState<string | null>(null);
  const [coachMessage, setCoachMessage] = useState(session.introText);
  const [coachMood, setCoachMood] = useState<CoachMood>('happy');
  const [hintVisible, setHintVisible] = useState(false);
  const [floatingBadge, setFloatingBadge] = useState<FloatingBadge | null>(null);
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [promotionPrompt, setPromotionPrompt] = useState<{ from: string; to: string; color: 'w' | 'b' } | null>(null);

  const badgeIdRef = useRef(0);
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => voice.onSpeakingChange(setIsSpeaking), []);

  useEffect(() => () => {
    clearTimers();
    voice.stop();
  }, []);

  // Automatically read every new Coach message aloud when Coach Voice is enabled
  useEffect(() => {
    if (preferences.voiceEnabled && coachMessage) {
      const spoken = correctMoveTitle ? `${correctMoveTitle}. ${coachMessage}` : coachMessage;
      voice.speak(spoken);
    }
  }, [coachMessage, correctMoveTitle, preferences.voiceEnabled]);

  const currentChallenge: LessonChallenge | undefined = session.challenges[challengeIndex];
  const isSandbox = currentChallenge?.mode === 'sandbox';

  const triggerBadge = (square: string, label: string, color: FloatingBadge['color']) => {
    badgeIdRef.current += 1;
    setFloatingBadge({ square, label, color, id: badgeIdRef.current });
  };

  const triggerShake = () => {
    setShake(true);
    const id = window.setTimeout(() => setShake(false), 320);
    timersRef.current.push(id);
  };

  const loadChallenge = useCallback((idx: number) => {
    clearTimers();
    const ch = session.challenges[idx];
    if (!ch) return;

    setChallengeIndex(idx);
    setStepIndex(0);
    setHintVisible(false);
    setPromotionPrompt(null);
    setLastMove(null);
    setCorrectBadgeSquare(null);
    setCorrectMoveTitle(null);
    setFloatingBadge(null);
    setBusy(false);
    setCoachMessage(ch.prompt);
    setCoachMood('neutral');
    setArrows(ch.arrows ?? []);
    setHighlights(ch.highlights ?? []);

    if (ch.mode === 'sandbox') {
      const map = parsePlacement(ch.fen);
      setSandboxMap(map);
      setFen(serializePlacement(map));
      setStars(ch.stars ? [...ch.stars] : []);
      setStage(ch.isConcept ? 'challenge-done' : 'playing');
    } else {
      setStars([]);
      const c = new Chess(ch.fen);
      setFen(c.fen());
      setStage(ch.isConcept ? 'challenge-done' : 'playing');

      if (ch.setupMove) {
        setBusy(true);
        const timer = window.setTimeout(() => {
          const setupChess = new Chess(ch.fen);
          const m = setupChess.move(ch.setupMove!);
          if (m) {
            sounds.move();
            setFen(setupChess.fen());
            setLastMove({ from: m.from, to: m.to });
          }
          setBusy(false);
        }, 420);
        timersRef.current.push(timer);
      }
    }
  }, [session.challenges]);

  // Reset completely when session changes
  useEffect(() => {
    clearTimers();
    completedRef.current = false;
    setStage('intro');
    setChallengeIndex(0);
    setStepIndex(0);
    setFen(session.introFen);
    setStars([]);
    setArrows(session.introArrows ?? []);
    setHighlights(session.introHighlights ?? []);
    setLastMove(null);
    setCorrectBadgeSquare(null);
    setCorrectMoveTitle(null);
    setFloatingBadge(null);
    setHintVisible(false);
    setPromotionPrompt(null);
    setCoachMessage(session.introText);
    setCoachMood('happy');
    setBusy(false);
  }, [session]);

  const checkSquare = useMemo(() => {
    if (stage === 'intro' || isSandbox) return null;
    try {
      const c = new Chess(fen);
      if (!c.isCheck()) return null;
      const turn = c.turn();
      for (const row of c.board()) {
        for (const cell of row) {
          if (cell && cell.type === 'k' && cell.color === turn) {
            return cell.square;
          }
        }
      }
    } catch {
      return null;
    }
    return null;
  }, [fen, isSandbox, stage]);

  const finishChallenge = useCallback((message?: string, moveLabel?: string, badgeSq?: string) => {
    sounds.correct();
    setCoachMood('happy');
    if (badgeSq) setCorrectBadgeSquare(badgeSq);
    setCorrectMoveTitle(moveLabel ?? 'Great job!');
    setCoachMessage(message ?? currentChallenge?.successText ?? 'Challenge complete.');
    setArrows([]);
    setStage('challenge-done');
    setBusy(false);
  }, [currentChallenge]);

  const advanceAfterChallenge = useCallback(() => {
    if (challengeIndex + 1 < session.challenges.length) {
      loadChallenge(challengeIndex + 1);
    } else {
      sounds.complete();
      setStage('complete');
      setCoachMood('celebrate');
      setCorrectMoveTitle(null);
      setCoachMessage(session.completionText);
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete(session);
      }
    }
  }, [challengeIndex, loadChallenge, onComplete, session]);

  const getLegalTargets = useCallback((square: string): string[] => {
    if (stage !== 'playing' || !currentChallenge) return [];
    if (currentChallenge.mode === 'sandbox') {
      return getSandboxLegalMoves(sandboxMap, square, stars);
    }
    try {
      const c = new Chess(fen);
      return c.moves({ square: square as Square, verbose: true }).map((m) => m.to);
    } catch {
      return [];
    }
  }, [currentChallenge, fen, sandboxMap, stage, stars]);

  const canSelectPiece = useCallback((_square: string, piece: PieceCode): boolean => {
    if (stage !== 'playing' || busy || !currentChallenge) return false;
    if (currentChallenge.mode === 'sandbox') {
      const reqColor = currentChallenge.activeColor ?? 'w';
      return piece[0] === reqColor;
    }
    try {
      const c = new Chess(fen);
      return piece[0] === c.turn();
    } catch {
      return false;
    }
  }, [busy, currentChallenge, fen, stage]);

  const executeStandardMove = useCallback((from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => {
    if (!currentChallenge || !currentChallenge.solution) return;
    const expectedStep: ChallengeMoveStep | undefined = currentChallenge.solution[stepIndex];
    if (!expectedStep) return;

    const c = new Chess(fen);
    const moveObj = c.move({ from, to, promotion: promotion ?? 'q' });
    if (!moveObj) return;

    const isExpected =
      matchExpectedMove(expectedStep.move, from, to, promotion, moveObj.san) ||
      (expectedStep.altMoves?.some((alt) => matchExpectedMove(alt, from, to, promotion, moveObj.san)) ?? false);

    if (!isExpected) {
      sounds.wrong();
      triggerShake();
      triggerBadge(to, '?', 'red');
      setCorrectBadgeSquare(null);
      setCorrectMoveTitle(null);
      setCoachMood('oops');
      setCoachMessage(
        currentChallenge.wrongText ?? 'Not quite the best move here — try again or tap Hint!'
      );
      return;
    }

    // Correct move!
    if (c.isCheckmate()) sounds.complete();
    else if (c.isCheck()) sounds.check();
    else if (moveObj.promotion) sounds.promote();
    else if (moveObj.san.startsWith('O-O')) sounds.castle();
    else if (moveObj.captured) sounds.capture();
    else sounds.move();

    setFen(c.fen());
    setLastMove({ from: moveObj.from, to: moveObj.to });
    setCorrectBadgeSquare(moveObj.to);
    setArrows([]);
    setHighlights([]);
    setHintVisible(false);

    const hasMoreSteps = stepIndex + 1 < currentChallenge.solution.length;
    const label = `${moveObj.san} is correct`;

    if (expectedStep.reply) {
      setBusy(true);
      setCoachMood('happy');
      setCorrectMoveTitle(label);
      setCoachMessage(expectedStep.feedback ?? 'Watch the reply...');
      const id = window.setTimeout(() => {
        const replyChess = new Chess(c.fen());
        const replyMove = replyChess.move(expectedStep.reply!);
        if (replyMove) {
          if (replyMove.captured) sounds.capture();
          else sounds.move();
          setFen(replyChess.fen());
          setLastMove({ from: replyMove.from, to: replyMove.to });
          setCorrectBadgeSquare(null);
        }
        if (hasMoreSteps) {
          setStepIndex((s) => s + 1);
          setArrows(expectedStep.nextArrows ?? []);
          setCorrectMoveTitle(null);
          setCoachMood('neutral');
          setCoachMessage('Now finish it off!');
          setBusy(false);
        } else {
          finishChallenge(expectedStep.feedback ?? currentChallenge.successText, label, moveObj.to);
        }
      }, 520);
      timersRef.current.push(id);
    } else if (hasMoreSteps) {
      setStepIndex((s) => s + 1);
      setArrows(expectedStep.nextArrows ?? []);
      setCoachMood('happy');
      setCorrectMoveTitle(label);
      setCoachMessage(expectedStep.feedback ?? 'Nice! Keep going.');
    } else {
      finishChallenge(expectedStep.feedback ?? currentChallenge.successText, label, moveObj.to);
    }
  }, [currentChallenge, fen, finishChallenge, stepIndex]);

  const handleMove = useCallback((from: string, to: string, promo?: 'q' | 'r' | 'b' | 'n') => {
    if (stage !== 'playing' || busy || !currentChallenge) return;

    if (currentChallenge.mode === 'sandbox') {
      const legal = getSandboxLegalMoves(sandboxMap, from, stars);
      if (!legal.includes(to)) {
        sounds.wrong();
        triggerShake();
        return;
      }

      const { next, captured } = applySandboxMove(sandboxMap, from, to);
      const hitStar = stars.includes(to);
      const remainingStars = hitStar ? stars.filter((s) => s !== to) : stars;

      setSandboxMap(next);
      setFen(serializePlacement(next));
      setLastMove({ from, to });
      setStars(remainingStars);

      if (hitStar) {
        sounds.star();
        triggerBadge(to, '+1', 'green');
        setArrows([]);
        setCoachMood('happy');
        setCorrectBadgeSquare(to);
        if (remainingStars.length === 0 || !currentChallenge.captureAllStars) {
          finishChallenge(currentChallenge.successText, 'Great job!', to);
        } else {
          setCorrectMoveTitle('Nice!');
          setCoachMessage(`${remainingStars.length} star${remainingStars.length > 1 ? 's' : ''} left to capture.`);
        }
      } else if (captured) {
        sounds.capture();
        triggerBadge(to, '+1', 'green');
        if (remainingStars.length === 0) {
          finishChallenge(currentChallenge.successText, 'Great job!', to);
        }
      } else {
        sounds.move();
        setArrows([]);
        setCorrectBadgeSquare(null);
        setCorrectMoveTitle(null);
      }
      return;
    }

    // Standard mode — check if move is a pawn promotion
    if (!promo) {
      const c = new Chess(fen);
      const piece = c.get(from as Square);
      if (
        piece &&
        piece.type === 'p' &&
        ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'))
      ) {
        const expected = currentChallenge.solution?.[stepIndex]?.move ?? '';
        if (expected.length === 5 || !expected) {
          setPromotionPrompt({ from, to, color: piece.color });
          return;
        }
        executeStandardMove(from, to, 'q');
        return;
      }
    }

    executeStandardMove(from, to, promo);
  }, [busy, currentChallenge, executeStandardMove, fen, finishChallenge, sandboxMap, stage, stars, stepIndex]);

  const handleShowSolution = () => {
    if (!currentChallenge) return;
    if (currentChallenge.mode === 'sandbox') {
      if (stars.length > 0) {
        setHighlights([{ square: stars[0], color: 'green' }]);
        setCorrectMoveTitle(null);
        setCoachMessage(`Move your piece onto the glowing star on ${stars[0]}!`);
      }
      return;
    }
    const step = currentChallenge.solution?.[stepIndex];
    if (!step) return;
    const raw = step.move;
    if (raw.length >= 4 && /^[a-h][1-8][a-h][1-8]/.test(raw)) {
      const from = raw.slice(0, 2);
      const to = raw.slice(2, 4);
      setArrows([{ from, to, color: 'blue' }]);
      setCorrectMoveTitle(null);
      setCoachMood('thinking');
      setCoachMessage(`Try moving from ${from} to ${to}!`);
    }
  };

  const handlePrimaryAction = () => {
    if (stage === 'intro') {
      loadChallenge(0);
    } else if (stage === 'challenge-done') {
      advanceAfterChallenge();
    } else if (stage === 'complete') {
      if (session.kind === 'lesson' && session.lesson) {
        const next = getNextLesson(session.lesson.slug);
        if (next) {
          onOpenNextLesson(next);
          return;
        }
      }
      onExit();
    }
  };

  const nextLessonObj =
    session.kind === 'lesson' && session.lesson ? getNextLesson(session.lesson.slug) : undefined;

  const nextButtonLabel =
    stage === 'intro'
      ? "Let's Start!"
      : stage === 'challenge-done'
      ? challengeIndex + 1 < session.challenges.length
        ? 'Next'
        : 'Continue'
      : nextLessonObj
      ? `Next: ${nextLessonObj.title}`
      : 'Back to Learn Path';

  const completedCount =
    stage === 'complete'
      ? session.challenges.length
      : stage === 'challenge-done'
      ? challengeIndex + 1
      : stage === 'intro'
      ? 0
      : challengeIndex;
  const progressPct =
    session.challenges.length > 0 ? Math.min(100, (completedCount / session.challenges.length) * 100) : 0;

  const canShowSol =
    !!currentChallenge &&
    (currentChallenge.mode === 'sandbox' ? stars.length > 0 : !!currentChallenge.solution?.[stepIndex]);

  const handleToggleHint = () => {
    setHintVisible((v) => {
      const next = !v;
      if (next && currentChallenge?.hint && preferences.voiceEnabled) {
        voice.speak(`Hint: ${currentChallenge.hint}`);
      }
      return next;
    });
  };

  const handleExit = () => {
    voice.stop();
    onExit();
  };

  const replaySpeech = () => {
    const spoken = correctMoveTitle ? `${correctMoveTitle}. ${coachMessage}` : coachMessage;
    voice.speak(spoken, true);
  };

  // Shared board element (edge-to-edge on mobile, centered on desktop)
  const boardNode = (
    <ChessBoard
      fen={fen}
      orientation={currentChallenge?.orientation ?? 'white'}
      interactive={stage === 'playing' && !busy}
      boardTheme={preferences.boardTheme}
      showCoordinates={preferences.showCoordinates}
      showLegalDots={preferences.showLegalDots}
      arrows={arrows}
      highlights={highlights}
      stars={stars}
      lastMove={lastMove}
      checkSquare={checkSquare}
      correctBadgeSquare={correctBadgeSquare}
      floatingBadge={floatingBadge}
      shake={shake}
      mobileEdgeToEdge
      maxWidthClass="max-w-[min(100vw,54dvh)] lg:max-w-[min(620px,calc(100dvh-80px))]"
      getLegalTargets={getLegalTargets}
      canSelectPiece={canSelectPiece}
      onMove={handleMove}
      promotionPrompt={promotionPrompt}
      onSelectPromotion={(p) => {
        if (!promotionPrompt) return;
        const { from, to } = promotionPrompt;
        setPromotionPrompt(null);
        executeStandardMove(from, to, p);
      }}
      onCancelPromotion={() => setPromotionPrompt(null)}
      completionOverlay={
        stage === 'complete'
          ? {
              title: session.title,
              subtitle: session.kind === 'graduation' ? 'Course Exam Passed!' : 'Lesson Complete',
              piece: session.badgePiece,
              xp: session.xp,
              isGraduation: session.kind === 'graduation',
            }
          : null
      }
      onOpenSettings={onOpenSettings}
    />
  );

  // ===========================================================================
  // MOBILE LAYOUT (< lg) — Exact Chess.com app flow:
  // Top Bar -> Coach Bubble -> Edge-to-Edge 8x8 Board -> Progress Bar -> CTA
  // ===========================================================================
  const mobileView = (
    <div className="flex lg:hidden flex-col h-full w-full min-h-0 bg-[#262421] overflow-hidden">
      {/* Compact Top Bar */}
      <div className="shrink-0 h-[52px] px-2.5 flex items-center justify-between gap-2 bg-[#21201d] border-b border-white/8">
        <button
          type="button"
          onClick={handleExit}
          className="w-9 h-9 rounded-lg active:bg-white/10 text-[#d6d3ce] flex items-center justify-center shrink-0"
          title="Back"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <GraduationCap className="w-5 h-5 text-sky-400 shrink-0" />
          <h1 className="font-display text-[17px] font-extrabold text-white truncate">
            {stage === 'complete' ? (session.kind === 'graduation' ? 'Exam Passed' : 'Lesson Complete') : session.title}
          </h1>
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleVoice}
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              voiceEnabledCheck(preferences.voiceEnabled) ? 'text-[#95c95e]' : 'text-[#7d7a75]'
            }`}
            title="Toggle Coach Voice"
          >
            {preferences.voiceEnabled ? <MessageSquareText className="w-[18px] h-[18px]" /> : <MicOff className="w-[18px] h-[18px]" />}
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="w-8 h-8 rounded-lg text-[#c7c4bf] flex items-center justify-center"
            title="Toggle Sounds"
          >
            {preferences.soundEnabled ? <Volume2 className="w-[18px] h-[18px]" /> : <VolumeX className="w-[18px] h-[18px]" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-8 h-8 rounded-lg text-[#c7c4bf] flex items-center justify-center"
            title="Board Settings"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {stage === 'complete' ? (
        /* Clean Single-Screen Mobile Completion Card */
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto custom-scroll p-4 flex flex-col gap-4">
            <div className="rounded-2xl bg-gradient-to-b from-[#333c29] to-[#282622] border border-[#81b64c]/35 px-4 py-5 flex flex-col items-center text-center animate-modal-in">
              <div className="relative w-24 h-24 flex items-center justify-center mb-2 animate-float-bob">
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_20px_rgba(250,204,21,0.5)]">
                  <defs>
                    <linearGradient id="mDoneStar" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="55%" stopColor="#facc15" />
                      <stop offset="100%" stopColor="#d97706" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M50 4l13.2 26.8L92.8 35 71.4 55.9l5 29.5L50 71.5 23.6 85.4l5-29.5L7.2 35l29.6-4.2L50 4z"
                    fill="url(#mDoneStar)"
                    stroke="#92400e"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="absolute w-12 h-12 -mt-2">
                  <ChessPiece piece={session.badgePiece} />
                </div>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">{session.title}</h2>
              <p className="text-sm font-bold text-[#95c95e] mt-0.5">
                {session.kind === 'graduation' ? 'Course Exam Passed!' : 'Lesson Complete!'}
              </p>
              <div className="mt-2.5 px-3.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold tracking-wide uppercase">
                +{session.xp} XP Earned
              </div>
            </div>

            {/* Coach Celebration Bubble */}
            <div className="flex items-start gap-3">
              <div className={`relative rounded-2xl shrink-0 ${isSpeaking ? 'ring-2 ring-[#81b64c]' : ''}`}>
                <CoachAvatar mood="celebrate" size={56} />
              </div>
              <div className="coach-bubble flex-1 px-3.5 py-3 pr-9 text-[14px] font-semibold leading-snug">
                {coachMessage}
                <button
                  type="button"
                  onClick={replaySpeech}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full text-[#5c5954] flex items-center justify-center"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 100% Bar */}
            <div>
              <div className="flex items-center justify-between text-xs font-extrabold text-white mb-1.5">
                <span>Completed {session.challenges.length}/{session.challenges.length} Challenges</span>
                <span className="text-[#95c95e]">100%</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-3.5 rounded-full bg-[#3c3a37] overflow-hidden p-[2px]">
                  <div className="h-full w-full rounded-full bg-[#81b64c]" />
                </div>
                <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
                  <div className="absolute inset-0 rotate-45 rounded-[6px] border-2 bg-[#81b64c] border-[#d9f99d]" />
                  <PathIcon icon={session.icon} className="relative z-10 w-4 h-4 text-white" />
                </div>
              </div>
            </div>

            {/* Key Takeaways */}
            {session.keyTakeaways.length > 0 && (
              <div className="rounded-xl bg-[#2d2b28] border border-white/10 p-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#95c95e] mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Key Takeaways
                </div>
                <ul className="space-y-2">
                  {session.keyTakeaways.map((tip, idx) => (
                    <li key={idx} className="text-[13px] text-white/90 leading-relaxed flex gap-2">
                      <span className="text-[#81b64c] font-bold">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="shrink-0 p-3.5 bg-[#1f1e1b] border-t border-white/10 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadChallenge(0)}
              className="btn-3d-dark px-3.5 h-12 flex items-center justify-center gap-1.5 text-sm shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Replay
            </button>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="btn-3d-green flex-1 h-12 text-base flex items-center justify-center gap-2"
            >
              <span className="truncate">{nextButtonLabel}</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          </div>
        </div>
      ) : (
        /* Exact Chess.com Mobile Order: Coach Above Board -> Full-Width Board -> Progress -> CTA */
        <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          {/* Coach Row ABOVE the Board */}
          <div className="shrink-0 px-3 pt-3 pb-2.5 flex items-center gap-2.5 bg-[#262421]">
            <div
              className={`relative rounded-2xl shrink-0 transition-all ${
                isSpeaking ? 'ring-2 ring-[#81b64c] ring-offset-2 ring-offset-[#262421]' : ''
              }`}
            >
              <CoachAvatar mood={coachMood} size={58} />
              {isSpeaking && (
                <span className="absolute -bottom-1 -right-1 flex items-center gap-[2px] px-1.5 py-0.5 rounded-full bg-[#81b64c] shadow">
                  <span className="w-[3px] h-2 bg-white rounded-full animate-pulse" />
                  <span className="w-[3px] h-2.5 bg-white rounded-full animate-pulse [animation-delay:120ms]" />
                  <span className="w-[3px] h-2 bg-white rounded-full animate-pulse [animation-delay:240ms]" />
                </span>
              )}
            </div>

            <div className="coach-bubble flex-1 px-3.5 py-2.5 pr-8 min-h-[58px] flex flex-col justify-center">
              {correctMoveTitle && (
                <div className="flex items-center gap-1.5 text-[14px] font-extrabold text-[#262421] leading-tight mb-0.5">
                  <span className="w-4 h-4 rounded-full bg-[#81b64c] text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span>{correctMoveTitle}</span>
                </div>
              )}
              <div className="text-[13.5px] font-semibold text-[#302e2b] leading-snug">
                {hintVisible && currentChallenge?.hint && stage === 'playing'
                  ? `Hint: ${currentChallenge.hint}`
                  : coachMessage}
              </div>
              <button
                type="button"
                onClick={replaySpeech}
                title="Listen again"
                className="absolute top-2 right-2 w-6 h-6 rounded-full text-[#6c6964] flex items-center justify-center"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Edge-to-Edge Full-Width 8x8 Chessboard */}
          <div className="shrink-0 w-full flex items-center justify-center bg-[#302e2b]">
            {boardNode}
          </div>

          {/* Bottom Progress Bar + Controls + Big Green CTA */}
          <div className="flex-1 min-h-0 flex flex-col justify-end px-4 pt-3 pb-4 gap-3 bg-[#262421]">
            {stage !== 'intro' && (
              <div>
                <div className="flex items-center justify-between text-[15px] font-extrabold text-white mb-1.5">
                  <span>
                    Challenge {Math.min(session.challenges.length, challengeIndex + 1)}/{session.challenges.length}
                  </span>
                  <span className="text-xs text-[#95c95e] font-bold">{Math.round(progressPct)}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-3.5 rounded-full bg-[#3c3a37] overflow-hidden p-[2px]">
                    <div
                      className="h-full rounded-full bg-[#81b64c] transition-all duration-300 ease-out"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
                    <div
                      className="absolute inset-0 rotate-45 rounded-[7px] border-2"
                      style={{
                        backgroundColor: stage === 'challenge-done' ? '#6ca83b' : '#4f7c2b',
                        borderColor: '#bef264',
                      }}
                    />
                    <PathIcon icon={session.icon} className="relative z-10 w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            )}

            {stage === 'playing' ? (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleToggleHint}
                  disabled={!currentChallenge?.hint}
                  className="btn-3d-dark py-3 px-2 text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Lightbulb className="w-4 h-4 text-amber-300" />
                  Hint
                </button>
                <button
                  type="button"
                  onClick={handleShowSolution}
                  disabled={!canShowSol}
                  className="btn-3d-dark py-3 px-2 text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Eye className="w-4 h-4 text-sky-300" />
                  Show
                </button>
                <button
                  type="button"
                  onClick={() => loadChallenge(challengeIndex)}
                  className="btn-3d-dark py-3 px-2 text-xs flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4 text-[#d6d3ce]" />
                  Retry
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="btn-3d-green w-full h-[54px] text-[18px] flex items-center justify-center gap-2"
              >
                {stage === 'challenge-done' && <ArrowRight className="w-5 h-5" />}
                <span>{nextButtonLabel}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // ===========================================================================
  // DESKTOP LAYOUT (>= lg) — 2-column Chess.com web layout
  // ===========================================================================
  const desktopView = (
    <div className="hidden lg:grid flex-1 h-full min-h-0 grid-cols-[1fr_410px] grid-rows-[minmax(0,1fr)] overflow-hidden">
      <div className="flex items-center justify-center p-6 min-h-0 overflow-hidden bg-[#302e2b]">
        {boardNode}
      </div>

      <LessonPlayerPanel
        title={session.title}
        subtitle={session.subtitle}
        icon={session.icon}
        badgePiece={session.badgePiece}
        xp={session.xp}
        isGraduation={session.kind === 'graduation'}
        stage={stage}
        challengeIndex={challengeIndex}
        totalChallenges={session.challenges.length}
        coachMessage={correctMoveTitle ? `${correctMoveTitle} — ${coachMessage}` : coachMessage}
        coachMood={coachMood}
        hintText={currentChallenge?.hint}
        hintVisible={hintVisible}
        soundEnabled={preferences.soundEnabled}
        voiceEnabled={preferences.voiceEnabled}
        accentHex={track.accentHex}
        keyTakeaways={session.keyTakeaways}
        canShowSolution={canShowSol}
        nextButtonLabel={nextButtonLabel}
        onBack={handleExit}
        onToggleSound={onToggleSound}
        onToggleVoice={onToggleVoice}
        onReplayVoice={replaySpeech}
        onOpenSettings={onOpenSettings}
        onToggleHint={handleToggleHint}
        onShowSolution={handleShowSolution}
        onRetry={() => loadChallenge(challengeIndex)}
        onRestartLesson={() => loadChallenge(0)}
        onPrimaryAction={handlePrimaryAction}
      />
    </div>
  );

  return (
    <div className="flex-1 h-full min-h-0 flex overflow-hidden">
      {mobileView}
      {desktopView}
    </div>
  );
};

function voiceEnabledCheck(v: boolean) {
  return v;
}
