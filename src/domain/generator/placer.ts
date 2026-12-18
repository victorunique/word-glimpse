import type { Direction } from '../content/difficulty';
import type { Prng } from '../prng/mulberry32';
import {
  DIRECTION_DELTAS,
  type CellCoord,
  type TargetWord,
  type WordPlacement,
} from './types';

export const DEFAULT_CANDIDATE_BUDGET = 50_000;
export const DEFAULT_MAX_ROUNDS = 4;

interface CandidateSlot {
  readonly row: number;
  readonly col: number;
  readonly direction: Direction;
}

interface SearchState {
  readonly grid: string[][];
  readonly refCount: number[][];
  readonly placements: WordPlacement[];
  budgetLeft: number;
}

export type PlacementOutcome =
  | { readonly ok: true; readonly grid: string[][]; readonly placements: WordPlacement[] }
  | { readonly ok: false; readonly problemWords: readonly string[] };

function createEmptyGrid(size: number): string[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => ''));
}

function createZeroCounts(size: number): number[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
}

function enumerateSlots(
  wordLen: number,
  gridSize: number,
  directions: readonly Direction[],
): CandidateSlot[] {
  const slots: CandidateSlot[] = [];
  for (const direction of directions) {
    const { dr, dc } = DIRECTION_DELTAS[direction];
    for (let row = 0; row < gridSize; row += 1) {
      const endR = row + dr * (wordLen - 1);
      if (endR < 0 || endR >= gridSize) { continue; }
      for (let col = 0; col < gridSize; col += 1) {
        const endC = col + dc * (wordLen - 1);
        if (endC >= 0 && endC < gridSize) {
          slots.push({ row, col, direction });
        }
      }
    }
  }
  return slots;
}

function tryBuildCells(
  grid: readonly (readonly string[])[],
  word: string,
  slot: CandidateSlot,
): CellCoord[] | null {
  const { dr, dc } = DIRECTION_DELTAS[slot.direction];
  const cells: CellCoord[] = [];
  for (let i = 0; i < word.length; i += 1) {
    const row = slot.row + dr * i;
    const col = slot.col + dc * i;
    const existing = grid[row]?.[col] ?? '';
    const ch = word.charAt(i);
    if (existing !== '' && existing !== ch) {
      return null;
    }
    cells.push({ row, col });
  }
  return cells;
}

function applyCells(state: SearchState, word: string, cells: readonly CellCoord[]): void {
  cells.forEach(({ row, col }, i) => {
    const gridRow = state.grid[row];
    const countRow = state.refCount[row];
    if (gridRow && countRow) {
      gridRow[col] = word.charAt(i);
      countRow[col] = (countRow[col] ?? 0) + 1;
    }
  });
}

function revertCells(state: SearchState, cells: readonly CellCoord[]): void {
  for (const { row, col } of cells) {
    const gridRow = state.grid[row];
    const countRow = state.refCount[row];
    if (!gridRow || !countRow) { continue; }
    const next = (countRow[col] ?? 1) - 1;
    countRow[col] = next;
    if (next <= 0) {
      gridRow[col] = '';
    }
  }
}

function makePlacement(
  target: TargetWord,
  direction: Direction,
  cells: readonly CellCoord[],
): WordPlacement {
  const first = cells[0] ?? { row: 0, col: 0 };
  const last = cells[cells.length - 1] ?? first;
  return {
    lexemeId: target.lexemeId,
    gridForm: target.gridForm,
    start: first,
    end: last,
    direction,
    cells,
  };
}

function backtrack(
  words: readonly TargetWord[],
  index: number,
  gridSize: number,
  directions: readonly Direction[],
  prng: Prng,
  state: SearchState,
): boolean {
  const target = words[index];
  if (!target) {
    return true;
  }
  const slots = prng.shuffle(enumerateSlots(target.gridForm.length, gridSize, directions));
  for (const slot of slots) {
    if (state.budgetLeft <= 0) { return false; }
    state.budgetLeft -= 1;
    const cells = tryBuildCells(state.grid, target.gridForm, slot);
    if (!cells) { continue; }
    applyCells(state, target.gridForm, cells);
    state.placements.push(makePlacement(target, slot.direction, cells));
    if (backtrack(words, index + 1, gridSize, directions, prng, state)) {
      return true;
    }
    state.placements.pop();
    revertCells(state, cells);
  }
  return false;
}

function sortLongestFirst(targets: readonly TargetWord[]): TargetWord[] {
  return [...targets].sort((a, b) => {
    if (b.gridForm.length !== a.gridForm.length) {
      return b.gridForm.length - a.gridForm.length;
    }
    return a.lexemeId < b.lexemeId ? -1 : a.lexemeId > b.lexemeId ? 1 : 0;
  });
}

export function placeWordsBounded(
  targets: readonly TargetWord[],
  gridSize: number,
  directions: readonly Direction[],
  prng: Prng,
  candidateBudget = DEFAULT_CANDIDATE_BUDGET,
  maxRounds = DEFAULT_MAX_ROUNDS,
): PlacementOutcome {
  const ordered = sortLongestFirst(targets);
  for (let round = 0; round < maxRounds; round += 1) {
    const state: SearchState = {
      grid: createEmptyGrid(gridSize),
      refCount: createZeroCounts(gridSize),
      placements: [],
      budgetLeft: candidateBudget,
    };
    if (backtrack(ordered, 0, gridSize, directions, prng, state)) {
      return { ok: true, grid: state.grid, placements: state.placements };
    }
  }
  return { ok: false, problemWords: ordered.slice(0, 3).map((t) => t.display) };
}

export function fillEmptyCells(grid: readonly (readonly string[])[], prng: Prng): string[][] {
  return grid.map((row) =>
    row.map((cell) => (cell === '' ? String.fromCharCode(65 + prng.nextInt(26)) : cell)),
  );
}
