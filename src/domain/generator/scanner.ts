import type { Direction } from '../content/difficulty';
import { DIRECTION_DELTAS, type CellCoord, type WordPlacement } from './types';

const ALL_DIRECTIONS: readonly Direction[] = ['E', 'W', 'S', 'N', 'SE', 'SW', 'NE', 'NW'];
const UPPER_LETTER = /^[A-Z]$/;

// Compact family-friendly blocklist scanned across all 8 directions on filled boards
const BLOCKED_WORDS: readonly string[] = [
  'FUCK', 'SHIT', 'CUNT', 'DICK', 'COCK', 'PORN', 'SLUT', 'WHORE', 'BITCH', 'NAZI', 'RAPE',
];

export type ScanResult =
  | {
      readonly ok: true;
      readonly validPathsByWord: Readonly<Record<string, readonly WordPlacement[]>>;
    }
  | { readonly ok: false; readonly violations: readonly string[] };

function validateGridShape(grid: readonly (readonly string[])[]): string[] {
  const violations: string[] = [];
  const size = grid.length;
  if (size === 0) {
    return ['empty grid'];
  }
  for (let r = 0; r < size; r += 1) {
    const row = grid[r];
    if (!row || row.length !== size) {
      violations.push(`row ${String(r)} length mismatch`);
      continue;
    }
    for (let c = 0; c < size; c += 1) {
      if (!UPPER_LETTER.test(row[c] ?? '')) {
        violations.push(`invalid cell at (${String(r)},${String(c)})`);
      }
    }
  }
  return violations;
}

function matchWordFrom(
  grid: readonly (readonly string[])[],
  row: number,
  col: number,
  direction: Direction,
  word: string,
): CellCoord[] | null {
  const { dr, dc } = DIRECTION_DELTAS[direction];
  const cells: CellCoord[] = [];
  for (let i = 0; i < word.length; i += 1) {
    const r = row + dr * i;
    const c = col + dc * i;
    if (grid[r]?.[c] !== word.charAt(i)) {
      return null;
    }
    cells.push({ row: r, col: c });
  }
  return cells;
}

function buildFoundPlacement(
  lexemeId: string,
  word: string,
  direction: Direction,
  cells: readonly CellCoord[],
): WordPlacement {
  const first = cells[0] ?? { row: 0, col: 0 };
  const last = cells[cells.length - 1] ?? first;
  return { lexemeId, gridForm: word, start: first, end: last, direction, cells };
}

function findWordOccurrences(
  grid: readonly (readonly string[])[],
  lexemeId: string,
  word: string,
  directions: readonly Direction[],
): WordPlacement[] {
  const found: WordPlacement[] = [];
  const size = grid.length;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r]?.[c] !== word.charAt(0)) { continue; }
      for (const direction of directions) {
        const cells = matchWordFrom(grid, r, c, direction, word);
        if (cells) {
          found.push(buildFoundPlacement(lexemeId, word, direction, cells));
        }
      }
    }
  }
  return found;
}

function verifyDeclaredPlacement(
  grid: readonly (readonly string[])[],
  p: WordPlacement,
  allowedSet: ReadonlySet<Direction>,
): string | null {
  if (!allowedSet.has(p.direction)) {
    return `${p.gridForm}: illegal direction ${p.direction}`;
  }
  if (p.cells.length !== p.gridForm.length) {
    return `${p.gridForm}: cell count mismatch`;
  }
  const mismatchIdx = p.cells.findIndex(
    (cell, i) => grid[cell.row]?.[cell.col] !== p.gridForm.charAt(i),
  );
  return mismatchIdx >= 0
    ? `${p.gridForm}: placement mismatch at step ${String(mismatchIdx)}`
    : null;
}

function isInsideTarget(
  cells: readonly CellCoord[],
  placements: readonly WordPlacement[],
): boolean {
  const placedKeys = new Set<string>();
  for (const p of placements) {
    for (const pc of p.cells) {
      placedKeys.add(`${String(pc.row)}:${String(pc.col)}`);
    }
  }
  return cells.every((c) => placedKeys.has(`${String(c.row)}:${String(c.col)}`));
}

function findBlockedWords(
  grid: readonly (readonly string[])[],
  placements: readonly WordPlacement[],
): string[] {
  const hits: string[] = [];
  for (const blocked of BLOCKED_WORDS) {
    const matches = findWordOccurrences(grid, 'blocked', blocked, ALL_DIRECTIONS);
    if (matches.some((m) => !isInsideTarget(m.cells, placements))) {
      hits.push(`family-friendly filter triggered: ${blocked}`);
    }
  }
  return hits;
}

export function scanAndVerifyBoard(
  grid: readonly (readonly string[])[],
  placements: readonly WordPlacement[],
  allowedDirections: readonly Direction[],
): ScanResult {
  const violations = validateGridShape(grid);
  if (violations.length > 0) {
    return { ok: false, violations };
  }
  const allowedSet = new Set<Direction>(allowedDirections);
  const validPathsByWord: Record<string, WordPlacement[]> = {};
  for (const p of placements) {
    const err = verifyDeclaredPlacement(grid, p, allowedSet);
    if (err) { violations.push(err); }
    const paths = findWordOccurrences(grid, p.lexemeId, p.gridForm, allowedDirections);
    if (paths.length === 0) { violations.push(`${p.gridForm}: not found on board`); }
    validPathsByWord[p.gridForm] = paths;
  }
  violations.push(...findBlockedWords(grid, placements));
  return violations.length === 0 ? { ok: true, validPathsByWord } : { ok: false, violations };
}
