import { describe, expect, it } from 'vitest';
import {
  BACKUP_KIND,
  BACKUP_SCHEMA_VERSION,
  createBackupDocument,
  MAX_BACKUP_BYTES,
  parseAndVerifyBackup,
  summarizeBackupPayload,
  type BackupPayload,
} from '../../../src/domain/backup/backup-codec';
import { DEFAULT_PREFERENCES } from '../../../src/domain/preferences/preferences';

function makePayload(): BackupPayload {
  return {
    preferences: { ...DEFAULT_PREFERENCES, appearance: 'dark' },
    profileMeta: { lastNormalDifficulty: 'hard', onboardingDismissed: true },
    normalSave: null,
    results: [],
    dailyRecords: {},
    creditedDates: ['2026-12-16', '2026-12-17'],
    customLists: [],
    bookmarks: [],
  };
}

describe('backup-codec pure domain', () => {
  it('creates a SHA-256 checksummed backup document and verifies round-trip integrity', () => {
    const doc = createBackupDocument(makePayload(), '2026-12-17T12:00:00.000Z');
    expect(doc.kind).toBe(BACKUP_KIND);
    expect(doc.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(doc.checksum).toMatch(/^[0-9a-f]{64}$/);

    const parsed = parseAndVerifyBackup(JSON.stringify(doc));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.document.payload.preferences.appearance).toBe('dark');
      expect(parsed.document.payload.creditedDates).toEqual(['2026-12-16', '2026-12-17']);
      expect(summarizeBackupPayload(parsed.document.payload)).toEqual({
        gamesRecorded: 0,
        dailyRecords: 0,
        creditedDays: 2,
        customLists: 0,
        savedWords: 0,
        appearance: 'dark',
      });
    }
  });

  it('rejects tampered checksums, wrong kinds, unknown versions, incomplete payloads, and oversized files with exact messages', () => {
    const doc = createBackupDocument(makePayload(), '2026-12-17T12:00:00.000Z');
    const tampered = { ...doc, payload: { ...doc.payload, creditedDates: ['2026-12-17'] } };
    expect(parseAndVerifyBackup(JSON.stringify(tampered))).toEqual({
      ok: false,
      error: 'Your current data is unchanged. Backup checksum verification failed.',
    });
    expect(parseAndVerifyBackup(JSON.stringify({ ...doc, kind: 'word-list' }))).toEqual({
      ok: false,
      error: 'Your current data is unchanged. This file is not a WordGlimpse backup.',
    });
    expect(parseAndVerifyBackup(JSON.stringify({ ...doc, schemaVersion: '9.9.9' }))).toEqual({
      ok: false,
      error: 'Your current data is unchanged. Unsupported backup version "9.9.9".',
    });
    expect(parseAndVerifyBackup('not-json')).toEqual({
      ok: false,
      error: 'Your current data is unchanged. Invalid JSON file.',
    });
    expect(parseAndVerifyBackup('null')).toEqual({
      ok: false,
      error: 'Your current data is unchanged. Malformed backup structure.',
    });
    expect(parseAndVerifyBackup('x'.repeat(MAX_BACKUP_BYTES + 10))).toEqual({
      ok: false,
      error: 'Your current data is unchanged. Backup file exceeds 10 MiB limit.',
    });

    const badPayloads = [
      null,
      { ...doc.payload, preferences: null },
      { ...doc.payload, dailyRecords: null },
      { ...doc.payload, results: 'bad' },
      { ...doc.payload, creditedDates: 'bad' },
      { ...doc.payload, customLists: 'bad' },
      { ...doc.payload, bookmarks: 'bad' },
    ];
    for (const badPayload of badPayloads) {
      expect(parseAndVerifyBackup(JSON.stringify({ ...doc, payload: badPayload }))).toEqual({
        ok: false,
        error: 'Your current data is unchanged. Backup payload is incomplete.',
      });
    }
  });
});
