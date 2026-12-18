import { describe, expect, it } from 'vitest';
import type { GameResultRecord } from '../../../src/domain/game/scoring';
import {
  computeStatistics,
  deduplicateResults,
  isBetterPersonalBest,
} from '../../../src/domain/game/statistics';
import { RULES_VERSION } from '../../../src/domain/generator/types';

function makeRecord(overrides: Partial<GameResultRecord>): GameResultRecord {
  return {
    attemptId: 'att-1',
    puzzleId: 'p-1',
    rulesVersion: RULES_VERSION,
    mode: 'classic',
    difficulty: 'beginner',
    outcome: 'solved',
    independentlyFoundCount: 4,
    targetCount: 4,
    activeMs: 50_000,
    hintsUsed: 1,
    score: 560,
    eligibleForBest: true,
    completedAt: '2026-12-17T10:00:00.000Z',
    ...overrides,
  };
}

describe('statistics projection and T19 verification', () => {
  it('returns clean empty state when there are no finished games', () => {
    const stats = computeStatistics([]);
    expect(stats).toEqual({
      gamesPlayed: 0,
      gamesCompleted: 0,
      completionRate: null,
      totalWordsFound: 0,
      averageTimeMsByGroup: {},
      personalBestByGroup: {},
    });
  });

  it('matches T19 exactly: 560 solved + 380 revealed + countdown timedOut + zen solved', () => {
    const results: GameResultRecord[] = [
      makeRecord({ attemptId: 'a1', mode: 'classic', outcome: 'solved', independentlyFoundCount: 4, activeMs: 50_000, score: 560, eligibleForBest: true }),
      makeRecord({ attemptId: 'a2', mode: 'classic', outcome: 'revealed', independentlyFoundCount: 3, activeMs: 50_000, score: 380, eligibleForBest: false }),
      makeRecord({ attemptId: 'a3', mode: 'countdown', limitMs: 120_000, outcome: 'timedOut', independentlyFoundCount: 2, activeMs: 120_000, score: 220, eligibleForBest: false }),
      {
        attemptId: 'a4', puzzleId: 'p-1', rulesVersion: RULES_VERSION, mode: 'zen',
        difficulty: 'beginner', outcome: 'solved', independentlyFoundCount: 4, targetCount: 4,
        activeMs: 90_000, hintsUsed: 0, eligibleForBest: false, completedAt: '2026-12-17T10:00:00.000Z',
      },
    ];

    const stats = computeStatistics(results);
    expect(stats.gamesPlayed).toBe(4);
    expect(stats.gamesCompleted).toBe(3);
    expect(stats.completionRate).toBe(0.75);
    expect(stats.totalWordsFound).toBe(13);
    // Average time only includes the first game (solved & timed)
    const classicKey = `${RULES_VERSION}|classic|beginner`;
    expect(Object.keys(stats.averageTimeMsByGroup)).toEqual([classicKey]);
    expect(stats.averageTimeMsByGroup[classicKey]).toBe(50_000);
    expect(stats.personalBestByGroup[classicKey]?.attemptId).toBe('a1');
  });

  it('compares Stopwatch by shortest time first and Classic/Countdown by highest score first, keeping earlier on ties', () => {
    const slowHigh = makeRecord({ attemptId: 's1', mode: 'stopwatch', activeMs: 40_000, score: 700 });
    const fastLow = makeRecord({ attemptId: 's2', mode: 'stopwatch', activeMs: 30_000, score: 600 });
    const fastTie = makeRecord({ attemptId: 's3', mode: 'stopwatch', activeMs: 30_000, score: 600 });
    expect(isBetterPersonalBest(fastLow, slowHigh)).toBe(true);
    expect(isBetterPersonalBest(slowHigh, fastLow)).toBe(false);
    expect(isBetterPersonalBest(fastTie, fastLow)).toBe(false);

    const lowScore = makeRecord({ attemptId: 'c1', mode: 'classic', activeMs: 20_000, score: 500 });
    const highScore = makeRecord({ attemptId: 'c2', mode: 'classic', activeMs: 45_000, score: 560 });
    const highFaster = makeRecord({ attemptId: 'c3', mode: 'classic', activeMs: 35_000, score: 560 });
    expect(isBetterPersonalBest(highScore, lowScore)).toBe(true);
    expect(isBetterPersonalBest(highFaster, highScore)).toBe(true);
    expect(isBetterPersonalBest(highScore, highFaster)).toBe(false);
  });

  it('deduplicates duplicate attemptIds idempotently', () => {
    const r1 = makeRecord({ attemptId: 'dup-1', score: 560 });
    const r2 = makeRecord({ attemptId: 'dup-1', score: 999 });
    expect(deduplicateResults([r1, r2])).toEqual([r1]);
  });
});
