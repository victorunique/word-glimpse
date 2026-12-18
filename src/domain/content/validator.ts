import { normaliseWord } from '../normaliser/normaliser';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  type DifficultyId,
} from './difficulty';

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'phrase'
  | 'proper noun';

export interface Lexeme {
  readonly lexemeId: string;
  readonly display: string;
  readonly gridForm: string;
  readonly partOfSpeech: PartOfSpeech;
  readonly ipaGB: string;
  readonly definition: string;
  readonly example: string;
  readonly sourceRef: string;
}

export interface Theme {
  readonly themeId: string;
  readonly name: string;
  readonly category: string;
  readonly lexemeIds: readonly string[];
  readonly origin: 'builtin' | 'custom';
  readonly revision: number;
}

export interface ValidationOptions {
  readonly minWords?: number;
  readonly checkLearningFields?: boolean;
}

export interface ThemeValidationReport {
  readonly themeId: string;
  readonly valid: boolean;
  readonly uniqueWordCount: number;
  readonly buckets: Readonly<Record<DifficultyId, number>>;
  readonly errors: readonly string[];
}

export function countDifficultyBuckets(
  gridForms: readonly string[],
): Record<DifficultyId, number> {
  const counts: Record<DifficultyId, number> = {
    beginner: 0,
    easy: 0,
    medium: 0,
    hard: 0,
    expert: 0,
  };
  for (const form of gridForms) {
    for (const id of DIFFICULTY_ORDER) {
      const spec = DIFFICULTIES[id];
      if (form.length >= spec.minLength && form.length <= spec.maxLength) {
        counts[id] += 1;
      }
    }
  }
  return counts;
}

function validateLexemeEntry(
  lexeme: Lexeme,
  index: number,
  checkLearningFields: boolean,
): string[] {
  const errs: string[] = [];
  const norm = normaliseWord(lexeme.display, index + 1);
  if (!norm.ok) {
    errs.push(`${lexeme.lexemeId}: invalid display "${lexeme.display}" (${norm.reason})`);
  } else if (norm.gridForm !== lexeme.gridForm) {
    errs.push(`${lexeme.lexemeId}: gridForm "${lexeme.gridForm}" != "${norm.gridForm}"`);
  }
  if (checkLearningFields) {
    if (!lexeme.ipaGB.trim() || !lexeme.definition.trim() || !lexeme.example.trim()) {
      errs.push(`${lexeme.lexemeId}: incomplete learning fields`);
    }
  }
  return errs;
}

function collectThemeGridForms(
  theme: Theme,
  lexemes: ReadonlyMap<string, Lexeme>,
  checkLearningFields: boolean,
): { gridForms: string[]; errors: string[] } {
  const seen = new Set<string>();
  const gridForms: string[] = [];
  const errors: string[] = [];

  theme.lexemeIds.forEach((id, idx) => {
    const lexeme = lexemes.get(id);
    if (!lexeme) {
      errors.push(`${theme.themeId}: missing lexeme "${id}"`);
      return;
    }
    errors.push(...validateLexemeEntry(lexeme, idx, checkLearningFields));
    if (seen.has(lexeme.gridForm)) {
      errors.push(`${theme.themeId}: duplicate gridForm "${lexeme.gridForm}"`);
      return;
    }
    seen.add(lexeme.gridForm);
    gridForms.push(lexeme.gridForm);
  });

  return { gridForms, errors };
}

export function validateThemeContent(
  theme: Theme,
  lexemes: ReadonlyMap<string, Lexeme>,
  options: ValidationOptions = {},
): ThemeValidationReport {
  const minWords = options.minWords ?? 100;
  const checkLearning = options.checkLearningFields ?? false;
  const { gridForms, errors } = collectThemeGridForms(theme, lexemes, checkLearning);
  const buckets = countDifficultyBuckets(gridForms);

  if (gridForms.length < minWords) {
    errors.push(`${theme.themeId}: below minimum ${String(minWords)} unique words`);
  }
  for (const id of DIFFICULTY_ORDER) {
    const spec = DIFFICULTIES[id];
    if (buckets[id] < spec.maxTargets) {
      errors.push(
        `${theme.themeId}: ${id} bucket has ${String(buckets[id])}, need >= ${String(spec.maxTargets)}`,
      );
    }
  }

  return {
    themeId: theme.themeId,
    valid: errors.length === 0,
    uniqueWordCount: gridForms.length,
    buckets,
    errors,
  };
}
