import { describe, expect, it } from 'vitest';
import {
  parseCsvRows,
  parsePlainTextRows,
  parseWordListJson,
} from '../../../src/domain/custom-lists/parsers';
import { MAX_IMPORT_BYTES, MAX_IMPORT_LINES } from '../../../src/domain/custom-lists/types';

describe('custom-lists parsers', () => {
  it('parses multi-line paste, comma-separated lists, BOM, blank lines, and phrases', () => {
    const multi = parsePlainTextRows('\uFEFFice cream\r\n\r\nmother-in-law\n  castle  ');
    expect(multi.ok).toBe(true);
    if (multi.ok) {
      expect(multi.rows).toEqual([
        { lineNumber: 1, rawWord: 'ice cream', definition: '', example: '' },
        { lineNumber: 3, rawWord: 'mother-in-law', definition: '', example: '' },
        { lineNumber: 4, rawWord: 'castle', definition: '', example: '' },
      ]);
    }

    const comma = parsePlainTextRows('apple, , banana, ice cream');
    expect(comma.ok).toBe(true);
    if (comma.ok) {
      expect(comma.rows.map((r) => r.rawWord)).toEqual(['apple', 'banana', 'ice cream']);
    }
  });

  it('parses RFC 4180 CSV with BOM, CRLF, quoted commas/newlines, minimal headers, and exact errors', () => {
    const csv = '\uFEFFword,definition,example\r\n"ice cream","Frozen ""sweet""\ndessert, cold","We ate ice cream."\r\ncastle,,\r\n,,\r\n';
    const res = parseCsvRows(csv);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.rows).toHaveLength(2);
      expect(res.rows[0]).toEqual({
        lineNumber: 2,
        rawWord: 'ice cream',
        definition: 'Frozen "sweet"\ndessert, cold',
        example: 'We ate ice cream.',
      });
      expect(res.rows[1]).toEqual({ lineNumber: 4, rawWord: 'castle', definition: '', example: '' });
    }

    const wordOnly = parseCsvRows('word\noak');
    expect(wordOnly.ok).toBe(true);
    if (wordOnly.ok) {
      expect(wordOnly.rows[0]).toEqual({ lineNumber: 2, rawWord: 'oak', definition: '', example: '' });
    }

    const noWord = parseCsvRows('term,meaning\napple,fruit');
    expect(noWord).toEqual({ ok: false, error: 'CSV header must include a "word" column.' });

    const unclosed = parseCsvRows('word,definition\n"unclosed,quote');
    expect(unclosed.ok).toBe(false);
    if (!unclosed.ok) { expect(unclosed.error).toContain('Unclosed quote near line 2'); }
  });

  it('parses valid word-list JSON and rejects puzzle, backup, unknown versions, and malformed roots', () => {
    const valid = JSON.stringify({
      kind: 'word-list',
      schemaVersion: '1.0.0',
      name: 'My List',
      entries: [
        { word: 'kettle', definition: ' Boils water ', example: ' Put the kettle on. ' },
        { word: 42, definition: 10, example: null },
      ],
    });
    const parsed = parseWordListJson(valid);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.name).toBe('My List');
      expect(parsed.rows[0]).toEqual({ lineNumber: 1, rawWord: 'kettle', definition: 'Boils water', example: 'Put the kettle on.' });
      expect(parsed.rows[1]).toEqual({ lineNumber: 2, rawWord: '', definition: '', example: '' });
    }

    const unnamed = parseWordListJson(JSON.stringify({ kind: 'word-list', schemaVersion: '1.0.0', entries: [{ word: 'oak' }] }));
    expect(unnamed.ok && unnamed.name).toBe('Imported List');

    expect(parseWordListJson(JSON.stringify({ kind: 'backup', schemaVersion: '1.0.0' }))).toEqual({
      ok: false,
      error: 'This is a backup file, not a word-list file.',
    });
    expect(parseWordListJson(JSON.stringify({ kind: 'puzzle', schemaVersion: '1.0.0' }))).toEqual({
      ok: false,
      error: 'This is a puzzle file, not a word-list file.',
    });
    expect(parseWordListJson(JSON.stringify({ kind: 'other', schemaVersion: '1.0.0' }))).toEqual({
      ok: false,
      error: 'Unsupported JSON file kind. Expected "word-list".',
    });
    expect(parseWordListJson(JSON.stringify({ kind: 'word-list', schemaVersion: '9.9.9', entries: [] }))).toEqual({
      ok: false,
      error: 'Unsupported word-list schemaVersion "9.9.9".',
    });
    expect(parseWordListJson(JSON.stringify({ kind: 'word-list', schemaVersion: '1.0.0', entries: 'bad' }))).toEqual({
      ok: false,
      error: 'Word-list JSON must include an entries array.',
    });
    expect(parseWordListJson('null')).toEqual({ ok: false, error: 'JSON root must be an object.' });
    expect(parseWordListJson('not json')).toEqual({ ok: false, error: 'Invalid JSON syntax.' });
  });

  it('enforces 2 MiB byte limit and 5,000-line limit across all parsers', () => {
    const oversized = 'a'.repeat(MAX_IMPORT_BYTES + 10);
    expect(parsePlainTextRows(oversized)).toEqual({ ok: false, error: 'File exceeds the 2 MiB size limit.' });
    expect(parseCsvRows(oversized)).toEqual({ ok: false, error: 'File exceeds the 2 MiB size limit.' });
    expect(parseWordListJson(oversized)).toEqual({ ok: false, error: 'File exceeds the 2 MiB size limit.' });

    const tooManyLines = Array.from({ length: MAX_IMPORT_LINES + 2 }, (_, i) => `w${String(i)}`).join('\n');
    expect(parsePlainTextRows(tooManyLines)).toEqual({ ok: false, error: 'Input exceeds the 5000-line limit.' });
    expect(parseCsvRows(`word\n${tooManyLines}`)).toEqual({ ok: false, error: 'CSV exceeds the 5000-line limit.' });

    const tooManyJson = JSON.stringify({
      kind: 'word-list',
      schemaVersion: '1.0.0',
      name: 'Big',
      entries: Array.from({ length: MAX_IMPORT_LINES + 1 }, () => ({ word: 'oak' })),
    });
    expect(parseWordListJson(tooManyJson)).toEqual({ ok: false, error: 'Word list exceeds the 5000-entry limit.' });
  });
});
