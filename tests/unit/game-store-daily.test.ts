import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBrowserClock, createFixedClock } from '../../src/adapters/clock';
import { setGameStoreClock, useGameStore } from '../../src/app/store/game-store';
import { computeDailyStreak, makeDailyRecordKey } from '../../src/domain/daily/daily-record';

function resetStore(): void {
  useGameStore.setState({
    hydrated: true,
    storagePersistent: false,
    todayDateKey: '2026-12-17',
    lastNormalDifficulty: 'medium',
    onboardingDismissed: true,
    showOnboarding: false,
    themeLabel: '',
    snapshot: null,
    attempt: null,
    normalSave: null,
    dailyRecords: {},
    creditedDates: [],
    results: [],
    lastResult: null,
    generating: false,
    generationError: null,
    pendingNewGame: null,
    statusAnnouncement: null,
    startedAtMonotonicMs: null,
    displayElapsedMs: 0,
  });
}

function solveAllActiveWords(): void {
  const snap = useGameStore.getState().snapshot;
  expect(snap).not.toBeNull();
  for (const p of snap?.placements ?? []) {
    useGameStore.getState().selectCells(p.cells);
  }
}

describe('game-store daily challenge lifecycle', () => {
  beforeEach(() => {
    setGameStoreClock(createFixedClock('2026-12-17T10:00:00', 1_000));
    resetStore();
  });

  afterEach(() => {
    setGameStoreClock(createBrowserClock());
  });

  it('keeps normal save isolated when opening a daily challenge', async () => {
    const startedNormal = await useGameStore.getState().requestStartGame({
      themeIds: ['ireland'],
      difficulty: 'beginner',
      mode: 'classic',
      seed: 'normal-iso-1',
    });
    expect(startedNormal).toBe(true);
    const normalPuzzleId = useGameStore.getState().normalSave?.snapshot.spec.puzzleId;
    expect(normalPuzzleId).toBeDefined();

    const startedDaily = await useGameStore.getState().openDailyChallenge('2026-12-17', 'beginner');
    expect(startedDaily).toBe(true);
    expect(useGameStore.getState().pendingNewGame).toBeNull();
    expect(useGameStore.getState().attempt?.mode).toBe('daily');
    expect(useGameStore.getState().normalSave?.snapshot.spec.puzzleId).toBe(normalPuzzleId);

    expect(useGameStore.getState().resumeNormalGame()).toBe(true);
    expect(useGameStore.getState().snapshot?.spec.puzzleId).toBe(normalPuzzleId);
    expect(useGameStore.getState().attempt?.status).toBe('paused');
  });

  it('tracks immutable revealed firstResult, qualified bestResult, and deduplicated daily streak', async () => {
    await useGameStore.getState().openDailyChallenge('2026-12-17', 'beginner');
    useGameStore.getState().revealAnswers();

    const key = makeDailyRecordKey('2026-12-17', 'beginner');
    const afterReveal = useGameStore.getState().dailyRecords[key];
    expect(afterReveal?.firstResult?.outcome).toBe('revealed');
    expect(afterReveal?.bestResult).toBeNull();
    expect(computeDailyStreak(useGameStore.getState().creditedDates, '2026-12-17')).toBe(1);

    // Replay same daily puzzle and solve all words independently
    useGameStore.getState().restartSameBoard();
    solveAllActiveWords();
    const afterSolve = useGameStore.getState().dailyRecords[key];
    expect(afterSolve?.firstResult?.outcome).toBe('revealed');
    expect(afterSolve?.bestResult?.outcome).toBe('solved');
    expect(computeDailyStreak(useGameStore.getState().creditedDates, '2026-12-17')).toBe(1);
  });

  it('preserves active dateKey across midnight rollover and does not credit streak next day', async () => {
    await useGameStore.getState().openDailyChallenge('2026-12-17', 'beginner');
    expect(useGameStore.getState().snapshot?.spec.dateKey).toBe('2026-12-17');

    // Cross local midnight into 2026-12-18
    setGameStoreClock(createFixedClock('2026-12-18T00:05:00', 5_000));
    useGameStore.getState().refreshLocalDate();
    expect(useGameStore.getState().todayDateKey).toBe('2026-12-18');
    expect(useGameStore.getState().snapshot?.spec.dateKey).toBe('2026-12-17');

    // Finish yesterday's puzzle after midnight -> treated as catch-up, no streak credit
    useGameStore.getState().revealAnswers();
    expect(useGameStore.getState().creditedDates).toEqual([]);
    expect(computeDailyStreak(useGameStore.getState().creditedDates, '2026-12-18')).toBe(0);
  });

  it('blocks new start on 31-day-old date but allows resuming an existing unfinished save', async () => {
    const blocked = await useGameStore.getState().openDailyChallenge('2026-11-16', 'beginner');
    expect(blocked).toBe(false);
    expect(useGameStore.getState().generationError).toContain('30-day');

    // Start on day 30 (2026-11-17) while still inside window
    const ok30 = await useGameStore.getState().openDailyChallenge('2026-11-17', 'beginner');
    expect(ok30).toBe(true);
    useGameStore.getState().pauseGame();

    // Advance clock by 2 days so 2026-11-17 is now 32 days ago
    setGameStoreClock(createFixedClock('2026-12-19T09:00:00', 8_000));
    useGameStore.getState().refreshLocalDate();
    const resumed = await useGameStore.getState().openDailyChallenge('2026-11-17', 'beginner');
    expect(resumed).toBe(true);
    expect(useGameStore.getState().snapshot?.spec.dateKey).toBe('2026-11-17');
  });
});
