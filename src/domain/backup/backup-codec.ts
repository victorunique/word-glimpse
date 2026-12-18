import type { SavedNormalGame, ProfileMeta } from '../../adapters/save-repository';
import type { CustomWordList } from '../custom-lists/types';
import type { DailyRecord } from '../daily/daily-record';
import type { GameResultRecord } from '../game/scoring';
import type { SavedWordBookmark } from '../learning/vocabulary';
import type { UserPreferences } from '../preferences/preferences';
import { sha256Bytes } from '../prng/sha256';

export const BACKUP_KIND = 'backup';
export const BACKUP_SCHEMA_VERSION = '1.0.0';
export const APP_VERSION = '1.0.0';
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
const UNCHANGED_PREFIX = 'Your current data is unchanged.';

export interface BackupPayload {
  readonly preferences: UserPreferences;
  readonly profileMeta: ProfileMeta;
  readonly normalSave: SavedNormalGame | null;
  readonly results: readonly GameResultRecord[];
  readonly dailyRecords: Readonly<Record<string, DailyRecord>>;
  readonly creditedDates: readonly string[];
  readonly customLists: readonly CustomWordList[];
  readonly bookmarks: readonly SavedWordBookmark[];
}

export interface BackupDocument {
  readonly kind: typeof BACKUP_KIND;
  readonly schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  readonly appVersion: string;
  readonly exportedAt: string;
  readonly payload: BackupPayload;
  readonly checksum: string;
}

export interface BackupSummary {
  readonly gamesRecorded: number;
  readonly dailyRecords: number;
  readonly creditedDays: number;
  readonly customLists: number;
  readonly savedWords: number;
  readonly appearance: UserPreferences['appearance'];
}

export type ParseBackupResult =
  | { readonly ok: true; readonly document: BackupDocument }
  | { readonly ok: false; readonly error: string };

export function computePayloadChecksum(payload: BackupPayload): string {
  const bytes = sha256Bytes(new TextEncoder().encode(JSON.stringify(payload)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createBackupDocument(payload: BackupPayload, exportedAtIso: string): BackupDocument {
  return {
    kind: BACKUP_KIND,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: exportedAtIso,
    payload,
    checksum: computePayloadChecksum(payload),
  };
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidPayloadObject(raw: unknown): raw is BackupPayload {
  if (!isRecordObject(raw)) { return false; }
  const requiredArrays = ['results', 'creditedDates', 'customLists', 'bookmarks'];
  const arraysOk = requiredArrays.every((key) => Array.isArray(raw[key]));
  return arraysOk && isRecordObject(raw['preferences']) && isRecordObject(raw['dailyRecords']);
}

function failBackup(reason: string): ParseBackupResult {
  return { ok: false, error: `${UNCHANGED_PREFIX} ${reason}` };
}

export function parseAndVerifyBackup(rawText: string): ParseBackupResult {
  if (new TextEncoder().encode(rawText).length > MAX_BACKUP_BYTES) {
    return failBackup('Backup file exceeds 10 MiB limit.');
  }
  let raw: unknown;
  try { raw = JSON.parse(rawText); } catch { return failBackup('Invalid JSON file.'); }
  if (!raw || typeof raw !== 'object') { return failBackup('Malformed backup structure.'); }
  const obj = raw as Record<string, unknown>;
  if (obj['kind'] !== BACKUP_KIND) { return failBackup('This file is not a WordGlimpse backup.'); }
  if (obj['schemaVersion'] !== BACKUP_SCHEMA_VERSION) {
    return failBackup(`Unsupported backup version "${String(obj['schemaVersion'])}".`);
  }
  if (!isValidPayloadObject(obj['payload'])) { return failBackup('Backup payload is incomplete.'); }
  const expected = computePayloadChecksum(obj['payload']);
  if (obj['checksum'] !== expected) { return failBackup('Backup checksum verification failed.'); }
  return { ok: true, document: obj as unknown as BackupDocument };
}

export function summarizeBackupPayload(payload: BackupPayload): BackupSummary {
  return {
    gamesRecorded: payload.results.length,
    dailyRecords: Object.keys(payload.dailyRecords).length,
    creditedDays: payload.creditedDates.length,
    customLists: payload.customLists.length,
    savedWords: payload.bookmarks.length,
    appearance: payload.preferences.appearance,
  };
}
