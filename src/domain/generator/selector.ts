import { getDifficultySpec, type DifficultyId } from '../content/difficulty';
import type { Lexeme } from '../content/validator';
import type { Prng } from '../prng/mulberry32';
import type { GenerationFailure, PuzzleSource, TargetWord } from './types';

export type SelectionResult =
  | { readonly ok: true; readonly targets: readonly TargetWord[] }
  | GenerationFailure;

function compareAscii(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  return a > b ? 1 : 0;
}

function deduplicateSorted(candidates: readonly Lexeme[]): Lexeme[] {
  const sorted = [...candidates].sort((a, b) => compareAscii(a.lexemeId, b.lexemeId));
  const seen = new Set<string>();
  const unique: Lexeme[] = [];
  for (const lex of sorted) {
    if (!seen.has(lex.gridForm)) {
      seen.add(lex.gridForm);
      unique.push(lex);
    }
  }
  return unique;
}

function toTargetWord(lex: Lexeme): TargetWord {
  return {
    lexemeId: lex.lexemeId,
    display: lex.display,
    gridForm: lex.gridForm,
    partOfSpeech: lex.partOfSpeech,
    ipaGB: lex.ipaGB,
    definition: lex.definition,
    example: lex.example,
  };
}

function validateCustomCandidates(
  unique: readonly Lexeme[],
  difficulty: DifficultyId,
): SelectionResult {
  const spec = getDifficultySpec(difficulty);
  const bad = unique.filter(
    (l) => l.gridForm.length < spec.minLength || l.gridForm.length > spec.maxLength,
  );
  if (bad.length > 0) {
    return {
      ok: false,
      reason: 'invalid-words',
      message: `Some words are outside ${spec.label} length limits (${String(spec.minLength)}-${String(spec.maxLength)} letters).`,
      problemWords: bad.map((l) => l.display),
      suggestions: ['Choose a higher difficulty or adjust the highlighted words.'],
    };
  }
  if (unique.length < spec.minTargets) {
    return {
      ok: false,
      reason: 'insufficient-words',
      message: `${spec.label} requires at least ${String(spec.minTargets)} valid words.`,
      problemWords: [],
      suggestions: ['Add more words to your list or choose an easier difficulty.'],
    };
  }
  return { ok: true, targets: unique.slice(0, spec.maxTargets).map(toTargetWord) };
}

export function selectTargetWords(
  candidates: readonly Lexeme[],
  difficulty: DifficultyId,
  source: PuzzleSource,
  prng: Prng,
): SelectionResult {
  const unique = deduplicateSorted(candidates);
  if (source === 'custom') {
    return validateCustomCandidates(unique, difficulty);
  }
  const spec = getDifficultySpec(difficulty);
  const eligible = unique.filter(
    (l) => l.gridForm.length >= spec.minLength && l.gridForm.length <= spec.maxLength,
  );
  if (eligible.length < spec.minTargets) {
    return {
      ok: false,
      reason: 'insufficient-words',
      message: `Only ${String(eligible.length)} eligible words found for ${spec.label}.`,
      problemWords: [],
      suggestions: ['Try another theme or choose a different difficulty.'],
    };
  }
  const picked = prng.shuffle(eligible).slice(0, spec.maxTargets);
  return { ok: true, targets: picked.map(toTargetWord) };
}
