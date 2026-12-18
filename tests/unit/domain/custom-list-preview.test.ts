import { describe, expect, it } from 'vitest';
import {
  CSV_STARTER_TEMPLATE,
  exportWordListToCsv,
  exportWordListToJson,
  exportWordListToTxt,
  JSON_STARTER_TEMPLATE,
  sanitiseCsvCell,
} from '../../../src/domain/custom-lists/exporters';
import { parseCsvRows, parseWordListJson } from '../../../src/domain/custom-lists/parsers';
import {
  buildImportPreview,
  filterEligibleEntries,
  selectCustomRoster,
} from '../../../src/domain/custom-lists/preview';

describe('custom-lists preview, roster selection, and exporters', () => {
  it('normalises rows, enforces 128-char boundary, and reports exact issue messages', () => {
    const preview = buildImportPreview([
      { lineNumber: 1, rawWord: 'ice cream', definition: 'Dessert', example: '' },
      { lineNumber: 2, rawWord: 'ICECREAM', definition: '', example: '' },
      { lineNumber: 3, rawWord: 'bad123!', definition: '', example: '' },
      { lineNumber: 4, rawWord: 'a'.repeat(129), definition: '', example: '' },
      { lineNumber: 5, rawWord: '   ', definition: '', example: '' },
      { lineNumber: 6, rawWord: ` ${'b'.repeat(128)} `, definition: '', example: '' },
      { lineNumber: 7, rawWord: 'oak', definition: 'Tree', example: 'An oak tree.' },
    ]);

    expect(preview.validEntries.map((e) => e.entryId)).toEqual([
      'c-icecream-1',
      `c-${'b'.repeat(128)}-6`,
      'c-oak-7',
    ]);
    expect(preview.issues.map((i) => i.message)).toEqual([
      'Line 2: "ICECREAM" duplicates "ICECREAM" from line 1.',
      'Line 3: "bad123!" contains non-English letters.',
      'Line 4: exceeds 128 characters.',
      'Line 5: word is empty.',
    ]);
    expect(preview.buckets.beginner).toBe(1);
    expect(preview.buckets.medium).toBe(1);
  });

  it('filters eligible words at exact boundaries and selects deterministic random or manual rosters', () => {
    const preview = buildImportPreview([
      { lineNumber: 1, rawWord: 'cat', definition: '', example: '' },
      { lineNumber: 2, rawWord: 'dog', definition: '', example: '' },
      { lineNumber: 3, rawWord: 'owl', definition: '', example: '' },
      { lineNumber: 4, rawWord: 'fox', definition: '', example: '' },
      { lineNumber: 5, rawWord: 'bear', definition: '', example: '' },
      { lineNumber: 6, rawWord: 'wolf', definition: '', example: '' },
      { lineNumber: 7, rawWord: 'ab', definition: '', example: '' },
      { lineNumber: 8, rawWord: 'encyclopaedia', definition: '', example: '' },
    ]);
    const filtered = filterEligibleEntries(preview.validEntries, 'beginner');
    expect(filtered.eligible).toHaveLength(6);
    expect(filtered.ineligible).toHaveLength(2);
    expect(filtered.enoughToPlay).toBe(true);
    expect(filtered.reason).toBeNull();

    const exactFour = filterEligibleEntries(filtered.eligible.slice(0, 4), 'beginner');
    expect(exactFour.enoughToPlay).toBe(true);
    const tooFew = filterEligibleEntries(filtered.eligible.slice(0, 3), 'beginner');
    expect(tooFew.enoughToPlay).toBe(false);
    expect(tooFew.reason).toBe('Only 3 words fit Beginner (3-5 letters); need at least 4.');

    const randA = selectCustomRoster(filtered.eligible, 'beginner', 'random', [], 42);
    const randReversed = selectCustomRoster([...filtered.eligible].reverse(), 'beginner', 'random', [], 42);
    expect(randA).toHaveLength(5);
    expect(randA.map((e) => e.gridForm)).toEqual(randReversed.map((e) => e.gridForm));

    const allSixIds = filtered.eligible.map((e) => e.entryId);
    const manual = selectCustomRoster(filtered.eligible, 'beginner', 'manual', allSixIds, 42);
    expect(manual).toHaveLength(5);
  });

  it('neutralises spreadsheet formula injection, quotes special chars, and round-trips exports & templates', () => {
    expect(sanitiseCsvCell('=CMD()')).toBe('"\'=CMD()"');
    expect(sanitiseCsvCell('+1+2')).toBe('"\'+1+2"');
    expect(sanitiseCsvCell('-SUM(A1)')).toBe('"\'-SUM(A1)"');
    expect(sanitiseCsvCell('@evil')).toBe('"\'@evil"');
    expect(sanitiseCsvCell('\t1')).toBe('"\'\t1"');
    expect(sanitiseCsvCell('\r1')).toBe('"\'\r1"');
    expect(sanitiseCsvCell('a,b')).toBe('"a,b"');
    expect(sanitiseCsvCell('a"b')).toBe('"a""b"');
    expect(sanitiseCsvCell('a\nb')).toBe('"a\nb"');
    expect(sanitiseCsvCell('a\rb')).toBe('"a\rb"');
    expect(sanitiseCsvCell('plain')).toBe('plain');

    const list = {
      listId: 'list-1',
      name: 'Garden Words',
      entries: [
        { entryId: 'e1', display: 'rose', gridForm: 'ROSE', definition: '=HYPERLINK("x")', example: 'A red, fragrant rose.' },
        { entryId: 'e2', display: 'oak', gridForm: 'OAK', definition: '', example: '' },
      ],
      createdAt: '2026-12-17T00:00:00.000Z',
      updatedAt: '2026-12-17T00:00:00.000Z',
    };
    const csv = exportWordListToCsv(list);
    expect(csv.split('\n')[0]).toBe('word,definition,example');
    expect(csv).toContain('"\'=HYPERLINK(""x"")"');
    expect(exportWordListToTxt(list)).toBe('rose\noak');

    const json = exportWordListToJson(list);
    expect(json).not.toContain('"definition": ""');
    const parsed = parseWordListJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.name).toBe('Garden Words');
      expect(parsed.rows).toHaveLength(2);
      expect(parsed.rows[0]?.definition).toBe('=HYPERLINK("x")');
      expect(parsed.rows[1]?.definition).toBe('');
    }

    expect(parseCsvRows(CSV_STARTER_TEMPLATE).ok).toBe(true);
    expect(parseWordListJson(JSON_STARTER_TEMPLATE).ok).toBe(true);
  });
});
