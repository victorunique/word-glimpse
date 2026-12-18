import type { GameResultRecord } from '../domain/game/scoring';
import { openAppStorage, type StorageHandle } from './storage';

let cachedHandle: Promise<StorageHandle> | null = null;

function getStorage(): Promise<StorageHandle> {
  cachedHandle ??= openAppStorage();
  return cachedHandle;
}

export function resetResultsRepositoryCache(): void {
  cachedHandle = null;
}

export async function loadAllGameResults(): Promise<GameResultRecord[]> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return [];
  }
  try {
    const all: unknown[] = await handle.db.getAll('results');
    return all as GameResultRecord[];
  } catch {
    return [];
  }
}

export async function recordGameResultIdempotent(record: GameResultRecord): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return false;
  }
  try {
    const existing: unknown = await handle.db.get('results', record.attemptId);
    if (existing !== undefined) {
      return true;
    }
    await handle.db.put('results', record, record.attemptId);
    return true;
  } catch {
    return false;
  }
}
