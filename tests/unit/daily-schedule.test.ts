import { describe, expect, it } from 'vitest';
import {
  buildDailyPuzzleSpec,
  DAILY_EPOCH_DATE_KEY,
  DAILY_SCHEDULE_VERSION,
  resolveDailyThemeId,
} from '../../src/domain/daily/schedule';
import { GENERATOR_VERSION, RULES_VERSION } from '../../src/domain/generator/types';

describe('daily schedule pure domain', () => {
  const themeOrder = ['ireland', 'united-kingdom', 'artificial-intelligence', 'computer-science'];

  it('deterministically rotates themes across positive and negative day offsets', () => {
    expect(resolveDailyThemeId(DAILY_EPOCH_DATE_KEY, themeOrder)).toBe('ireland');
    expect(resolveDailyThemeId('2026-01-02', themeOrder)).toBe('united-kingdom');
    expect(resolveDailyThemeId('2026-01-05', themeOrder)).toBe('ireland');
    expect(resolveDailyThemeId('2025-12-31', themeOrder)).toBe('computer-science');
    expect(resolveDailyThemeId('2026-01-01', [])).toBe('ireland');
  });

  it('builds a stable daily PuzzleSpec independent of user state', () => {
    const spec = buildDailyPuzzleSpec('2026-12-17', 'medium', 'ireland', '0.3.0-c3');
    expect(spec).toEqual({
      puzzleId: `daily-${DAILY_SCHEDULE_VERSION}-2026-12-17-medium`,
      seed: `daily:${DAILY_SCHEDULE_VERSION}:2026-12-17:medium`,
      source: 'daily',
      themeIds: ['ireland'],
      difficulty: 'medium',
      rulesVersion: RULES_VERSION,
      generatorVersion: GENERATOR_VERSION,
      contentVersion: '0.3.0-c3',
      dateKey: '2026-12-17',
    });
  });
});
