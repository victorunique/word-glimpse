import type {
  BoardSnapshot,
  CellCoord,
  TargetWord,
  WordPlacement,
} from '../generator/types';

export type SelectionEvaluation =
  | { readonly kind: 'found'; readonly target: TargetWord; readonly placement: WordPlacement }
  | { readonly kind: 'duplicate'; readonly gridForm: string }
  | { readonly kind: 'reversed'; readonly hint: string }
  | { readonly kind: 'miss' };

const OCTANT_DELTAS: readonly { readonly dr: number; readonly dc: number }[] = [
  { dr: 0, dc: 1 },
  { dr: 1, dc: 1 },
  { dr: 1, dc: 0 },
  { dr: 1, dc: -1 },
  { dr: 0, dc: -1 },
  { dr: -1, dc: -1 },
  { dr: -1, dc: 0 },
  { dr: -1, dc: 1 },
];

function snapOctant(dr: number, dc: number): { readonly dr: number; readonly dc: number } {
  const angle = Math.atan2(dr, dc);
  const index = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  return OCTANT_DELTAS[index] ?? { dr: 0, dc: 1 };
}

export function snapLinePath(
  start: CellCoord,
  end: CellCoord,
  gridSize: number,
): CellCoord[] {
  const dr = end.row - start.row;
  const dc = end.col - start.col;
  if (dr === 0 && dc === 0) {
    return [start];
  }
  const step = snapOctant(dr, dc);
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  const cells: CellCoord[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const row = start.row + step.dr * i;
    const col = start.col + step.dc * i;
    if (row < 0 || row >= gridSize || col < 0 || col >= gridSize) {
      break;
    }
    cells.push({ row, col });
  }
  return cells;
}

function sameCellSequence(a: readonly CellCoord[], b: readonly CellCoord[]): boolean {
  return (
    a.length === b.length &&
    a.every((cell, idx) => {
      const other = b[idx];
      return Boolean(other && cell.row === other.row && cell.col === other.col);
    })
  );
}

function findMatchingPlacement(
  cells: readonly CellCoord[],
  snapshot: BoardSnapshot,
): { readonly target: TargetWord; readonly placement: WordPlacement } | null {
  for (const target of snapshot.targets) {
    const validPaths = snapshot.validPathsByWord[target.gridForm] ?? [];
    const match = validPaths.find((p) => sameCellSequence(cells, p.cells));
    if (match) {
      return { target, placement: match };
    }
  }
  return null;
}

export function evaluateSelection(
  cells: readonly CellCoord[],
  snapshot: BoardSnapshot,
  foundWords: ReadonlySet<string>,
): SelectionEvaluation {
  if (cells.length < 2) {
    return { kind: 'miss' };
  }
  const forward = findMatchingPlacement(cells, snapshot);
  if (forward) {
    if (foundWords.has(forward.target.gridForm)) {
      return { kind: 'duplicate', gridForm: forward.target.gridForm };
    }
    return { kind: 'found', target: forward.target, placement: forward.placement };
  }
  const reversedCells = [...cells].reverse();
  const reverse = findMatchingPlacement(reversedCells, snapshot);
  if (reverse && !foundWords.has(reverse.target.gridForm)) {
    return { kind: 'reversed', hint: 'Start with the first letter.' };
  }
  return { kind: 'miss' };
}
