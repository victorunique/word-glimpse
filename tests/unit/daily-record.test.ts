import { describe, expect, it } from 'vitest';
import {
  addCreditedDate,
  applyDailyCompletion,
  computeDailyStreak,
  makeDailyRecordKey,
  shouldCreditDailyStreak,
} from '../../src/domain/daily/daily-record';
import type { GameResultRecord } from '../../src/domain/game/scoring';

function makeResult(overrides: Partial<GameResultRecord>): GameResultRecord {
  return {
    attemptId: 'att-1',
    puzzleId: 'daily-1.0.0-2026-12-17-beginner',
    rulesVersion: '1.0.0',
    mode: 'daily',
    difficulty: 'beginner',
    outcome: 'solved',
    independentlyFoundCount: 4,
    targetCount: 4,
    activeMs: 50_000,
    hintsUsed: 0,
    score: 590,
    eligibleForBest: true,
    completedAt: '2026-12-17T10:00:00.000Z',
    ...overrides,
  };
}

describe('daily-record pure domain', () => {
  it('builds composite daily keys', () => {
    expect(makeDailyRecordKey('2026-12-17', 'hard')).toBe('2026-12-17|hard');
  });

  it('keeps revealed firstResult immutable and updates bestResult only on solved attempts', () => {
    const first = makeResult({
      attemptId: 'att-1',
      outcome: 'revealed',
      score: 380,
      eligibleForBest: false,
    });
    const afterFirst = applyDailyCompletion(undefined, first, '2026-12-17');
    expect(afterFirst.firstResult?.attemptId).toBe('att-1');
    expect(afterFirst.firstResult?.outcome).toBe('revealed');
    expect(afterFirst.bestResult).toBeNull();
    expect(afterFirst.activeSave).toBeNull();

    const second = makeResult({
      attemptId: 'att-2',
      outcome: 'solved',
      score: 560,
      activeMs: 50_000,
      eligibleForBest: true,
    });
    const afterSecond = applyDailyCompletion(afterFirst, second, '2026-12-17');
    expect(afterSecond.firstResult?.attemptId).toBe('att-1');
    expect(afterSecond.bestResult?.attemptId).toBe('att-2');

    const thirdLower = makeResult({
      attemptId: 'att-3',
      outcome: 'solved',
      score: 540,
      activeMs: 40_000,
    });
    const afterThird = applyDailyCompletion(afterSecond, thirdLower, '2026-12-17');
    expect(afterThird.bestResult?.attemptId).toBe('att-2');
    expect(afterThird.lastResult?.attemptId).toBe('att-3');

    const fourthHigher = makeResult({
      attemptId: 'att-4',
      outcome: 'solved',
      score: 600,
      activeMs: 55_000,
    });
    const afterFourth = applyDailyCompletion(afterThird, fourthHigher, '2026-12-17');
    expect(afterFourth.bestResult?.attemptId).toBe('att-4');
  });

  it('credits streak only when puzzleDateKey matches settlementDateKey and outcome is solved or revealed', () => {
    expect(shouldCreditDailyStreak('2026-12-17', '2026-12-17', 'solved')).toBe(true);
    expect(shouldCreditDailyStreak('2026-12-17', '2026-12-17', 'revealed')).toBe(true);
    expect(shouldCreditDailyStreak('2026-12-17', '2026-12-17', 'timedOut')).toBe(false);
    expect(shouldCreditDailyStreak('2026-12-16', '2026-12-17', 'solved')).toBe(false);
    expect(shouldCreditDailyStreak('2026-12-16', '2026-12-17', 'revealed')).toBe(false);
  });

  it('deduplicates credited dates and computes streaks across months, leap days, and years', () => {
    const dates = addCreditedDate(addCreditedDate(['2026-12-16'], '2026-12-17'), '2026-12-17');
    expect(dates).toEqual(['2026-12-16', '2026-12-17']);
    expect(addCreditedDate(dates, 'invalid')).toEqual(dates);

    expect(computeDailyStreak([], '2026-12-17')).toBe(0);
    expect(computeDailyStreak(['invalid', '2026-12-15'], '2026-12-17')).toBe(0);
    expect(computeDailyStreak(['2026-12-15', '2026-12-16'], '2026-12-17')).toBe(2);
    expect(computeDailyStreak(['2026-12-15', '2026-12-16', '2026-12-17'], '2026-12-17')).toBe(3);

    // Across leap year boundary (2028-02-28 -> 2028-02-29 -> 2028-03-01)
    expect(computeDailyStreak(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01')).toBe(3);
    // Across year boundary (2026-12-30 -> 2026-12-31 -> 2027-01-01)
    expect(computeDailyStreak(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01')).toBe(3);
  });
});
