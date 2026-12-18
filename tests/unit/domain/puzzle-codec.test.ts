import { describe, expect, it } from 'vitest';
import type { BoardSnapshot } from '../../../src/domain/generator/types';
import {
  decodePuzzleSharePayload,
  encodePuzzleShare,
  extractShareParamFromHash,
  MAX_SHARE_URL_LENGTH,
  PUZZLE_SHARE_KIND,
  PUZZLE_SHARE_VERSION,
  resolveSharedDailyRouting,
} from '../../../src/domain/share/puzzle-codec';

function makeSnapshot(overrides: Partial<BoardSnapshot['spec']> = {}): BoardSnapshot {
  return {
    spec: {
      puzzleId: 'p-ireland-beginner-seed1',
      seed: 'seed1',
      source: 'builtin',
      themeIds: ['ireland'],
      difficulty: 'beginner',
      rulesVersion: '1.0.0',
      generatorVersion: '1.0.0',
      contentVersion: '1.0.0-c4',
      ...overrides,
    },
    grid: [['A']],
    targets: [
      {
        lexemeId: 'l1',
        display: 'castle',
        gridForm: 'CASTLE',
        partOfSpeech: 'noun',
        ipaGB: '/ˈkɑːsəl/',
        definition: 'A fortified building - café.',
        example: 'We saw a castle.',
      },
      {
        lexemeId: 'l2',
        display: 'oak',
        gridForm: 'OAK',
        partOfSpeech: 'noun',
        ipaGB: '',
        definition: '',
        example: '',
      },
    ],
    allowedDirections: ['E', 'S'],
    placements: [],
    validPathsByWord: {},
  };
}

describe('puzzle-codec pure domain', () => {
  it('encodes and decodes builtin, daily, and UTF-8 custom puzzles cleanly without personal state', () => {
    const encoded = encodePuzzleShare(makeSnapshot(), 'Ireland', 'https://wordglimpse.app/');
    expect(encoded.exceedsUrlBudget).toBe(false);
    expect(encoded.url.startsWith('https://wordglimpse.app/play#p=')).toBe(true);
    const param = extractShareParamFromHash(new URL(encoded.url).hash);
    expect(param).not.toBeNull();
    expect(param).not.toMatch(/[+/=]/);
    expect(encoded.includedWords).toEqual([]);

    const decoded = decodePuzzleSharePayload(param ?? '');
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.payload.kind).toBe(PUZZLE_SHARE_KIND);
      expect(decoded.payload.schemaVersion).toBe(PUZZLE_SHARE_VERSION);
      expect(decoded.payload.source).toBe('builtin');
      expect(decoded.payload.themeIds).toEqual(['ireland']);
      expect(decoded.payload.seed).toBe('seed1');
    }

    const customEnc = encodePuzzleShare(makeSnapshot({ source: 'custom', themeIds: ['c1'] }), 'My List', 'https://wordglimpse.app');
    const customToken = extractShareParamFromHash(new URL(customEnc.url).hash);
    const customDec = decodePuzzleSharePayload(customToken ?? '');
    expect(customDec.ok).toBe(true);
    if (customDec.ok) {
      expect(customDec.payload.words?.[0]).toEqual({ display: 'castle', definition: 'A fortified building - café.', example: 'We saw a castle.' });
      expect(customDec.payload.words?.[1]).toEqual({ display: 'oak' });
    }

    const dailyEncoded = encodePuzzleShare(
      makeSnapshot({ source: 'daily', dateKey: '2026-12-17' }),
      'Ireland',
      'https://wordglimpse.app',
    );
    const dailyDecoded = decodePuzzleSharePayload(dailyEncoded.jsonFileContent);
    expect(dailyDecoded.ok && dailyDecoded.payload.dateKey).toBe('2026-12-17');
  });

  it('flags URLs exceeding 2,000 chars and still decodes full puzzle JSON file', () => {
    const snap = makeSnapshot({ source: 'custom', themeIds: ['custom-1'] });
    const manyTargets = Array.from({ length: 20 }, (_, i) => ({
      lexemeId: `c-${String(i)}`,
      display: `customword${String(i)}`,
      gridForm: `CUSTOMWORD${String(i)}`,
      partOfSpeech: 'noun' as const,
      ipaGB: '',
      definition: 'A reasonably long definition to push the encoded URL length over the 2000 character budget.',
      example: 'An example sentence that also adds realistic bytes to the shared custom puzzle payload.',
    }));
    const encoded = encodePuzzleShare({ ...snap, targets: manyTargets }, 'My List', 'https://wordglimpse.app');
    expect(encoded.includedWords).toHaveLength(20);
    expect(encoded.url.length).toBeGreaterThan(MAX_SHARE_URL_LENGTH);
    expect(encoded.exceedsUrlBudget).toBe(true);

    const fromFile = decodePuzzleSharePayload(encoded.jsonFileContent);
    expect(fromFile.ok).toBe(true);
    if (fromFile.ok) {
      expect(fromFile.payload.source).toBe('custom');
      expect(fromFile.payload.words).toHaveLength(20);
      expect(fromFile.payload.themeLabel).toBe('My List');
    }
  });

  it('rejects backup, word-list, invalid version, invalid source/difficulty/seed/themes, oversized, and corrupt tokens', () => {
    expect(extractShareParamFromHash('')).toBeNull();
    expect(extractShareParamFromHash('#other=1')).toBeNull();
    expect(extractShareParamFromHash('#p=   ')).toBeNull();
    expect(extractShareParamFromHash('p=  abc  ')).toBe('abc');

    const bad = [
      '',
      '!!!not-base64!!!',
      'abc!',
      '!abc',
      'null',
      'a'.repeat(130 * 1024),
      JSON.stringify({ kind: 'backup', schemaVersion: '1.0.0' }),
      JSON.stringify({ kind: 'word-list', schemaVersion: '1.0.0' }),
      JSON.stringify({ kind: 'puzzle', schemaVersion: '9.9.9', source: 'builtin', difficulty: 'beginner', seed: 's', themeIds: ['ireland'], rulesVersion: '1.0.0', generatorVersion: '1.0.0', contentVersion: '1.0.0-c4' }),
      JSON.stringify({ kind: 'puzzle', schemaVersion: '1.0.0', source: 'unknown', difficulty: 'beginner', seed: 's', themeIds: ['ireland'], rulesVersion: '1.0.0', generatorVersion: '1.0.0', contentVersion: '1.0.0-c4' }),
      JSON.stringify({ kind: 'puzzle', schemaVersion: '1.0.0', source: 'builtin', difficulty: 'impossible', seed: 's', themeIds: ['ireland'], rulesVersion: '1.0.0', generatorVersion: '1.0.0', contentVersion: '1.0.0-c4' }),
      JSON.stringify({ kind: 'puzzle', schemaVersion: '1.0.0', source: 'builtin', difficulty: 'beginner', seed: '   ', themeIds: ['ireland'], rulesVersion: '1.0.0', generatorVersion: '1.0.0', contentVersion: '1.0.0-c4' }),
      JSON.stringify({ kind: 'puzzle', schemaVersion: '1.0.0', source: 'builtin', difficulty: 'beginner', seed: 's', themeIds: [], rulesVersion: '1.0.0', generatorVersion: '1.0.0', contentVersion: '1.0.0-c4' }),
      JSON.stringify({ kind: 'puzzle', schemaVersion: '1.0.0', source: 'custom', difficulty: 'beginner', seed: 's', themeIds: ['c'], rulesVersion: '1.0.0', generatorVersion: '1.0.0', contentVersion: '1.0.0-c4', words: [] }),
    ];
    for (const raw of bad) {
      const res = decodePuzzleSharePayload(raw);
      expect(res.ok).toBe(false);
      if (!res.ok) { expect(res.message).toBe("This puzzle can't be opened."); }
    }
  });

  it('routes shared daily puzzles by recipient local date (today, archive, practice)', () => {
    expect(resolveSharedDailyRouting('2026-12-17', '2026-12-17')).toBe('today');
    expect(resolveSharedDailyRouting('2026-11-17', '2026-12-17')).toBe('archive');
    expect(resolveSharedDailyRouting('2026-11-16', '2026-12-17')).toBe('practice');
    expect(resolveSharedDailyRouting('2026-12-18', '2026-12-17')).toBe('practice');
    expect(resolveSharedDailyRouting('invalid', '2026-12-17')).toBe('practice');
  });
});
