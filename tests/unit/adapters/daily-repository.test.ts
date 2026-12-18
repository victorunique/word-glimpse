import { describe, expect, it } from 'vitest';
import {
  loadAllDailyRecords,
  loadCreditedDates,
  persistCreditedDates,
  persistDailyRecord,
  resetDailyRepositoryCache,
} from '../../../src/adapters/daily-repository';

describe('daily-repository adapter fallback without IndexedDB', () => {
  it('gracefully falls back when IndexedDB is unavailable', async () => {
    resetDailyRepositoryCache();
    expect(await loadAllDailyRecords()).toEqual({});
    expect(await loadCreditedDates()).toEqual([]);
    expect(await persistCreditedDates(['2026-12-17'])).toBe(false);
    expect(
      await persistDailyRecord({
        dateKey: '2026-12-17',
        difficulty: 'beginner',
        activeSave: null,
        firstResult: null,
        bestResult: null,
        lastResult: null,
      }),
    ).toBe(false);
  });
});
