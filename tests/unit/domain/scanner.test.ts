import { describe, expect, it } from 'vitest';
import { scanAndVerifyBoard } from '../../../src/domain/generator/scanner';
import {
  DIRECTION_DELTAS,
  GENERATOR_VERSION,
  RULES_VERSION,
  type WordPlacement,
} from '../../../src/domain/generator/types';

function makeValidBoard(): {
  grid: string[][];
  cat: WordPlacement;
  car: WordPlacement;
} {
  const grid = [
    ['C', 'A', 'T', 'X'],
    ['A', 'M', 'O', 'P'],
    ['R', 'Q', 'Z', 'W'],
    ['L', 'N', 'K', 'J'],
  ];
  const cat: WordPlacement = {
    lexemeId: 't:cat',
    gridForm: 'CAT',
    start: { row: 0, col: 0 },
    end: { row: 0, col: 2 },
    direction: 'E',
    cells: [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ],
  };
  const car: WordPlacement = {
    lexemeId: 't:car',
    gridForm: 'CAR',
    start: { row: 0, col: 0 },
    end: { row: 2, col: 0 },
    direction: 'S',
    cells: [
      { row: 0, col: 0 },
      { row: 1, col: 0 },
      { row: 2, col: 0 },
    ],
  };
  return { grid, cat, car };
}

describe('generator types and direction deltas', () => {
  it('defines version constants and all 8 cardinal/diagonal direction deltas', () => {
    expect(GENERATOR_VERSION).toBe('1.0.0');
    expect(RULES_VERSION).toBe('1.0.0');
    expect(DIRECTION_DELTAS).toEqual({
      E: { dr: 0, dc: 1 },
      W: { dr: 0, dc: -1 },
      S: { dr: 1, dc: 0 },
      N: { dr: -1, dc: 0 },
      SE: { dr: 1, dc: 1 },
      SW: { dr: 1, dc: -1 },
      NE: { dr: -1, dc: 1 },
      NW: { dr: -1, dc: -1 },
    });
  });
});

describe('independent full-board scanner', () => {
  it('accepts a valid crossing board and records exact start/end/cells including accidental duplicates', () => {
    const { grid, cat, car } = makeValidBoard();
    grid[3] = ['C', 'A', 'T', 'J'];
    const result = scanAndVerifyBoard(grid, [cat, car], ['E', 'S']);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.validPathsByWord['CAT']).toEqual([
        cat,
        {
          lexemeId: 't:cat',
          gridForm: 'CAT',
          start: { row: 3, col: 0 },
          end: { row: 3, col: 2 },
          direction: 'E',
          cells: [
            { row: 3, col: 0 },
            { row: 3, col: 1 },
            { row: 3, col: 2 },
          ],
        },
      ]);
      expect(result.validPathsByWord['CAR']).toEqual([car]);
    }
  });

  it('finds words in diagonal and reverse directions when allowed', () => {
    const grid = [
      ['A', 'X', 'Z'],
      ['Y', 'B', 'W'],
      ['Q', 'M', 'C'],
    ];
    const diag: WordPlacement = {
      lexemeId: 't:cba',
      gridForm: 'CBA',
      start: { row: 2, col: 2 },
      end: { row: 0, col: 0 },
      direction: 'NW',
      cells: [{ row: 2, col: 2 }, { row: 1, col: 1 }, { row: 0, col: 0 }],
    };
    const res = scanAndVerifyBoard(grid, [diag], ['NW', 'SE']);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.validPathsByWord['CBA']).toEqual([diag]);
    }
  });

  it('detects a deliberately corrupted letter on the board with exact violation messages', () => {
    const { grid, cat, car } = makeValidBoard();
    grid[0] = ['C', 'Z', 'T', 'X'];
    const result = scanAndVerifyBoard(grid, [cat, car], ['E', 'S']);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.violations).toContain('CAT: placement mismatch at step 1');
      expect(result.violations).toContain('CAT: not found on board');
    }
  });

  it('detects an illegal direction not allowed by difficulty', () => {
    const { grid, cat, car } = makeValidBoard();
    const badPlacement: WordPlacement = { ...cat, direction: 'W' };
    const result = scanAndVerifyBoard(grid, [badPlacement, car], ['E', 'S']);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.violations).toContain('CAT: illegal direction W');
    }
  });

  it('detects out-of-bounds placement, cell count mismatch, empty/ragged grids, and non-A-Z cells', () => {
    const { grid, cat, car } = makeValidBoard();
    const oobCol: WordPlacement = {
      ...cat,
      cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 4 }],
    };
    const oobNeg: WordPlacement = {
      ...cat,
      cells: [{ row: -1, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }],
    };
    const oobRow: WordPlacement = {
      ...cat,
      cells: [{ row: 4, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }],
    };
    const oobNegCol: WordPlacement = {
      ...cat,
      cells: [{ row: 0, col: -1 }, { row: 0, col: 1 }, { row: 0, col: 2 }],
    };
    expect(scanAndVerifyBoard(grid, [oobCol, car], ['E', 'S']).ok).toBe(false);
    expect(scanAndVerifyBoard(grid, [oobNeg, car], ['E', 'S']).ok).toBe(false);
    expect(scanAndVerifyBoard(grid, [oobRow, car], ['E', 'S']).ok).toBe(false);
    expect(scanAndVerifyBoard(grid, [oobNegCol, car], ['E', 'S']).ok).toBe(false);

    const shortCells: WordPlacement = { ...cat, cells: [{ row: 0, col: 0 }] };
    const resShort = scanAndVerifyBoard(grid, [shortCells, car], ['E', 'S']);
    expect(resShort.ok).toBe(false);
    if (!resShort.ok) {
      expect(resShort.violations).toContain('CAT: cell count mismatch');
    }

    const emptyRes = scanAndVerifyBoard([], [], ['E']);
    expect(emptyRes).toEqual({ ok: false, violations: ['empty grid'] });

    const raggedRes = scanAndVerifyBoard([['A', 'B'], ['C']], [], ['E']);
    expect(raggedRes).toEqual({ ok: false, violations: ['row 1 length mismatch'] });

    const badGrid = makeValidBoard().grid;
    badGrid[3] = ['1', 'AB', 'A1', 'J'];
    const res2 = scanAndVerifyBoard(badGrid, [cat, car], ['E', 'S']);
    expect(res2).toEqual({
      ok: false,
      violations: ['invalid cell at (3,0)', 'invalid cell at (3,1)', 'invalid cell at (3,2)'],
    });
  });

  it('flags blocked words in filler while permitting innocent target words like COCKLE', () => {
    const { grid, cat, car } = makeValidBoard();
    grid[3] = ['P', 'O', 'R', 'N'];
    const blocked = scanAndVerifyBoard(grid, [cat, car], ['E', 'S']);
    expect(blocked).toEqual({
      ok: false,
      violations: ['family-friendly filter triggered: PORN'],
    });

    const cockleGrid = [
      ['C', 'O', 'C', 'K', 'L', 'E'],
      ['A', 'B', 'D', 'F', 'G', 'H'],
      ['I', 'J', 'M', 'N', 'P', 'Q'],
      ['R', 'S', 'T', 'U', 'V', 'W'],
      ['X', 'Y', 'Z', 'A', 'B', 'D'],
      ['E', 'F', 'G', 'H', 'I', 'J'],
    ];
    const cockle: WordPlacement = {
      lexemeId: 'oceans:cockle',
      gridForm: 'COCKLE',
      start: { row: 0, col: 0 },
      end: { row: 0, col: 5 },
      direction: 'E',
      cells: [0, 1, 2, 3, 4, 5].map((col) => ({ row: 0, col })),
    };
    const allowed = scanAndVerifyBoard(cockleGrid, [cockle], ['E', 'S']);
    expect(allowed.ok).toBe(true);
  });
});
