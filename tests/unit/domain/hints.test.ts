import { describe, expect, it } from 'vitest';
import { createAttempt, startAttempt } from '../../../src/domain/game/attempt';
import { getHintQuota, requestHint } from '../../../src/domain/game/hints';
import {
  GENERATOR_VERSION,
  RULES_VERSION,
  type BoardSnapshot,
  type WordPlacement,
} from '../../../src/domain/generator/types';

function makeSnapshot(): BoardSnapshot {
  const cat: WordPlacement = {
    lexemeId: 't:cat',
    gridForm: 'CAT',
    start: { row: 0, col: 0 },
    end: { row: 0, col: 2 },
    direction: 'E',
    cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }],
  };
  const dog: WordPlacement = {
    lexemeId: 't:dog',
    gridForm: 'DOG',
    start: { row: 2, col: 0 },
    end: { row: 2, col: 2 },
    direction: 'E',
    cells: [{ row: 2, col: 0 }, { row: 2, col: 1 }, { row: 2, col: 2 }],
  };
  return {
    spec: {
      puzzleId: 'p-h',
      seed: 's-h',
      source: 'builtin',
      themeIds: ['t'],
      difficulty: 'beginner',
      rulesVersion: RULES_VERSION,
      generatorVersion: GENERATOR_VERSION,
      contentVersion: '0.3.0-c3',
    },
    grid: [
      ['C', 'A', 'T'],
      ['X', 'Y', 'Z'],
      ['D', 'O', 'G'],
    ],
    targets: [
      { lexemeId: 't:cat', display: 'Cat', gridForm: 'CAT', partOfSpeech: 'noun', ipaGB: '/kæt/', definition: 'Cat.', example: 'A cat.' },
      { lexemeId: 't:dog', display: 'Dog', gridForm: 'DOG', partOfSpeech: 'noun', ipaGB: '/dɒɡ/', definition: 'Dog.', example: 'A dog.' },
    ],
    allowedDirections: ['E', 'S'],
    placements: [cat, dog],
    validPathsByWord: { CAT: [cat], DOG: [dog] },
  };
}

describe('hints domain module', () => {
  it('returns quota 3 for timed modes and null (unlimited) for Zen', () => {
    expect(getHintQuota('classic')).toBe(3);
    expect(getHintQuota('stopwatch')).toBe(3);
    expect(getHintQuota('countdown')).toBe(3);
    expect(getHintQuota('daily')).toBe(3);
    expect(getHintQuota('zen')).toBeNull();
  });

  it('supports random, first-letter, and targeted hints and exhausts quota at 3 in Classic', () => {
    const snap = makeSnapshot();
    let att = startAttempt(createAttempt(snap, 'a-1', 'classic'));

    const h1 = requestHint(att, snap, 'random', 101);
    expect(h1.ok).toBe(true);
    if (!h1.ok) { return; }
    att = h1.attempt;
    expect(att.hintsUsed).toBe(1);
    expect(att.hintMarkers).toHaveLength(1);

    const h2 = requestHint(att, snap, 'first-letter', 202);
    expect(h2.ok).toBe(true);
    if (!h2.ok) { return; }
    att = h2.attempt;
    expect(att.hintsUsed).toBe(2);

    const h3 = requestHint(att, snap, 'targeted', 303, 'DOG');
    expect(h3.ok).toBe(true);
    if (!h3.ok) { return; }
    att = h3.attempt;
    expect(att.hintsUsed).toBe(3);
    expect(h3.marker.cell).toEqual({ row: 2, col: 0 });
    expect(h3.marker.gridForm).toBe('DOG');

    const h4 = requestHint(att, snap, 'random', 404);
    expect(h4).toEqual({
      ok: false,
      reason: 'quota-exhausted',
      message: 'No hints left.',
    });
  });

  it('allows unlimited hints in Zen and does not deduct quota on invalid targeted word', () => {
    const snap = makeSnapshot();
    let zen = startAttempt(createAttempt(snap, 'a-z', 'zen'));

    const bad = requestHint(zen, snap, 'targeted', 1, 'NONEXISTENT');
    expect(bad.ok).toBe(false);
    expect(zen.hintsUsed).toBe(0);

    for (let i = 0; i < 5; i += 1) {
      const res = requestHint(zen, snap, 'random', i + 10);
      expect(res.ok).toBe(true);
      if (res.ok) {
        zen = res.attempt;
      }
    }
    expect(zen.hintsUsed).toBe(5);
  });
});
