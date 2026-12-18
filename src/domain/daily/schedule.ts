import type { DifficultyId } from '../content/difficulty';
import { GENERATOR_VERSION, RULES_VERSION, type PuzzleSpec } from '../generator/types';
import { diffCalendarDays } from './calendar-date';

export const DAILY_SCHEDULE_VERSION = '1.0.0';
export const DAILY_EPOCH_DATE_KEY = '2026-01-01';

export function resolveDailyThemeId(dateKey: string, themeOrder: readonly string[]): string {
  if (themeOrder.length === 0) {
    return 'ireland';
  }
  const offset = diffCalendarDays(DAILY_EPOCH_DATE_KEY, dateKey);
  const len = themeOrder.length;
  const idx = ((offset % len) + len) % len;
  return themeOrder[idx] ?? themeOrder[0] ?? 'ireland';
}

export function buildDailyPuzzleSpec(
  dateKey: string,
  difficulty: DifficultyId,
  themeId: string,
  contentVersion: string,
): PuzzleSpec {
  return {
    puzzleId: `daily-${DAILY_SCHEDULE_VERSION}-${dateKey}-${difficulty}`,
    seed: `daily:${DAILY_SCHEDULE_VERSION}:${dateKey}:${difficulty}`,
    source: 'daily',
    themeIds: [themeId],
    difficulty,
    rulesVersion: RULES_VERSION,
    generatorVersion: GENERATOR_VERSION,
    contentVersion,
    dateKey,
  };
}
