import { useState, type ChangeEvent, type ReactElement } from 'react';
import { useLearningStore } from '../../app/store/learning-store';
import {
  CSV_STARTER_TEMPLATE,
  exportWordListToCsv,
  exportWordListToJson,
  exportWordListToTxt,
  JSON_STARTER_TEMPLATE,
} from '../../domain/custom-lists/exporters';
import { parseCsvRows, parsePlainTextRows, parseWordListJson } from '../../domain/custom-lists/parsers';
import { buildImportPreview } from '../../domain/custom-lists/preview';
import type { CustomWordList, ImportPreviewResult, RawImportRow } from '../../domain/custom-lists/types';
import { CustomPlayModal } from './CustomPlayModal';
import { ImportPreviewPanel } from './ImportPreviewPanel';

interface WordListsPageProps {
  readonly onStarted: () => void;
}

type InputFormat = 'text' | 'csv' | 'json';

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function parseByFormat(format: InputFormat, raw: string): { rows: readonly RawImportRow[]; error: string | null; detectedName?: string } {
  if (!raw.trim()) { return { rows: [], error: null }; }
  const res = format === 'csv' ? parseCsvRows(raw) : format === 'json' ? parseWordListJson(raw) : parsePlainTextRows(raw);
  if (!res.ok) { return { rows: [], error: res.error }; }
  return res.name ? { rows: res.rows, error: null, detectedName: res.name } : { rows: res.rows, error: null };
}

function SavedListCard({
  list, onPlay, onDelete,
}: {
  readonly list: CustomWordList;
  readonly onPlay: () => void;
  readonly onDelete: () => void;
}): ReactElement {
  return (
    <li className="wg-card flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <h3 className="text-lg font-bold">{list.name}</h3>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{list.entries.length} saved words</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onPlay} className="wg-btn-primary px-4 text-xs">Play</button>
        <button type="button" onClick={() => { triggerDownload(`${list.name}.json`, exportWordListToJson(list), 'application/json'); }} className="wg-btn-secondary px-3 text-xs">JSON</button>
        <button type="button" onClick={() => { triggerDownload(`${list.name}.csv`, exportWordListToCsv(list), 'text/csv'); }} className="wg-btn-secondary px-3 text-xs">CSV</button>
        <button type="button" onClick={() => { triggerDownload(`${list.name}.txt`, exportWordListToTxt(list), 'text/plain'); }} className="wg-btn-secondary px-3 text-xs">TXT</button>
        <button type="button" onClick={onDelete} className="wg-btn-secondary px-3 text-xs" style={{ color: 'var(--danger)' }}>Delete</button>
      </div>
    </li>
  );
}

function WordListsHeader(): ReactElement {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl">My Word Lists</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Create or import TXT, CSV, or JSON lists (up to 2 MiB, 5,000 lines, 128 chars per word). Saved locally on this device.</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => { triggerDownload('wordglimpse-template.csv', CSV_STARTER_TEMPLATE, 'text/csv'); }} className="wg-btn-secondary px-3 text-xs">CSV Template</button>
        <button type="button" onClick={() => { triggerDownload('wordglimpse-template.json', JSON_STARTER_TEMPLATE, 'application/json'); }} className="wg-btn-secondary px-3 text-xs">JSON Template</button>
      </div>
    </div>
  );
}

function FormatBar({ format, onFormat }: { readonly format: InputFormat; readonly onFormat: (f: InputFormat) => void }): ReactElement {
  return (
    <div className="flex gap-2">
      {(['text', 'csv', 'json'] as const).map((f) => (
        <button key={f} type="button" aria-pressed={format === f} onClick={() => { onFormat(f); }} className="rounded-lg border px-3 py-1 text-xs font-bold uppercase" style={format === f ? { backgroundColor: 'var(--surface-tint)', borderColor: 'var(--action-bg)' } : { borderColor: 'var(--control-border)' }}>
          {f === 'text' ? 'Paste / Comma / TXT' : f}
        </button>
      ))}
    </div>
  );
}

function EditorSection({
  name, format, rawInput, preview, parseError, onName, onFormat, onRaw, onFile, onSave,
}: {
  readonly name: string; readonly format: InputFormat; readonly rawInput: string;
  readonly preview: ImportPreviewResult; readonly parseError: string | null;
  readonly onName: (v: string) => void; readonly onFormat: (f: InputFormat) => void;
  readonly onRaw: (v: string) => void; readonly onFile: (e: ChangeEvent<HTMLInputElement>) => void;
  readonly onSave: () => void;
}): ReactElement {
  return (
    <section aria-labelledby="editor-heading" className="wg-card flex flex-col gap-4 p-5">
      <h2 id="editor-heading" className="text-xl">Create or Import Word List</h2>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-1 flex-col gap-1 text-xs font-bold">List Name<input type="text" value={name} onChange={(e) => { onName(e.target.value); }} className="rounded-xl border px-3 py-2 text-sm" style={{ borderColor: 'var(--control-border)', backgroundColor: 'var(--surface-card)' }} /></label>
        <label className="flex flex-col gap-1 text-xs font-bold">Import File (TXT / CSV / JSON)<input type="file" accept=".txt,.csv,.json" onChange={onFile} className="text-xs" /></label>
      </div>
      <FormatBar format={format} onFormat={onFormat} />
      <textarea aria-label="Words input" rows={5} value={rawInput} onChange={(e) => { onRaw(e.target.value); }} placeholder="Enter words one per line or comma-separated (e.g. castle, meadow, ice cream)..." className="w-full rounded-xl border p-3 text-sm" style={{ borderColor: 'var(--control-border)', backgroundColor: 'var(--surface-card)' }} />
      <ImportPreviewPanel preview={preview} parseError={parseError} />
      <div className="flex justify-end"><button type="button" disabled={preview.validEntries.length === 0 || Boolean(parseError)} onClick={onSave} className="wg-btn-primary px-5 text-sm">Save Word List ({preview.validEntries.length})</button></div>
    </section>
  );
}

function SavedListsSection({
  lists, onPlay, onDelete,
}: {
  readonly lists: readonly CustomWordList[];
  readonly onPlay: (l: CustomWordList) => void;
  readonly onDelete: (id: string) => void;
}): ReactElement {
  return (
    <section aria-labelledby="saved-lists-heading" className="flex flex-col gap-3">
      <h2 id="saved-lists-heading" className="text-xl">Saved Lists ({lists.length})</h2>
      {lists.length === 0 ? (
        <p className="wg-card p-5 text-sm" style={{ color: 'var(--text-muted)' }}>Create your first word list above to play custom puzzles.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lists.map((list) => (<SavedListCard key={list.listId} list={list} onPlay={() => { onPlay(list); }} onDelete={() => { onDelete(list.listId); }} />))}
        </ul>
      )}
    </section>
  );
}

function detectFileFormat(filename: string): InputFormat {
  const lower = filename.toLowerCase();
  return lower.endsWith('.csv') ? 'csv' : lower.endsWith('.json') ? 'json' : 'text';
}

function readUploadedFile(
  file: File,
  onLoaded: (fmt: InputFormat, text: string, detectedName?: string) => void,
): void {
  const fmt = detectFileFormat(file.name);
  const reader = new FileReader();
  reader.onload = (): void => {
    const txt = typeof reader.result === 'string' ? reader.result : '';
    const c = parseByFormat(fmt, txt);
    onLoaded(fmt, txt, c.detectedName);
  };
  reader.readAsText(file);
}

export function WordListsPage({ onStarted }: WordListsPageProps): ReactElement {
  const { customLists, saveCustomList, deleteCustomList } = useLearningStore();
  const [name, setName] = useState('My Custom List');
  const [format, setFormat] = useState<InputFormat>('text');
  const [rawInput, setRawInput] = useState('');
  const [playingList, setPlayingList] = useState<CustomWordList | null>(null);
  const parsed = parseByFormat(format, rawInput);
  const preview = buildImportPreview(parsed.rows);
  const handleFile = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (file) { readUploadedFile(file, (fmt, txt, detected) => { setFormat(fmt); setRawInput(txt); if (detected) { setName(detected); } }); }
  };
  const handleSave = (): void => {
    if (preview.validEntries.length === 0) { return; }
    const now = new Date().toISOString();
    saveCustomList({ listId: `custom-${String(Date.now())}`, name: name.trim() || 'Untitled List', entries: preview.validEntries, createdAt: now, updatedAt: now });
    setRawInput('');
  };
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <WordListsHeader />
      <EditorSection name={name} format={format} rawInput={rawInput} preview={preview} parseError={parsed.error} onName={setName} onFormat={setFormat} onRaw={setRawInput} onFile={handleFile} onSave={handleSave} />
      <SavedListsSection lists={customLists} onPlay={setPlayingList} onDelete={deleteCustomList} />
      <CustomPlayModal list={playingList} onClose={() => { setPlayingList(null); }} onStarted={onStarted} />
    </div>
  );
}
