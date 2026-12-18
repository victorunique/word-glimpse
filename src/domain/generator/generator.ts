import { getDifficultySpec } from '../content/difficulty';
import type { Lexeme } from '../content/validator';
import { createMulberry32 } from '../prng/mulberry32';
import { hashCanonicalSeed } from '../prng/sha256';
import {
  DEFAULT_CANDIDATE_BUDGET,
  DEFAULT_MAX_ROUNDS,
  fillEmptyCells,
  placeWordsBounded,
} from './placer';
import { scanAndVerifyBoard } from './scanner';
import { selectTargetWords } from './selector';
import type {
  GenerationFailure,
  GenerationOptions,
  GenerationResult,
  PuzzleSpec,
  TargetWord,
  WordPlacement,
} from './types';

function deriveSpecSeed(spec: PuzzleSpec): number {
  return hashCanonicalSeed([
    spec.generatorVersion,
    spec.rulesVersion,
    spec.contentVersion,
    spec.source,
    spec.difficulty,
    spec.dateKey ?? '',
    ...spec.themeIds,
    spec.seed,
  ]);
}

function makeFailure(
  reason: GenerationFailure['reason'],
  message: string,
  problemWords: readonly string[],
  suggestion: string,
): GenerationFailure {
  return { ok: false, reason, message, problemWords, suggestions: [suggestion] };
}

const MAX_FILL_ATTEMPTS = 8;

function fillAndVerify(
  spec: PuzzleSpec,
  placedGrid: readonly (readonly string[])[],
  targets: readonly TargetWord[],
  placements: readonly WordPlacement[],
  prng: ReturnType<typeof createMulberry32>,
  fallbackUsed: boolean,
): GenerationResult {
  const { directions } = getDifficultySpec(spec.difficulty);
  let lastViolation = 'unknown';
  for (let attempt = 0; attempt < MAX_FILL_ATTEMPTS; attempt += 1) {
    const filled = fillEmptyCells(placedGrid, prng);
    const scan = scanAndVerifyBoard(filled, placements, directions);
    if (scan.ok) {
      return {
        ok: true,
        fallbackUsed,
        snapshot: { spec, grid: filled, targets, allowedDirections: directions, placements, validPathsByWord: scan.validPathsByWord },
      };
    }
    lastViolation = scan.violations[0] ?? 'unknown';
  }
  return makeFailure(
    'verification-failed',
    `Independent board verification failed: ${lastViolation}`,
    [],
    'Try generating a new puzzle.',
  );
}

function attemptSingleGeneration(
  spec: PuzzleSpec,
  candidates: readonly Lexeme[],
  budget: number,
  maxRounds: number,
  fallbackUsed: boolean,
): GenerationResult {
  const prng = createMulberry32(deriveSpecSeed(spec));
  const selection = selectTargetWords(candidates, spec.difficulty, spec.source, prng);
  if (!selection.ok) { return selection; }
  const { gridSize, directions } = getDifficultySpec(spec.difficulty);
  const placed = placeWordsBounded(selection.targets, gridSize, directions, prng, budget, maxRounds);
  if (!placed.ok) {
    return makeFailure(
      'budget-exceeded',
      'Could not fit all selected words within the search budget.',
      placed.problemWords,
      'Try a larger difficulty grid or remove a few long words.',
    );
  }
  return fillAndVerify(spec, placed.grid, selection.targets, placed.placements, prng, fallbackUsed);
}

function tryFallbackSeeds(
  spec: PuzzleSpec,
  candidates: readonly Lexeme[],
  fallbackSeeds: readonly string[],
  budget: number,
  maxRounds: number,
  initialFailure: GenerationFailure,
): GenerationResult {
  let lastFailure: GenerationFailure = initialFailure;
  for (const fallbackSeed of fallbackSeeds) {
    const res = attemptSingleGeneration(
      { ...spec, seed: fallbackSeed },
      candidates,
      budget,
      maxRounds,
      true,
    );
    if (res.ok) { return res; }
    lastFailure = res;
  }
  return lastFailure;
}

export function generatePuzzle(
  spec: PuzzleSpec,
  candidates: readonly Lexeme[],
  options: GenerationOptions = {},
): GenerationResult {
  const budget = options.candidateBudget ?? DEFAULT_CANDIDATE_BUDGET;
  const maxRounds = options.maxRounds ?? DEFAULT_MAX_ROUNDS;
  const first = attemptSingleGeneration(spec, candidates, budget, maxRounds, false);
  const seeds = options.fallbackSeeds;
  if (first.ok || spec.source === 'custom' || !seeds || seeds.length === 0) {
    return first;
  }
  const fbBudget = options.fallbackCandidateBudget ?? DEFAULT_CANDIDATE_BUDGET;
  return tryFallbackSeeds(spec, candidates, seeds, fbBudget, maxRounds, first);
}
