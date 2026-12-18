import type { IDBPTransaction } from 'idb';
import type { BackupPayload } from '../domain/backup/backup-codec';
import { makeDailyRecordKey } from '../domain/daily/daily-record';
import { writePreferencesMirror } from './preferences-mirror';
import { openAppStorage } from './storage';

const ALL_STORES = ['profile', 'attempts', 'snapshots', 'results', 'daily', 'themes', 'bookmarks'] as const;
type BackupTx = IDBPTransaction<unknown, (typeof ALL_STORES)[number][], 'readwrite'>;

async function writeProfileAndSaves(tx: BackupTx, payload: BackupPayload): Promise<void> {
  await tx.objectStore('profile').put(payload.preferences, 'user-preferences');
  await tx.objectStore('profile').put(payload.profileMeta, 'profile-meta');
  await tx.objectStore('profile').put([...payload.creditedDates], 'daily-credited-dates');
  if (payload.normalSave) {
    await tx.objectStore('attempts').put(payload.normalSave, 'normal-active');
    await tx.objectStore('snapshots').put(payload.normalSave.snapshot, payload.normalSave.snapshot.spec.puzzleId);
  }
}

async function writeCollections(tx: BackupTx, payload: BackupPayload): Promise<void> {
  for (const r of payload.results) { await tx.objectStore('results').put(r, r.attemptId); }
  for (const d of Object.values(payload.dailyRecords)) {
    await tx.objectStore('daily').put(d, makeDailyRecordKey(d.dateKey, d.difficulty));
    if (d.activeSave) {
      await tx.objectStore('snapshots').put(d.activeSave.snapshot, d.activeSave.snapshot.spec.puzzleId);
    }
  }
  for (const list of payload.customLists) { await tx.objectStore('themes').put(list, list.listId); }
  for (const bm of payload.bookmarks) { await tx.objectStore('bookmarks').put(bm, bm.gridForm); }
}

export async function restoreBackupAtomically(payload: BackupPayload): Promise<boolean> {
  const handle = await openAppStorage();
  if (!handle.persistent || !handle.db) { return false; }
  const tx = handle.db.transaction([...ALL_STORES], 'readwrite');
  try {
    await Promise.all(ALL_STORES.map((name) => tx.objectStore(name).clear()));
    await writeProfileAndSaves(tx, payload);
    await writeCollections(tx, payload);
    await tx.done;
    writePreferencesMirror(payload.preferences);
    return true;
  } catch {
    try { tx.abort(); } catch { /* Already aborted */ }
    return false;
  }
}
