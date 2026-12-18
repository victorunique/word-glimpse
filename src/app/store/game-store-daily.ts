import {
  persistCreditedDates,
  persistDailyRecord,
} from '../../adapters/daily-repository';
import {
  clearActiveNormalGame,
  persistActiveNormalGame,
  type SavedNormalGame,
} from '../../adapters/save-repository';
import {
  addCreditedDate,
  applyDailyCompletion,
  makeDailyRecordKey,
  shouldCreditDailyStreak,
  updateDailyActiveSave,
  type DailyRecord,
} from '../../domain/daily/daily-record';
import type { AttemptState } from '../../domain/game/attempt';
import type { GameResultRecord } from '../../domain/game/scoring';
import type { BoardSnapshot } from '../../domain/generator/types';

export interface SlotSnapshot {
  readonly normalSave: SavedNormalGame | null;
  readonly dailyRecords: Readonly<Record<string, DailyRecord>>;
  readonly creditedDates: readonly string[];
}

export interface SlotUpdateResult extends SlotSnapshot {
  readonly persistPromise: Promise<boolean>;
}

export function checkpointGameSlot(
  themeLabel: string,
  snapshot: BoardSnapshot,
  attempt: AttemptState,
  slots: SlotSnapshot,
): SlotUpdateResult {
  if (attempt.mode === 'daily' && snapshot.spec.dateKey) {
    const dateKey = snapshot.spec.dateKey;
    const key = makeDailyRecordKey(dateKey, snapshot.spec.difficulty);
    const updated = updateDailyActiveSave(
      slots.dailyRecords[key],
      dateKey,
      snapshot.spec.difficulty,
      { themeLabel, snapshot, attempt },
    );
    return {
      ...slots,
      dailyRecords: { ...slots.dailyRecords, [key]: updated },
      persistPromise: persistDailyRecord(updated),
    };
  }
  const nextSave: SavedNormalGame = { themeLabel, snapshot, attempt };
  return { ...slots, normalSave: nextSave, persistPromise: persistActiveNormalGame(nextSave) };
}

export function settleGameSlot(
  record: GameResultRecord,
  snapshot: BoardSnapshot,
  settlementLocalDateKey: string,
  slots: SlotSnapshot,
): SlotSnapshot {
  if (record.mode !== 'daily' || !snapshot.spec.dateKey) {
    void clearActiveNormalGame();
    return { ...slots, normalSave: null };
  }
  const dateKey = snapshot.spec.dateKey;
  const key = makeDailyRecordKey(dateKey, snapshot.spec.difficulty);
  const updated = applyDailyCompletion(slots.dailyRecords[key], record, dateKey);
  void persistDailyRecord(updated);
  const credit = shouldCreditDailyStreak(dateKey, settlementLocalDateKey, record.outcome);
  const creditedDates = credit ? addCreditedDate(slots.creditedDates, dateKey) : slots.creditedDates;
  if (credit) { void persistCreditedDates(creditedDates); }
  return {
    normalSave: slots.normalSave,
    dailyRecords: { ...slots.dailyRecords, [key]: updated },
    creditedDates,
  };
}
