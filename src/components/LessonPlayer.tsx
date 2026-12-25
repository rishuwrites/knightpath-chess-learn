import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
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
import { LessonPlayerPanel, type LessonStage } from './LessonPlayerPanel';
import type { CoachMood } from './CoachAvatar';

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
  const [coachMessage, setCoachMessage] = useState(session.introText);
  const [coachMood, setCoachMood] = useState<CoachMood>('happy');
  const [hintVisible, setHintVisible] = useState(false);
  const [floatingBadge, setFloatingBadge] = useState<FloatingBadge | null>(null);
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const [promotionPrompt, setPromotionPrompt] = useState<{ from: string; to: string; color: 'w' | 'b' } | null>(null);

  const badgeIdRef = useRef(0);
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => {
    clearTimers();
    voice.stop();
  }, []);

  // Automatically read every new Coach message aloud when Coach Voice is enabled
  useEffect(() => {
    if (preferences.voiceEnabled && coachMessage) {
      voice.speak(coachMessage);
    }
  }, [coachMessage, preferences.voiceEnabled]);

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

  const finishChallenge = useCallback((message?: string) => {
    sounds.correct();
    setCoachMood('happy');
    setCoachMessage(message ?? currentChallenge?.successText ?? 'Nice move! Challenge complete.');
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
    setArrows([]);
    setHighlights([]);
    setHintVisible(false);
    triggerBadge(moveObj.to, '★', 'green');

    const hasMoreSteps = stepIndex + 1 < currentChallenge.solution.length;

    if (expectedStep.reply) {
      setBusy(true);
      setCoachMood('happy');
      setCoachMessage(expectedStep.feedback ?? 'Great move! Watch Black’s reply...');
      const id = window.setTimeout(() => {
        const replyChess = new Chess(c.fen());
        const replyMove = replyChess.move(expectedStep.reply!);
        if (replyMove) {
          if (replyMove.captured) sounds.capture();
          else sounds.move();
          setFen(replyChess.fen());
          setLastMove({ from: replyMove.from, to: replyMove.to });
        }
        if (hasMoreSteps) {
          setStepIndex((s) => s + 1);
          setArrows(expectedStep.nextArrows ?? []);
          setCoachMood('neutral');
          setCoachMessage('Now finish it off!');
          setBusy(false);
        } else {
          finishChallenge(expectedStep.feedback ?? currentChallenge.successText);
        }
      }, 520);
      timersRef.current.push(id);
    } else if (hasMoreSteps) {
      setStepIndex((s) => s + 1);
      setArrows(expectedStep.nextArrows ?? []);
      setCoachMood('happy');
      setCoachMessage(expectedStep.feedback ?? 'Nice! Keep going.');
    } else {
      finishChallenge(expectedStep.feedback ?? currentChallenge.successText);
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
        if (remainingStars.length === 0 || !currentChallenge.captureAllStars) {
          finishChallenge(currentChallenge.successText);
        } else {
          setCoachMessage(`Awesome! ${remainingStars.length} star${remainingStars.length > 1 ? 's' : ''} left to capture.`);
        }
      } else if (captured) {
        sounds.capture();
        triggerBadge(to, '+1', 'green');
        if (remainingStars.length === 0) {
          finishChallenge(currentChallenge.successText);
        }
      } else {
        sounds.move();
        // Free-roam move clears guide arrows silently just like Chess.com!
        setArrows([]);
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
        // Only open picker if not automatically forced? Always nice to show picker so user learns promotion!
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
        // Highlight first star
        setHighlights([{ square: stars[0], color: 'green' }]);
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
        ? 'Continue'
        : 'Finish Lesson'
      : nextLessonObj
      ? `Next: ${nextLessonObj.title}`
      : 'Back to Learn Path';

  return (
    <div
      className={`flex-1 h-full min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_410px] ${
        stage === 'complete'
          ? 'grid-rows-[minmax(0,1fr)]'
          : 'grid-rows-[auto_minmax(0,1fr)]'
      } lg:grid-rows-[minmax(0,1fr)] overflow-hidden`}
    >
      {/* Center Interactive Board — hidden on mobile completion so the celebration card + Coach Alex + Key Takeaways fill the screen cleanly */}
      <div
        className={`${
          stage === 'complete' ? 'hidden lg:flex' : 'flex'
        } items-center justify-center p-2 sm:p-4 lg:p-6 min-h-0 overflow-hidden bg-[#302e2b]`}
      >
        <ChessBoard
          maxWidthClass="max-w-[min(340px,42dvh)] sm:max-w-[min(440px,50dvh)] lg:max-w-[min(620px,calc(100dvh-80px))]"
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
          floatingBadge={floatingBadge}
          shake={shake}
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
      </div>

      {/* Right Lesson Panel */}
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
        coachMessage={coachMessage}
        coachMood={coachMood}
        hintText={currentChallenge?.hint}
        hintVisible={hintVisible}
        soundEnabled={preferences.soundEnabled}
        voiceEnabled={preferences.voiceEnabled}
        accentHex={track.accentHex}
        keyTakeaways={session.keyTakeaways}
        canShowSolution={!!currentChallenge && (currentChallenge.mode === 'sandbox' ? stars.length > 0 : !!currentChallenge.solution?.[stepIndex])}
        nextButtonLabel={nextButtonLabel}
        onBack={() => {
          voice.stop();
          onExit();
        }}
        onToggleSound={onToggleSound}
        onToggleVoice={onToggleVoice}
        onReplayVoice={() => voice.speak(coachMessage, true)}
        onToggleHint={() =>
          setHintVisible((v) => {
            const next = !v;
            if (next && currentChallenge?.hint && preferences.voiceEnabled) {
              voice.speak(`Hint: ${currentChallenge.hint}`);
            }
            return next;
          })
        }
        onShowSolution={handleShowSolution}
        onRetry={() => loadChallenge(challengeIndex)}
        onRestartLesson={() => loadChallenge(0)}
        onPrimaryAction={handlePrimaryAction}
      />
    </div>
  );
};
