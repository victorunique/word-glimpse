import { describe, expect, it } from 'vitest';
import {
  evaluateSelection,
  snapLinePath,
} from '../../../src/domain/game/path-matcher';
import {
  GENERATOR_VERSION,
  RULES_VERSION,
  type BoardSnapshot,
  type WordPlacement,
} from '../../../src/domain/generator/types';

function makeSnapshot(): BoardSnapshot {
  const applePlacement: WordPlacement = {
    lexemeId: 't:apple',
    gridForm: 'APPLE',
    start: { row: 0, col: 0 },
    end: { row: 0, col: 4 },
    direction: 'E',
    cells: [0, 1, 2, 3, 4].map((col) => ({ row: 0, col })),
  };
  const appleSecondary: WordPlacement = {
    lexemeId: 't:apple',
    gridForm: 'APPLE',
    start: { row: 4, col: 0 },
    end: { row: 4, col: 4 },
    direction: 'E',
    cells: [0, 1, 2, 3, 4].map((col) => ({ row: 4, col })),
  };
  const elppaPlacement: WordPlacement = {
    lexemeId: 't:elppa',
    gridForm: 'CAT',
    start: { row: 2, col: 4 },
    end: { row: 2, col: 2 },
    direction: 'W',
    cells: [{ row: 2, col: 4 }, { row: 2, col: 3 }, { row: 2, col: 2 }],
  };
  return {
    spec: {
      puzzleId: 'p-1',
      seed: 's-1',
      source: 'builtin',
      themeIds: ['t'],
      difficulty: 'hard',
      rulesVersion: RULES_VERSION,
      generatorVersion: GENERATOR_VERSION,
      contentVersion: '0.2.0-c2',
    },
    grid: [
      ['A', 'P', 'P', 'L', 'E'],
      ['X', 'Y', 'Z', 'Q', 'W'],
      ['B', 'M', 'T', 'A', 'C'],
      ['R', 'S', 'U', 'V', 'N'],
      ['A', 'P', 'P', 'L', 'E'],
    ],
    targets: [
      {
        lexemeId: 't:apple',
        display: 'Apple',
        gridForm: 'APPLE',
        partOfSpeech: 'noun',
        ipaGB: '/ˈæp.əl/',
        definition: 'A round fruit.',
        example: 'An apple a day.',
      },
      {
        lexemeId: 't:elppa',
        display: 'Cat',
        gridForm: 'CAT',
        partOfSpeech: 'noun',
        ipaGB: '/kæt/',
        definition: 'A small feline.',
        example: 'The cat sat.',
      },
    ],
    allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'SW', 'NE', 'NW'],
    placements: [applePlacement, elppaPlacement],
    validPathsByWord: {
      APPLE: [applePlacement, appleSecondary],
      CAT: [elppaPlacement],
    },
  };
}

describe('snapLinePath', () => {
  it('returns single cell when start equals end', () => {
    expect(snapLinePath({ row: 2, col: 3 }, { row: 2, col: 3 }, 6)).toEqual([
      { row: 2, col: 3 },
    ]);
  });

  it('snaps to horizontal, vertical, and 45-degree diagonal lines accurately', () => {
    // Slightly off-axis horizontal (dr=1, dc=4 -> snaps to E)
    expect(snapLinePath({ row: 1, col: 0 }, { row: 2, col: 4 }, 6)).toEqual([
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ]);
    // Slightly off-axis vertical (dr=-3, dc=1 -> snaps to N)
    expect(snapLinePath({ row: 4, col: 2 }, { row: 1, col: 3 }, 6)).toEqual([
      { row: 4, col: 2 },
      { row: 3, col: 2 },
      { row: 2, col: 2 },
      { row: 1, col: 2 },
    ]);
    // Diagonal SE (dr=3, dc=3)
    expect(snapLinePath({ row: 0, col: 0 }, { row: 3, col: 3 }, 6)).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
      { row: 2, col: 2 },
      { row: 3, col: 3 },
    ]);
    // Diagonal SW (dr=2, dc=-2)
    expect(snapLinePath({ row: 1, col: 3 }, { row: 3, col: 1 }, 6)).toEqual([
      { row: 1, col: 3 },
      { row: 2, col: 2 },
      { row: 3, col: 1 },
    ]);
  });

  it('clamps snapped path strictly within grid bounds', () => {
    const path = snapLinePath({ row: 0, col: 4 }, { row: 0, col: 10 }, 6);
    expect(path).toEqual([
      { row: 0, col: 4 },
      { row: 0, col: 5 },
    ]);
  });
});

describe('evaluateSelection', () => {
  it('matches forward spelling order and accepts accidental secondary spellings', () => {
    const snap = makeSnapshot();
    const primary = [0, 1, 2, 3, 4].map((col) => ({ row: 0, col }));
    const res1 = evaluateSelection(primary, snap, new Set());
    expect(res1.kind).toBe('found');
    if (res1.kind === 'found') {
      expect(res1.target.gridForm).toBe('APPLE');
      expect(res1.placement.start).toEqual({ row: 0, col: 0 });
    }

    const secondary = [0, 1, 2, 3, 4].map((col) => ({ row: 4, col }));
    const res2 = evaluateSelection(secondary, snap, new Set());
    expect(res2.kind).toBe('found');
    if (res2.kind === 'found') {
      expect(res2.placement.start).toEqual({ row: 4, col: 0 });
    }
  });

  it('returns duplicate when a valid word was already found', () => {
    const snap = makeSnapshot();
    const cells = [0, 1, 2, 3, 4].map((col) => ({ row: 0, col }));
    expect(evaluateSelection(cells, snap, new Set(['APPLE']))).toEqual({
      kind: 'duplicate',
      gridForm: 'APPLE',
    });
  });

  it('rejects reversed selection with a first-letter hint and never scores', () => {
    const snap = makeSnapshot();
    // E->A on APPLE
    const reversedApple = [4, 3, 2, 1, 0].map((col) => ({ row: 0, col }));
    expect(evaluateSelection(reversedApple, snap, new Set())).toEqual({
      kind: 'reversed',
      hint: 'Start with the first letter.',
    });

    // Left-to-right T->A->C on a right-to-left placed CAT
    const reversedCat = [{ row: 2, col: 2 }, { row: 2, col: 3 }, { row: 2, col: 4 }];
    expect(evaluateSelection(reversedCat, snap, new Set())).toEqual({
      kind: 'reversed',
      hint: 'Start with the first letter.',
    });

    // Forward C->A->T (right-to-left) succeeds
    const forwardCat = [{ row: 2, col: 4 }, { row: 2, col: 3 }, { row: 2, col: 2 }];
    const okCat = evaluateSelection(forwardCat, snap, new Set());
    expect(okCat.kind).toBe('found');
  });

  it('returns miss for unrelated or too-short selections', () => {
    const snap = makeSnapshot();
    expect(evaluateSelection([], snap, new Set())).toEqual({ kind: 'miss' });
    expect(evaluateSelection([{ row: 0, col: 0 }], snap, new Set())).toEqual({ kind: 'miss' });
    expect(
      evaluateSelection([{ row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }], snap, new Set()),
    ).toEqual({ kind: 'miss' });
  });
});
