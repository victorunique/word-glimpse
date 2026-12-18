import { useEffect, useRef, useState, type ChangeEvent, type ReactElement } from 'react';
import { restoreBackupAtomically } from '../../adapters/backup-repository';
import { useGameStore } from '../../app/store/game-store';
import { useLearningStore } from '../../app/store/learning-store';
import { usePreferencesStore } from '../../app/store/preferences-store';
import {
  createBackupDocument,
  parseAndVerifyBackup,
  summarizeBackupPayload,
  type BackupDocument,
  type BackupPayload,
  type BackupSummary,
} from '../../domain/backup/backup-codec';

function collectCurrentPayload(): BackupPayload {
  const g = useGameStore.getState();
  const l = useLearningStore.getState();
  const p = usePreferencesStore.getState().preferences;
  return {
    preferences: p,
    profileMeta: { lastNormalDifficulty: g.lastNormalDifficulty, onboardingDismissed: g.onboardingDismissed },
    normalSave: g.normalSave,
    results: g.results,
    dailyRecords: g.dailyRecords,
    creditedDates: g.creditedDates,
    customLists: l.customLists,
    bookmarks: l.bookmarks,
  };
}

function downloadBackupJson(doc: BackupDocument): void {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wordglimpse-backup-${doc.exportedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function SummaryList({ title, summary }: { readonly title: string; readonly summary: BackupSummary }): ReactElement {
  return (
    <div className="rounded-xl p-3 text-xs" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <p className="font-bold">{title}</p>
      <p>Games: {summary.gamesRecorded} · Daily: {summary.dailyRecords} · Streak days: {summary.creditedDays}</p>
      <p>Word lists: {summary.customLists} · Saved words: {summary.savedWords} · Theme: {summary.appearance}</p>
    </div>
  );
}

function RestoreConfirmDialog({
  pending, currentSummary, onExportCurrent, onCancel, onConfirm,
}: {
  readonly pending: BackupDocument | null; readonly currentSummary: BackupSummary;
  readonly onExportCurrent: () => void; readonly onCancel: () => void; readonly onConfirm: () => void;
}): ReactElement | null {
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (pending) { cancelRef.current?.focus(); } }, [pending]);
  if (!pending) { return null; }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="restore-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="wg-card flex w-full max-w-md flex-col gap-3 p-6">
        <h2 id="restore-title" className="text-2xl">Replace local data?</h2>
        <SummaryList title="Current data" summary={currentSummary} />
        <SummaryList title="Backup file" summary={summarizeBackupPayload(pending.payload)} />
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" onClick={onExportCurrent} className="wg-btn-secondary px-3 text-xs">Export current data</button>
          <button ref={cancelRef} type="button" onClick={onCancel} className="wg-btn-secondary px-4 text-xs">Cancel</button>
          <button type="button" onClick={onConfirm} className="wg-btn-primary px-4 text-xs">Replace data</button>
        </div>
      </div>
    </div>
  );
}

function readBackupFile(file: File, onText: (txt: string) => void): void {
  const reader = new FileReader();
  reader.onload = (): void => { onText(typeof reader.result === 'string' ? reader.result : ''); };
  reader.readAsText(file);
}

async function applyRestoredPayload(payload: BackupPayload): Promise<boolean> {
  const ok = await restoreBackupAtomically(payload);
  usePreferencesStore.getState().setAppearance(payload.preferences.appearance);
  usePreferencesStore.getState().setTextSize(payload.preferences.textSize);
  usePreferencesStore.getState().setColourAssist(payload.preferences.colourAssist);
  usePreferencesStore.getState().setReducedMotion(payload.preferences.reducedMotion);
  usePreferencesStore.getState().setSound(payload.preferences.sound);
  if (ok) {
    await Promise.all([useGameStore.getState().hydrate(), useLearningStore.getState().hydrateLearning()]);
  } else {
    useGameStore.setState({ results: payload.results, dailyRecords: payload.dailyRecords, creditedDates: payload.creditedDates, normalSave: payload.normalSave });
    useLearningStore.setState({ customLists: payload.customLists, bookmarks: payload.bookmarks });
  }
  return true;
}

function BackupActionsRow({ onExport, onFile }: { readonly onExport: () => void; readonly onFile: (e: ChangeEvent<HTMLInputElement>) => void }): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={onExport} className="wg-btn-secondary px-4 text-sm">Export Backup</button>
      <label className="wg-btn-secondary inline-flex cursor-pointer items-center px-4 text-sm">
        Restore Backup
        <input type="file" accept=".json" onChange={onFile} className="sr-only" />
      </label>
    </div>
  );
}

export function BackupRestorePanel(): ReactElement {
  const [pending, setPending] = useState<BackupDocument | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const exportCurrent = (): void => { downloadBackupJson(createBackupDocument(collectCurrentPayload(), new Date().toISOString())); setStatus('Backup exported.'); setError(null); };
  const onFile = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) { return; }
    readBackupFile(file, (txt) => {
      const res = parseAndVerifyBackup(txt);
      if (!res.ok) { setError(res.error); setPending(null); } else { setError(null); setPending(res.document); }
    });
  };
  const onConfirm = (): void => {
    if (!pending) { return; }
    const doc = pending; setPending(null);
    void applyRestoredPayload(doc.payload).then(() => { setStatus('Backup restored.'); setError(null); });
  };
  return (
    <section aria-labelledby="backup-heading" className="wg-card flex flex-col gap-3 p-5">
      <h2 id="backup-heading" className="text-xl">Backup &amp; Restore</h2>
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>All personal records stay on this device. Clearing browser data may remove them; export a backup to migrate devices.</p>
      <BackupActionsRow onExport={exportCurrent} onFile={onFile} />
      {status && <p role="status" className="text-xs font-bold" style={{ color: 'var(--action-bg)' }}>{status}</p>}
      {error && <p role="alert" className="text-xs font-bold" style={{ color: 'var(--danger)' }}>{error}</p>}
      <RestoreConfirmDialog pending={pending} currentSummary={summarizeBackupPayload(collectCurrentPayload())} onExportCurrent={exportCurrent} onCancel={() => { setPending(null); }} onConfirm={onConfirm} />
    </section>
  );
}
