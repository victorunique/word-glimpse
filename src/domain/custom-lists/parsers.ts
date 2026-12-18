import {
  MAX_IMPORT_BYTES,
  MAX_IMPORT_LINES,
  WORD_LIST_KIND,
  WORD_LIST_SCHEMA_VERSION,
  type RawImportRow,
} from './types';

export type ParseRowsResult =
  | { readonly ok: true; readonly rows: readonly RawImportRow[]; readonly name?: string }
  | { readonly ok: false; readonly error: string };

function checkByteSize(text: string): string | null {
  return new TextEncoder().encode(text).length > MAX_IMPORT_BYTES
    ? 'File exceeds the 2 MiB size limit.'
    : null;
}

export function parsePlainTextRows(text: string): ParseRowsResult {
  const sizeErr = checkByteSize(text);
  if (sizeErr) { return { ok: false, error: sizeErr }; }
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (lines.length > MAX_IMPORT_LINES) {
    return { ok: false, error: `Input exceeds the ${String(MAX_IMPORT_LINES)}-line limit.` };
  }
  const rows: RawImportRow[] = [];
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) { return; }
    const parts = trimmed.includes(',') ? trimmed.split(',') : [trimmed];
    for (const part of parts) {
      const token = part.trim();
      if (token) { rows.push({ lineNumber: idx + 1, rawWord: token, definition: '', example: '' }); }
    }
  });
  return { ok: true, rows };
}

interface CsvState {
  records: { lineNumber: number; fields: string[] }[];
  fields: string[];
  cell: string;
  inQuotes: boolean;
  line: number;
  recordLine: number;
}

function stepCsvQuoted(state: CsvState, source: string, index: number): number {
  const ch = source[index] ?? '';
  if (ch === '"' && source[index + 1] === '"') { state.cell += '"'; return index + 1; }
  if (ch === '"') { state.inQuotes = false; return index; }
  if (ch === '\n') { state.line += 1; }
  state.cell += ch;
  return index;
}

function stepCsvUnquoted(state: CsvState, ch: string): void {
  if (ch === '"' && state.cell.length === 0) { state.inQuotes = true; return; }
  if (ch === ',') { state.fields.push(state.cell); state.cell = ''; return; }
  if (ch === '\r') { return; }
  if (ch === '\n') {
    state.fields.push(state.cell);
    state.records.push({ lineNumber: state.recordLine, fields: state.fields });
    state.fields = [];
    state.cell = '';
    state.line += 1;
    state.recordLine = state.line;
    return;
  }
  state.cell += ch;
}

function scanCsvRecords(source: string): { ok: true; records: CsvState['records'] } | { ok: false; error: string } {
  const state: CsvState = { records: [], fields: [], cell: '', inQuotes: false, line: 1, recordLine: 1 };
  for (let i = 0; i < source.length; i += 1) {
    if (state.inQuotes) { i = stepCsvQuoted(state, source, i); }
    else { stepCsvUnquoted(state, source[i] ?? ''); }
  }
  if (state.inQuotes) { return { ok: false, error: `Unclosed quote near line ${String(state.recordLine)}.` }; }
  if (state.cell.length > 0 || state.fields.length > 0) {
    state.fields.push(state.cell);
    state.records.push({ lineNumber: state.recordLine, fields: state.fields });
  }
  return { ok: true, records: state.records };
}

function mapCsvRecords(records: CsvState['records'], wordIdx: number, defIdx: number, exIdx: number): RawImportRow[] {
  const rows: RawImportRow[] = [];
  for (let i = 1; i < records.length; i += 1) {
    const rec = records[i];
    if (!rec || rec.fields.every((f) => f.trim() === '')) { continue; }
    rows.push({
      lineNumber: rec.lineNumber,
      rawWord: (rec.fields[wordIdx] ?? '').trim(),
      definition: defIdx >= 0 ? (rec.fields[defIdx] ?? '').trim() : '',
      example: exIdx >= 0 ? (rec.fields[exIdx] ?? '').trim() : '',
    });
  }
  return rows;
}

export function parseCsvRows(text: string): ParseRowsResult {
  const sizeErr = checkByteSize(text);
  if (sizeErr) { return { ok: false, error: sizeErr }; }
  const scanned = scanCsvRecords(text.replace(/^\uFEFF/, ''));
  if (!scanned.ok) { return scanned; }
  if (scanned.records.length > MAX_IMPORT_LINES) {
    return { ok: false, error: `CSV exceeds the ${String(MAX_IMPORT_LINES)}-line limit.` };
  }
  const header = scanned.records[0]?.fields.map((h) => h.trim().toLowerCase()) ?? [];
  const wordIdx = header.indexOf('word');
  if (wordIdx < 0) { return { ok: false, error: 'CSV header must include a "word" column.' }; }
  return { ok: true, rows: mapCsvRecords(scanned.records, wordIdx, header.indexOf('definition'), header.indexOf('example')) };
}

function validateJsonEnvelope(parsed: Record<string, unknown>): string | null {
  const kind = parsed['kind'];
  if (kind !== WORD_LIST_KIND) {
    return kind === 'backup' || kind === 'puzzle'
      ? `This is a ${kind} file, not a word-list file.`
      : 'Unsupported JSON file kind. Expected "word-list".';
  }
  if (parsed['schemaVersion'] !== WORD_LIST_SCHEMA_VERSION) {
    return `Unsupported word-list schemaVersion "${String(parsed['schemaVersion'])}".`;
  }
  return Array.isArray(parsed['entries']) ? null : 'Word-list JSON must include an entries array.';
}

export function parseWordListJson(text: string): ParseRowsResult {
  const sizeErr = checkByteSize(text);
  if (sizeErr) { return { ok: false, error: sizeErr }; }
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: 'Invalid JSON syntax.' }; }
  if (!raw || typeof raw !== 'object') { return { ok: false, error: 'JSON root must be an object.' }; }
  const obj = raw as Record<string, unknown>;
  const envErr = validateJsonEnvelope(obj);
  if (envErr) { return { ok: false, error: envErr }; }
  const entries = obj['entries'] as unknown[];
  if (entries.length > MAX_IMPORT_LINES) {
    return { ok: false, error: `Word list exceeds the ${String(MAX_IMPORT_LINES)}-entry limit.` };
  }
  const rows: RawImportRow[] = entries.map((item, idx) => {
    const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return {
      lineNumber: idx + 1,
      rawWord: typeof rec['word'] === 'string' ? rec['word'] : '',
      definition: typeof rec['definition'] === 'string' ? rec['definition'].trim() : '',
      example: typeof rec['example'] === 'string' ? rec['example'].trim() : '',
    };
  });
  const name = typeof obj['name'] === 'string' && obj['name'].trim() ? obj['name'].trim() : 'Imported List';
  return { ok: true, rows, name };
}
