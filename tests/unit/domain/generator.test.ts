import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIFFICULTY_ORDER, type DifficultyId } from '../../../src/domain/content/difficulty';
import type { Lexeme, Theme } from '../../../src/domain/content/validator';
import { generatePuzzle } from '../../../src/domain/generator/generator';
import { fillEmptyCells, placeWordsBounded } from '../../../src/domain/generator/placer';
import { selectTargetWords } from '../../../src/domain/generator/selector';
import {
  GENERATOR_VERSION,
  RULES_VERSION,
  type PuzzleSpec,
  type TargetWord,
} from '../../../src/domain/generator/types';
import { createMulberry32 } from '../../../src/domain/prng/mulberry32';

interface SampleBundle {
  readonly contentVersion: string;
  readonly themes: readonly Theme[];
  readonly lexemes: readonly Lexeme[];
}

const bundle = JSON.parse(
  readFileSync(resolve(process.cwd(), 'src/assets/content/c2-themes.json'), 'utf8'),
) as SampleBundle;

function getThemeLexemes(themeId: string): Lexeme[] {
  const theme = bundle.themes.find((t) => t.themeId === themeId);
  if (!theme) {
    throw new Error(`Missing theme ${themeId}`);
  }
  const map = new Map(bundle.lexemes.map((l) => [l.lexemeId, l]));
  return theme.lexemeIds.map((id) => map.get(id)).filter((l): l is Lexeme => Boolean(l));
}

function makeSpec(difficulty: DifficultyId, seed = 'fixed-seed-1'): PuzzleSpec {
  return {
    puzzleId: `p-${difficulty}-${seed}`,
    seed,
    source: 'builtin',
    themeIds: ['ireland'],
    difficulty,
    rulesVersion: RULES_VERSION,
    generatorVersion: GENERATOR_VERSION,
    contentVersion: bundle.contentVersion,
  };
}

function makeTarget(id: string, word: string): TargetWord {
  return {
    lexemeId: id,
    display: word,
    gridForm: word,
    partOfSpeech: 'noun',
    ipaGB: '/test/',
    definition: 'Test.',
    example: 'Test.',
  };
}

describe('word selector rules', () => {
  it('deduplicates gridForm, sorts deterministically by lexemeId, and enforces exact length bounds', () => {
    const mk = (id: string, display: string): Lexeme => ({
      lexemeId: id,
      display,
      gridForm: display.replace(/\s+/g, '').toUpperCase(),
      partOfSpeech: 'noun',
      ipaGB: '/t/',
      definition: 'd',
      example: 'e',
      sourceRef: 's',
    });
    const candidates = [
      mk('b', 'AB'), // length 2 -> too short for beginner (3-5)
      mk('c', 'CAT'), // length 3 -> exact min
      mk('a', 'APPLE'), // length 5 -> exact max
      mk('d', 'CAT'), // duplicate gridForm
      mk('e', 'DOG'),
      mk('f', 'FOX'),
      mk('g', 'SIXLET'), // length 6 -> too long for beginner
    ];
    const res = selectTargetWords(candidates, 'beginner', 'builtin', createMulberry32(1));
    expect(res.ok).toBe(true);
    if (res.ok) {
      const forms = res.targets.map((t) => t.gridForm).sort();
      expect(forms).toEqual(['APPLE', 'CAT', 'DOG', 'FOX']);
    }

    const customTooShort = selectTargetWords([mk('x', 'AB')], 'beginner', 'custom', createMulberry32(1));
    expect(customTooShort.ok).toBe(false);
    if (!customTooShort.ok) {
      expect(customTooShort.reason).toBe('invalid-words');
      expect(customTooShort.problemWords).toEqual(['AB']);
      expect(customTooShort.message).toContain('3-5 letters');
    }
  });
});

describe('bounded backtracking placer and filler', () => {
  it('places crossing words, backtracks cleanly when constrained, and fills empty cells with A-Z', () => {
    // 4x4 grid with 4 words of length 4 -> requires tight placement and backtracking
    const targets = [
      makeTarget('w1', 'CATS'),
      makeTarget('w2', 'CARS'),
      makeTarget('w3', 'ARTS'),
      makeTarget('w4', 'STAR'),
    ];
    const placed = placeWordsBounded(targets, 4, ['E', 'S'], createMulberry32(7), 5000, 2);
    expect(placed.ok).toBe(true);
    if (placed.ok) {
      expect(placed.placements).toHaveLength(4);
      const filled = fillEmptyCells(placed.grid, createMulberry32(9));
      for (const row of filled) {
        for (const ch of row) {
          expect(ch).toMatch(/^[A-Z]$/);
        }
      }
      // Every placed cell must remain unchanged after filling
      for (const p of placed.placements) {
        p.cells.forEach((cell, idx) => {
          expect(filled[cell.row]?.[cell.col]).toBe(p.gridForm.charAt(idx));
        });
      }
    }
  });

  it('places longest words first, tie-breaks by lexemeId, and sets exact start/end coords', () => {
    const targets = [
      makeTarget('b', 'DOG'),
      makeTarget('a', 'CAT'),
      makeTarget('c', 'APPLE'),
    ];
    const res = placeWordsBounded(targets, 6, ['E', 'S'], createMulberry32(5), 5000, 1);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.placements.map((p) => p.gridForm)).toEqual(['APPLE', 'CAT', 'DOG']);
      for (const p of res.placements) {
        expect(p.start).toEqual(p.cells[0]);
        expect(p.end).toEqual(p.cells[p.cells.length - 1]);
      }
    }
  });

  it('places full-width words in N and W directions and backtracks cleanly with shared letters', () => {
    const exactFit = [makeTarget('a', 'ABC'), makeTarget('b', 'CDE')];
    const nwRes = placeWordsBounded(exactFit, 3, ['N', 'W'], createMulberry32(3), 500, 1);
    expect(nwRes.ok).toBe(true);
    if (nwRes.ok) {
      expect(nwRes.placements).toHaveLength(2);
      for (const p of nwRes.placements) {
        expect(['N', 'W']).toContain(p.direction);
      }
    }

    // Force backtrack where shared letters must remain intact when reverting a failed branch
    const tight = [
      makeTarget('w1', 'AAA'),
      makeTarget('w2', 'ABA'),
      makeTarget('w3', 'CCC'),
      makeTarget('w4', 'ACB'),
    ];
    const tightRes = placeWordsBounded(tight, 3, ['E', 'S'], createMulberry32(2), 5000, 2);
    expect(tightRes.ok).toBe(true);
  });

  it('returns problemWords when words cannot fit in grid', () => {
    const impossible = [
      makeTarget('a', 'AAAAA'),
      makeTarget('b', 'BBBBB'),
      makeTarget('c', 'CCCCC'),
      makeTarget('d', 'DDDDD'),
      makeTarget('e', 'EEEEE'),
      makeTarget('f', 'FFFFF'),
    ];
    const res = placeWordsBounded(impossible, 5, ['E'], createMulberry32(1), 500, 1);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.problemWords).toEqual(['AAAAA', 'BBBBB', 'CCCCC']);
    }
  });
});

describe('generatePuzzle across all 5 difficulties', () => {
  it('generates valid, independently verified puzzles for all 5 difficulties', () => {
    const lexemes = getThemeLexemes('ireland');
    for (const diff of DIFFICULTY_ORDER) {
      const res = generatePuzzle(makeSpec(diff), lexemes);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.fallbackUsed).toBe(false);
        expect(res.snapshot.targets.length).toBeGreaterThanOrEqual(4);
        expect(res.snapshot.placements.length).toBe(res.snapshot.targets.length);
        for (const target of res.snapshot.targets) {
          const found = res.snapshot.validPathsByWord[target.gridForm];
          expect(found && found.length >= 1).toBe(true);
        }
      }
    }
  });

  it('produces byte-identical grids for same seed and distinct grids when spec fields vary', () => {
    const lexemes = getThemeLexemes('ireland');
    const reversed = [...lexemes].reverse();
    const baseSpec = makeSpec('medium', 'determinism-42');

    const a = generatePuzzle(baseSpec, lexemes);
    const b = generatePuzzle(baseSpec, reversed);
    expect(a).toEqual(b);

    const diffDate = generatePuzzle({ ...baseSpec, dateKey: '2026-12-18' }, lexemes);
    expect(diffDate).not.toEqual(a);

    const diffSource = generatePuzzle({ ...baseSpec, source: 'daily' }, lexemes);
    expect(diffSource).not.toEqual(a);
  });

  it('returns actionable diagnostics for invalid or unplaceable custom word lists', () => {
    const tooLong: Lexeme = {
      lexemeId: 'custom:1',
      display: 'Extraordinary',
      gridForm: 'EXTRAORDINARY',
      partOfSpeech: 'adjective',
      ipaGB: '/ɪkˈstrɔː.dɪn.ər.i/',
      definition: 'Very unusual or remarkable.',
      example: 'An extraordinary achievement.',
      sourceRef: 'user',
    };
    const spec: PuzzleSpec = {
      ...makeSpec('beginner', 'custom-fail'),
      source: 'custom',
      themeIds: ['custom-1'],
    };

    const res = generatePuzzle(spec, [tooLong]);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe('invalid-words');
      expect(res.problemWords).toEqual(['Extraordinary']);
      expect(res.suggestions).toEqual(['Choose a higher difficulty or adjust the highlighted words.']);
    }
  });

  it('terminates within bounded search budget and supports builtin fallback seeds', () => {
    const lexemes = getThemeLexemes('ireland');
    const spec = makeSpec('beginner', 'tight-budget');

    const failed = generatePuzzle(spec, lexemes, { candidateBudget: 1, maxRounds: 1 });
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.reason).toBe('budget-exceeded');
      expect(failed.message).toContain('search budget');
      expect(failed.suggestions).toEqual(['Try a larger difficulty grid or remove a few long words.']);
    }

    const withFallback = generatePuzzle(spec, lexemes, {
      candidateBudget: 1,
      maxRounds: 1,
      fallbackSeeds: ['verified-fallback-seed'],
      fallbackCandidateBudget: 50_000,
    });
    expect(withFallback.ok).toBe(true);
    if (withFallback.ok) {
      expect(withFallback.fallbackUsed).toBe(true);
    }

    const exhaustedFallback = generatePuzzle(spec, lexemes, {
      candidateBudget: 1,
      maxRounds: 1,
      fallbackSeeds: ['still-tight-1', 'still-tight-2'],
      fallbackCandidateBudget: 1,
    });
    expect(exhaustedFallback.ok).toBe(false);

    const customNoFallback = generatePuzzle(
      { ...spec, source: 'custom' },
      lexemes.filter((l) => l.gridForm.length >= 3 && l.gridForm.length <= 5).slice(0, 5),
      { candidateBudget: 1, maxRounds: 1, fallbackSeeds: ['ignored'], fallbackCandidateBudget: 50_000 },
    );
    expect(customNoFallback.ok).toBe(false);
  });

  it('handles valid custom lists and reports insufficient words for custom and builtin lists', () => {
    const shortLexemes = getThemeLexemes('ireland')
      .filter((l) => l.gridForm.length >= 3 && l.gridForm.length <= 5)
      .slice(0, 5);
    const customSpec: PuzzleSpec = {
      ...makeSpec('beginner', 'custom-ok'),
      source: 'custom',
      themeIds: ['custom-1'],
    };

    const okCustom = generatePuzzle(customSpec, shortLexemes);
    expect(okCustom.ok).toBe(true);

    const tooFewCustom = generatePuzzle(customSpec, shortLexemes.slice(0, 2));
    expect(tooFewCustom.ok).toBe(false);
    if (!tooFewCustom.ok) {
      expect(tooFewCustom.reason).toBe('insufficient-words');
      expect(tooFewCustom.message).toContain('at least 4 valid words');
    }

    const tooFewBuiltin = generatePuzzle(makeSpec('expert', 'tiny-builtin'), shortLexemes);
    expect(tooFewBuiltin.ok).toBe(false);
    if (!tooFewBuiltin.ok) {
      expect(tooFewBuiltin.reason).toBe('insufficient-words');
      expect(tooFewBuiltin.message).toContain('Only');
    }
  });
});
