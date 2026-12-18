import { makeDailyRecordKey, type DailyRecord } from '../domain/daily/daily-record';
import { openAppStorage, type StorageHandle } from './storage';

const CREDITED_DATES_KEY = 'daily-credited-dates';

let cachedHandle: Promise<StorageHandle> | null = null;

function getStorage(): Promise<StorageHandle> {
  cachedHandle ??= openAppStorage();
  return cachedHandle;
}

export function resetDailyRepositoryCache(): void {
  cachedHandle = null;
}

export async function loadAllDailyRecords(): Promise<Record<string, DailyRecord>> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return {};
  }
  try {
    const all: unknown[] = await handle.db.getAll('daily');
    const map: Record<string, DailyRecord> = {};
    for (const item of all) {
      const rec = item as Partial<DailyRecord> | undefined;
      if (rec?.dateKey && rec.difficulty) {
        map[makeDailyRecordKey(rec.dateKey, rec.difficulty)] = rec as DailyRecord;
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function persistDailyRecord(record: DailyRecord): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return false;
  }
  try {
    const key = makeDailyRecordKey(record.dateKey, record.difficulty);
    await handle.db.put('daily', record, key);
    if (record.activeSave) {
      await handle.db.put(
        'snapshots',
        record.activeSave.snapshot,
        record.activeSave.snapshot.spec.puzzleId,
      );
    }
    return true;
  } catch {
    return false;
  }
}

export async function loadCreditedDates(): Promise<readonly string[]> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return [];
  }
  try {
    const raw: unknown = await handle.db.get('profile', CREDITED_DATES_KEY);
    return Array.isArray(raw) ? (raw as string[]) : [];
  } catch {
    return [];
  }
}

export async function persistCreditedDates(dates: readonly string[]): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return false;
  }
  try {
    await handle.db.put('profile', [...dates], CREDITED_DATES_KEY);
    return true;
  } catch {
    return false;
  }
}
