import { describe, expect, it } from 'vitest';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  getDifficultySpec,
} from '../../../src/domain/content/difficulty';
import {
  countDifficultyBuckets,
  validateThemeContent,
  type Lexeme,
  type Theme,
} from '../../../src/domain/content/validator';

function makeLexeme(index: number, display: string): Lexeme {
  const gridForm = display.replace(/[\s'-]/g, '').toUpperCase();
  return {
    lexemeId: `lex-${String(index)}`,
    display,
    gridForm,
    partOfSpeech: 'noun',
    ipaGB: '/test/',
    definition: 'A British English test definition.',
    example: 'This is a test sentence.',
    sourceRef: 'wg-curated-v1',
  };
}

describe('difficulty specs', () => {
  it('defines all five difficulties matching PRD section 3 and 4 exactly', () => {
    expect(DIFFICULTY_ORDER).toEqual(['beginner', 'easy', 'medium', 'hard', 'expert']);
    expect(DIFFICULTIES.beginner).toEqual({
      id: 'beginner',
      label: 'Beginner',
      gridSize: 6,
      minTargets: 4,
      maxTargets: 5,
      minLength: 3,
      maxLength: 5,
      difficultyFactorTenths: 10,
      directions: ['E', 'S'],
    });
    expect(DIFFICULTIES.easy).toEqual({
      id: 'easy',
      label: 'Easy',
      gridSize: 8,
      minTargets: 6,
      maxTargets: 8,
      minLength: 3,
      maxLength: 6,
      difficultyFactorTenths: 11,
      directions: ['E', 'S'],
    });
    expect(getDifficultySpec('medium')).toEqual({
      id: 'medium',
      label: 'Medium',
      gridSize: 10,
      minTargets: 8,
      maxTargets: 12,
      minLength: 4,
      maxLength: 8,
      difficultyFactorTenths: 12,
      directions: ['E', 'S', 'SE', 'NE'],
    });
    expect(getDifficultySpec('hard')).toEqual({
      id: 'hard',
      label: 'Hard',
      gridSize: 12,
      minTargets: 12,
      maxTargets: 16,
      minLength: 4,
      maxLength: 10,
      difficultyFactorTenths: 14,
      directions: ['E', 'W', 'S', 'N', 'SE', 'SW', 'NE', 'NW'],
    });
    expect(getDifficultySpec('expert')).toEqual({
      id: 'expert',
      label: 'Expert',
      gridSize: 15,
      minTargets: 16,
      maxTargets: 22,
      minLength: 5,
      maxLength: 12,
      difficultyFactorTenths: 16,
      directions: ['E', 'W', 'S', 'N', 'SE', 'SW', 'NE', 'NW'],
    });
  });
});

describe('validateThemeContent', () => {
  it('passes a valid theme at exact minimum word and bucket boundaries', () => {
    const words = [
      'cat', 'dog', 'fox', 'owl', 'elk', 'ant',
      'bird', 'frog', 'hare', 'lynx', 'mole', 'newt', 'seal', 'toad',
      'apple', 'cedar', 'daisy', 'hazel', 'maple', 'olive', 'peach', 'tulip',
      'badger', 'falcon', 'gopher', 'iguana', 'jaguar', 'magpie', 'osprey', 'walrus',
      'buffalo', 'cheetah', 'dolphin', 'giraffe', 'hamster', 'leopard', 'panther', 'sparrow',
    ];
    const lexemes = words.map((w, i) => makeLexeme(i + 1, w));
    const lexemeMap = new Map(lexemes.map((l) => [l.lexemeId, l]));
    const theme: Theme = {
      themeId: 'sample',
      name: 'Sample',
      category: 'Nature',
      lexemeIds: lexemes.map((l) => l.lexemeId),
      origin: 'builtin',
      revision: 1,
    };

    const report = validateThemeContent(theme, lexemeMap, { minWords: words.length });
    expect(report.valid).toBe(true);
    expect(report.themeId).toBe('sample');
    expect(report.errors).toEqual([]);
    expect(report.uniqueWordCount).toBe(words.length);

    const tooHighMin = validateThemeContent(theme, lexemeMap, { minWords: words.length + 1 });
    expect(tooHighMin.valid).toBe(false);
    expect(tooHighMin.errors).toContain(`sample: below minimum ${String(words.length + 1)} unique words`);
  });

  it('defaults minWords to 100 when options are omitted', () => {
    const l1 = makeLexeme(1, 'apple');
    const theme: Theme = {
      themeId: 'tiny',
      name: 'Tiny',
      category: 'Test',
      lexemeIds: [l1.lexemeId],
      origin: 'builtin',
      revision: 1,
    };
    const report = validateThemeContent(theme, new Map([[l1.lexemeId, l1]]));
    expect(report.valid).toBe(false);
    expect(report.errors).toContain('tiny: below minimum 100 unique words');
  });

  it('reports duplicate gridForms, missing lexemes, and gridForm mismatch', () => {
    const l1 = makeLexeme(1, 'ice cream');
    const l2 = makeLexeme(2, 'ice-cream');
    const l3 = { ...makeLexeme(3, 'tea'), gridForm: 'WRONG' };
    const lexemeMap = new Map([
      [l1.lexemeId, l1],
      [l2.lexemeId, l2],
      [l3.lexemeId, l3],
    ]);
    const theme: Theme = {
      themeId: 'bad',
      name: 'Bad Theme',
      category: 'Test',
      lexemeIds: [l1.lexemeId, l2.lexemeId, l3.lexemeId, 'missing-id'],
      origin: 'builtin',
      revision: 1,
    };

    const report = validateThemeContent(theme, lexemeMap, { minWords: 10 });
    expect(report.valid).toBe(false);
    expect(report.errors).toContain('bad: missing lexeme "missing-id"');
    expect(report.errors).toContain('bad: duplicate gridForm "ICECREAM"');
    expect(report.errors).toContain('lex-3: gridForm "WRONG" != "TEA"');
    expect(report.errors.some((e) => e.includes('expert bucket has 2, need >= 22'))).toBe(true);
  });

  it('validates each learning field individually when checkLearningFields is enabled', () => {
    const badDisplay = { ...makeLexeme(1, 'café'), gridForm: 'CAFE' };
    const missingIpa = { ...makeLexeme(2, 'moss'), ipaGB: '  ' };
    const missingDef = { ...makeLexeme(3, 'fern'), definition: '  ' };
    const missingEx = { ...makeLexeme(4, 'mint'), example: '  ' };
    const complete = makeLexeme(5, 'sage');
    const all = [badDisplay, missingIpa, missingDef, missingEx, complete];
    const lexemeMap = new Map(all.map((l) => [l.lexemeId, l]));
    const theme: Theme = {
      themeId: 'learning-check',
      name: 'Learning Check',
      category: 'Test',
      lexemeIds: all.map((l) => l.lexemeId),
      origin: 'builtin',
      revision: 1,
    };

    const report = validateThemeContent(theme, lexemeMap, {
      minWords: 2,
      checkLearningFields: true,
    });
    expect(report.valid).toBe(false);
    expect(report.errors).toContain('lex-1: invalid display "café" (invalid-characters)');
    expect(report.errors).toContain('lex-2: incomplete learning fields');
    expect(report.errors).toContain('lex-3: incomplete learning fields');
    expect(report.errors).toContain('lex-4: incomplete learning fields');
    expect(report.errors.some((e) => e.startsWith('lex-5:'))).toBe(false);
  });

  it('counts difficulty buckets accurately at exact min and max length boundaries', () => {
    const counts = countDifficultyBuckets([
      'AB',
      'CAT',
      'FOUR',
      'APPLE',
      'BADGER',
      'HEDGEHOG',
      'STRAWBERRY',
      'ASTRONOMICAL',
      'THIRTEENCHARS',
    ]);
    expect(counts).toEqual({
      beginner: 3,
      easy: 4,
      medium: 4,
      hard: 5,
      expert: 5,
    });
  });
});
