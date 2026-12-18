import { describe, expect, it } from 'vitest';
import { normaliseWord } from '../../../src/domain/normaliser/normaliser';

describe('normaliseWord', () => {
  it('converts plain English words to uppercase gridForm', () => {
    const result = normaliseWord('Castle', 1);
    expect(result).toEqual({
      ok: true,
      display: 'Castle',
      gridForm: 'CASTLE',
      lineNumber: 1,
    });
  });

  it('strips spaces, apostrophes, and hyphens while preserving display', () => {
    expect(normaliseWord('ice cream', 2)).toEqual({
      ok: true,
      display: 'ice cream',
      gridForm: 'ICECREAM',
      lineNumber: 2,
    });
    expect(normaliseWord('mother-in-law', 3)).toEqual({
      ok: true,
      display: 'mother-in-law',
      gridForm: 'MOTHERINLAW',
      lineNumber: 3,
    });
    expect(normaliseWord("St Patrick’s Day", 4)).toEqual({
      ok: true,
      display: "St Patrick’s Day",
      gridForm: 'STPATRICKSDAY',
      lineNumber: 4,
    });
    expect(normaliseWord('co–op', 5)).toEqual({
      ok: true,
      display: 'co–op',
      gridForm: 'COOP',
      lineNumber: 5,
    });
  });

  it('trims surrounding whitespace on display', () => {
    const result = normaliseWord('  Dublin  ', 6);
    expect(result).toEqual({
      ok: true,
      display: 'Dublin',
      gridForm: 'DUBLIN',
      lineNumber: 6,
    });
  });

  it('rejects empty or punctuation-only input', () => {
    expect(normaliseWord('   ', 7)).toEqual({
      ok: false,
      raw: '   ',
      lineNumber: 7,
      reason: 'empty',
    });
    expect(normaliseWord("--- ' '", 8)).toEqual({
      ok: false,
      raw: "--- ' '",
      lineNumber: 8,
      reason: 'empty',
    });
  });

  it('rejects words with digits or non-ASCII letters', () => {
    expect(normaliseWord('café', 9)).toEqual({
      ok: false,
      raw: 'café',
      lineNumber: 9,
      reason: 'invalid-characters',
    });
    expect(normaliseWord('GPT4', 10)).toEqual({
      ok: false,
      raw: 'GPT4',
      lineNumber: 10,
      reason: 'invalid-characters',
    });
  });

  it('normalises decomposed unicode before checking characters', () => {
    const decomposed = 'cafe\u0301';
    const result = normaliseWord(decomposed, 11);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('invalid-characters');
    }
  });
});
