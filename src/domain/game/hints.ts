import type { BoardSnapshot, CellCoord, WordPlacement } from '../generator/types';
import { createMulberry32 } from '../prng/mulberry32';
import type { AttemptState, GameMode, HintKind, HintMarker } from './attempt';

export type HintFailureReason = 'not-playing' | 'quota-exhausted' | 'no-target';

export type HintOutcome =
  | { readonly ok: true; readonly attempt: AttemptState; readonly marker: HintMarker }
  | { readonly ok: false; readonly reason: HintFailureReason; readonly message: string };

export function getHintQuota(mode: GameMode): number | null {
  return mode === 'zen' ? null : 3;
}

function unfoundPlacements(attempt: AttemptState, snapshot: BoardSnapshot): WordPlacement[] {
  const foundSet = new Set(attempt.foundWords.map((w) => w.gridForm));
  return snapshot.placements.filter((p) => !foundSet.has(p.gridForm));
}

function cellKey(c: CellCoord): string {
  return `${String(c.row)}:${String(c.col)}`;
}

function pickRandomCell(
  placement: WordPlacement,
  hintedKeys: ReadonlySet<string>,
  seed: number,
): CellCoord {
  const fresh = placement.cells.filter((c) => !hintedKeys.has(cellKey(c)));
  const pool = fresh.length > 0 ? fresh : placement.cells;
  const rng = createMulberry32(seed);
  return pool[rng.nextInt(pool.length)] ?? placement.start;
}

function selectHintMarker(
  unfound: readonly WordPlacement[],
  hintedKeys: ReadonlySet<string>,
  kind: HintKind,
  seed: number,
  targetGridForm?: string,
): HintMarker | null {
  if (kind === 'targeted') {
    const match = unfound.find((p) => p.gridForm === targetGridForm);
    return match ? { cell: match.start, kind, gridForm: match.gridForm } : null;
  }
  const rng = createMulberry32(seed);
  const picked = unfound[rng.nextInt(unfound.length)];
  if (!picked) { return null; }
  const cell = kind === 'first-letter' ? picked.start : pickRandomCell(picked, hintedKeys, seed + 17);
  return { cell, kind, gridForm: picked.gridForm };
}

export function requestHint(
  attempt: AttemptState,
  snapshot: BoardSnapshot,
  kind: HintKind,
  seed: number,
  targetGridForm?: string,
): HintOutcome {
  if (attempt.status !== 'playing') {
    return { ok: false, reason: 'not-playing', message: 'Resume the game to use a hint.' };
  }
  const quota = getHintQuota(attempt.mode);
  if (quota !== null && attempt.hintsUsed >= quota) {
    return { ok: false, reason: 'quota-exhausted', message: 'No hints left.' };
  }
  const unfound = unfoundPlacements(attempt, snapshot);
  const hintedKeys = new Set(attempt.hintMarkers.map((m) => cellKey(m.cell)));
  const marker = selectHintMarker(unfound, hintedKeys, kind, seed, targetGridForm);
  if (!marker) {
    return { ok: false, reason: 'no-target', message: 'No unfound word available for a hint.' };
  }
  const nextAttempt: AttemptState = {
    ...attempt,
    hintsUsed: attempt.hintsUsed + 1,
    hintMarkers: [...attempt.hintMarkers, marker],
    revision: attempt.revision + 1,
  };
  return { ok: true, attempt: nextAttempt, marker };
}
