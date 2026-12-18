import type { DifficultyId, Direction } from '../content/difficulty';
import type { PartOfSpeech } from '../content/validator';

export const GENERATOR_VERSION = '1.0.0';
export const RULES_VERSION = '1.0.0';

export interface DirectionDelta {
  readonly dr: number;
  readonly dc: number;
}

export const DIRECTION_DELTAS: Readonly<Record<Direction, DirectionDelta>> = {
  E: { dr: 0, dc: 1 },
  W: { dr: 0, dc: -1 },
  S: { dr: 1, dc: 0 },
  N: { dr: -1, dc: 0 },
  SE: { dr: 1, dc: 1 },
  SW: { dr: 1, dc: -1 },
  NE: { dr: -1, dc: 1 },
  NW: { dr: -1, dc: -1 },
};

export type PuzzleSource = 'builtin' | 'daily' | 'mixed' | 'custom';

export interface PuzzleSpec {
  readonly puzzleId: string;
  readonly seed: string;
  readonly source: PuzzleSource;
  readonly themeIds: readonly string[];
  readonly difficulty: DifficultyId;
  readonly rulesVersion: string;
  readonly generatorVersion: string;
  readonly contentVersion: string;
  readonly dateKey?: string;
}

export interface CellCoord {
  readonly row: number;
  readonly col: number;
}

export interface WordPlacement {
  readonly lexemeId: string;
  readonly gridForm: string;
  readonly start: CellCoord;
  readonly end: CellCoord;
  readonly direction: Direction;
  readonly cells: readonly CellCoord[];
}

export interface TargetWord {
  readonly lexemeId: string;
  readonly display: string;
  readonly gridForm: string;
  readonly partOfSpeech: PartOfSpeech;
  readonly ipaGB: string;
  readonly definition: string;
  readonly example: string;
}

export interface BoardSnapshot {
  readonly spec: PuzzleSpec;
  readonly grid: readonly (readonly string[])[];
  readonly targets: readonly TargetWord[];
  readonly allowedDirections: readonly Direction[];
  readonly placements: readonly WordPlacement[];
  readonly validPathsByWord: Readonly<Record<string, readonly WordPlacement[]>>;
}

export type GenerationFailureReason =
  | 'insufficient-words'
  | 'invalid-words'
  | 'budget-exceeded'
  | 'verification-failed';

export interface GenerationFailure {
  readonly ok: false;
  readonly reason: GenerationFailureReason;
  readonly message: string;
  readonly problemWords: readonly string[];
  readonly suggestions: readonly string[];
}

export type GenerationResult =
  | {
      readonly ok: true;
      readonly snapshot: BoardSnapshot;
      readonly fallbackUsed: boolean;
    }
  | GenerationFailure;

export interface GenerationOptions {
  readonly candidateBudget?: number;
  readonly maxRounds?: number;
  readonly fallbackSeeds?: readonly string[];
  readonly fallbackCandidateBudget?: number;
}
