import { getDifficultySpec, type DifficultyId } from '../content/difficulty';
import type { BoardSnapshot } from '../generator/types';
import type { AttemptOutcome, AttemptState, GameMode } from './attempt';

export interface ScoreInput {
  readonly mode: GameMode;
  readonly difficulty: DifficultyId;
  readonly foundGridForms: readonly string[];
  readonly targetCount: number;
  readonly activeMs: number;
  readonly hintsUsed: number;
  readonly outcome: AttemptOutcome;
}

export interface GameResultRecord {
  readonly attemptId: string;
  readonly puzzleId: string;
  readonly rulesVersion: string;
  readonly mode: GameMode;
  readonly difficulty: DifficultyId;
  readonly limitMs?: number;
  readonly outcome: AttemptOutcome;
  readonly independentlyFoundCount: number;
  readonly targetCount: number;
  readonly activeMs: number;
  readonly hintsUsed: number;
  readonly score?: number;
  readonly eligibleForBest: boolean;
  readonly completedAt: string;
}

const HINT_PENALTY = 30;

export function calculateScore(input: ScoreInput): number | undefined {
  if (input.mode === 'zen') {
    return undefined;
  }
  const spec = getDifficultySpec(input.difficulty);
  let basePoints = 0;
  for (const form of input.foundGridForms) {
    basePoints += 100 + 10 * form.length;
  }
  const activeSeconds = Math.floor(Math.max(0, input.activeMs) / 1000);
  const timeBonus =
    input.outcome === 'solved'
      ? Math.max(0, 20 * input.targetCount - activeSeconds)
      : 0;
  const scaled = (basePoints * spec.difficultyFactorTenths) / 10;
  return Math.max(0, Math.round(scaled + timeBonus - HINT_PENALTY * input.hintsUsed));
}

export function buildGameResult(
  attempt: AttemptState,
  snapshot: BoardSnapshot,
  completedAtIso: string,
): GameResultRecord {
  const outcome: AttemptOutcome = attempt.outcome ?? 'solved';
  const foundForms = attempt.foundWords.map((w) => w.gridForm);
  const score = calculateScore({
    mode: attempt.mode,
    difficulty: snapshot.spec.difficulty,
    foundGridForms: foundForms,
    targetCount: snapshot.targets.length,
    activeMs: attempt.activeMs,
    hintsUsed: attempt.hintsUsed,
    outcome,
  });
  const base: GameResultRecord = {
    attemptId: attempt.attemptId, puzzleId: attempt.puzzleId,
    rulesVersion: snapshot.spec.rulesVersion, mode: attempt.mode,
    difficulty: snapshot.spec.difficulty, outcome,
    independentlyFoundCount: foundForms.length, targetCount: snapshot.targets.length,
    activeMs: attempt.activeMs, hintsUsed: attempt.hintsUsed,
    eligibleForBest: attempt.mode !== 'zen' && outcome === 'solved',
    completedAt: completedAtIso,
  };
  const withLimit = attempt.limitMs !== undefined ? { ...base, limitMs: attempt.limitMs } : base;
  return score !== undefined ? { ...withLimit, score } : withLimit;
}
