import type { DifficultyId } from '../content/difficulty';
import type { AttemptOutcome, AttemptState } from '../game/attempt';
import type { GameResultRecord } from '../game/scoring';
import { isBetterPersonalBest } from '../game/statistics';
import type { BoardSnapshot } from '../generator/types';
import { addCalendarDays, dateKeyToDayNumber, parseDateKey } from './calendar-date';

export interface SavedDailyGame {
  readonly themeLabel: string;
  readonly snapshot: BoardSnapshot;
  readonly attempt: AttemptState;
}

export interface DailyRecord {
  readonly dateKey: string;
  readonly difficulty: DifficultyId;
  readonly activeSave: SavedDailyGame | null;
  readonly firstResult: GameResultRecord | null;
  readonly bestResult: GameResultRecord | null;
  readonly lastResult: GameResultRecord | null;
}

export function makeDailyRecordKey(dateKey: string, difficulty: DifficultyId): string {
  return `${dateKey}|${difficulty}`;
}

export function updateDailyActiveSave(
  existing: DailyRecord | undefined,
  dateKey: string,
  difficulty: DifficultyId,
  activeSave: SavedDailyGame | null,
): DailyRecord {
  return {
    dateKey,
    difficulty,
    activeSave,
    firstResult: existing?.firstResult ?? null,
    bestResult: existing?.bestResult ?? null,
    lastResult: existing?.lastResult ?? null,
  };
}

export function applyDailyCompletion(
  existing: DailyRecord | undefined,
  record: GameResultRecord,
  dateKey: string,
): DailyRecord {
  const firstResult = existing?.firstResult ?? record;
  let bestResult = existing?.bestResult ?? null;
  if (record.outcome === 'solved') {
    if (!bestResult || isBetterPersonalBest(record, bestResult)) {
      bestResult = record;
    }
  }
  return {
    dateKey,
    difficulty: record.difficulty,
    activeSave: null,
    firstResult,
    bestResult,
    lastResult: record,
  };
}

export function shouldCreditDailyStreak(
  puzzleDateKey: string,
  settlementDateKey: string,
  outcome: AttemptOutcome,
): boolean {
  if (puzzleDateKey !== settlementDateKey) {
    return false;
  }
  return outcome === 'solved' || outcome === 'revealed';
}

export function addCreditedDate(
  creditedDates: readonly string[],
  dateKey: string,
): readonly string[] {
  if (!parseDateKey(dateKey)) {
    return creditedDates;
  }
  if (creditedDates.includes(dateKey)) {
    return creditedDates;
  }
  return [...creditedDates, dateKey].sort();
}

export function computeDailyStreak(
  creditedDates: readonly string[],
  todayKey: string,
): number {
  const daySet = new Set<number>();
  for (const key of creditedDates) {
    if (parseDateKey(key)) {
      daySet.add(dateKeyToDayNumber(key));
    }
  }
  const todayNum = dateKeyToDayNumber(todayKey);
  const yesterdayNum = dateKeyToDayNumber(addCalendarDays(todayKey, -1));
  let cursor = daySet.has(todayNum) ? todayNum : daySet.has(yesterdayNum) ? yesterdayNum : null;
  if (cursor === null) {
    return 0;
  }
  let streak = 0;
  while (daySet.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}
