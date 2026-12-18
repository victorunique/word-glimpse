import type {
  BoardSnapshot,
  CellCoord,
  WordPlacement,
} from '../generator/types';
import { evaluateSelection } from './path-matcher';

export type GameMode = 'classic' | 'zen' | 'stopwatch' | 'countdown' | 'daily';
export type AttemptStatus = 'ready' | 'playing' | 'paused' | 'finished';
export type AttemptOutcome = 'solved' | 'revealed' | 'timedOut';
export type ColourAssistLineStyle = 'solid' | 'dashed' | 'dotted';
export type HintKind = 'random' | 'first-letter' | 'targeted';

export interface HintMarker {
  readonly cell: CellCoord;
  readonly kind: HintKind;
  readonly gridForm: string;
}

export interface FoundWordRecord {
  readonly lexemeId: string;
  readonly gridForm: string;
  readonly display: string;
  readonly placement: WordPlacement;
  readonly colourIndex: number;
  readonly lineStyle: ColourAssistLineStyle;
}

export interface AttemptState {
  readonly attemptId: string;
  readonly puzzleId: string;
  readonly mode: GameMode;
  readonly status: AttemptStatus;
  readonly foundWords: readonly FoundWordRecord[];
  readonly hintsUsed: number;
  readonly hintMarkers: readonly HintMarker[];
  readonly revealedWords: readonly WordPlacement[];
  readonly activeMs: number;
  readonly limitMs?: number;
  readonly outcome?: AttemptOutcome;
  readonly revision: number;
  readonly reversedTipShown: boolean;
}

export interface SelectionTransition {
  readonly outcome: 'found' | 'duplicate' | 'reversed' | 'miss' | 'ignored';
  readonly attempt: AttemptState;
  readonly feedback: string | null;
}

const LINE_STYLES: readonly ColourAssistLineStyle[] = ['solid', 'dashed', 'dotted'];

export function isCountdownExpired(activeMs: number, limitMs: number | undefined): boolean {
  return limitMs !== undefined && activeMs >= limitMs;
}

export function createAttempt(
  snapshot: BoardSnapshot,
  attemptId: string,
  mode: GameMode,
  limitMs?: number,
): AttemptState {
  const base: AttemptState = {
    attemptId,
    puzzleId: snapshot.spec.puzzleId,
    mode,
    status: 'ready',
    foundWords: [],
    hintsUsed: 0,
    hintMarkers: [],
    revealedWords: [],
    activeMs: 0,
    revision: 0,
    reversedTipShown: false,
  };
  return limitMs !== undefined ? { ...base, limitMs } : base;
}

export function startAttempt(attempt: AttemptState): AttemptState {
  if (attempt.status !== 'ready') { return attempt; }
  return { ...attempt, status: 'playing', revision: attempt.revision + 1 };
}

export function pauseAttempt(attempt: AttemptState, elapsedDeltaMs: number): AttemptState {
  if (attempt.status !== 'playing') { return attempt; }
  const safeDelta = Math.max(0, Math.round(elapsedDeltaMs));
  return {
    ...attempt,
    status: 'paused',
    activeMs: attempt.activeMs + safeDelta,
    revision: attempt.revision + 1,
  };
}

export function resumeAttempt(attempt: AttemptState): AttemptState {
  if (attempt.status !== 'paused') { return attempt; }
  return { ...attempt, status: 'playing', revision: attempt.revision + 1 };
}

export function restartAttempt(
  snapshot: BoardSnapshot,
  newAttemptId: string,
  mode: GameMode,
  limitMs?: number,
): AttemptState {
  return startAttempt(createAttempt(snapshot, newAttemptId, mode, limitMs));
}

export function revealAttempt(
  attempt: AttemptState,
  snapshot: BoardSnapshot,
  finalActiveMs: number,
): AttemptState {
  if (attempt.status === 'finished') { return attempt; }
  const foundSet = new Set(attempt.foundWords.map((w) => w.gridForm));
  const remaining = snapshot.placements.filter((p) => !foundSet.has(p.gridForm));
  return {
    ...attempt,
    status: 'finished',
    outcome: 'revealed',
    activeMs: Math.max(0, Math.round(finalActiveMs)),
    revealedWords: remaining,
    revision: attempt.revision + 1,
  };
}

export function timeoutAttempt(attempt: AttemptState): AttemptState {
  if (attempt.status === 'finished' || attempt.limitMs === undefined) {
    return attempt;
  }
  return {
    ...attempt,
    status: 'finished',
    outcome: 'timedOut',
    activeMs: attempt.limitMs,
    revision: attempt.revision + 1,
  };
}

function buildFoundFeedback(display: string, remaining: number): string {
  if (remaining === 0) {
    return `${display} found. Puzzle complete!`;
  }
  const noun = remaining === 1 ? 'word' : 'words';
  return `${display} found. ${String(remaining)} ${noun} left.`;
}

function recordFoundWord(
  attempt: AttemptState,
  snapshot: BoardSnapshot,
  display: string,
  lexemeId: string,
  gridForm: string,
  placement: WordPlacement,
): SelectionTransition {
  const idx = attempt.foundWords.length;
  const entry: FoundWordRecord = {
    lexemeId,
    gridForm,
    display,
    placement,
    colourIndex: idx % 7,
    lineStyle: LINE_STYLES[idx % LINE_STYLES.length] ?? 'solid',
  };
  const nextFound = [...attempt.foundWords, entry];
  const remaining = snapshot.targets.length - nextFound.length;
  const solved = remaining <= 0;
  const nextAttempt: AttemptState = solved
    ? { ...attempt, foundWords: nextFound, status: 'finished', outcome: 'solved', revision: attempt.revision + 1 }
    : { ...attempt, foundWords: nextFound, revision: attempt.revision + 1 };
  return { outcome: 'found', attempt: nextAttempt, feedback: buildFoundFeedback(display, remaining) };
}

export function applySelection(
  attempt: AttemptState,
  snapshot: BoardSnapshot,
  cells: readonly CellCoord[],
): SelectionTransition {
  if (attempt.status !== 'playing') {
    return { outcome: 'ignored', attempt, feedback: null };
  }
  const foundSet = new Set(attempt.foundWords.map((w) => w.gridForm));
  const evaluation = evaluateSelection(cells, snapshot, foundSet);
  if (evaluation.kind === 'found') {
    const { target, placement } = evaluation;
    return recordFoundWord(attempt, snapshot, target.display, target.lexemeId, target.gridForm, placement);
  }
  if (evaluation.kind === 'reversed') {
    const tip = attempt.reversedTipShown ? null : evaluation.hint;
    const next = attempt.reversedTipShown
      ? attempt
      : { ...attempt, reversedTipShown: true, revision: attempt.revision + 1 };
    return { outcome: 'reversed', attempt: next, feedback: tip };
  }
  return { outcome: evaluation.kind, attempt, feedback: null };
}
