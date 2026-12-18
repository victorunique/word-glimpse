import { describe, expect, it } from 'vitest';
import {
  buildGameResult,
  calculateScore,
} from '../../../src/domain/game/scoring';
import type { AttemptState } from '../../../src/domain/game/attempt';
import {
  GENERATOR_VERSION,
  RULES_VERSION,
  type BoardSnapshot,
} from '../../../src/domain/generator/types';

function makeFixtureSnapshot(): BoardSnapshot {
  // PRD section 4 fixture: Beginner, 4 words of lengths 3, 4, 4, 5
  const words = ['CAT', 'BIRD', 'FROG', 'APPLE'];
  const targets = words.map((w, i) => ({
    lexemeId: `t:${String(i)}`,
    display: w,
    gridForm: w,
    partOfSpeech: 'noun' as const,
    ipaGB: '/test/',
    definition: 'Test.',
    example: 'Test.',
  }));
  return {
    spec: {
      puzzleId: 'p-fix',
      seed: 's-fix',
      source: 'builtin',
      themeIds: ['ireland'],
      difficulty: 'beginner',
      rulesVersion: RULES_VERSION,
      generatorVersion: GENERATOR_VERSION,
      contentVersion: '0.3.0-c3',
    },
    grid: [['A']],
    targets,
    allowedDirections: ['E', 'S'],
    placements: [],
    validPathsByWord: {},
  };
}

describe('PRD section 4 scoring formula', () => {
  it('matches exact PRD 560-point solved fixture (Beginner, lengths 3,4,4,5, 50s, 1 hint)', () => {
    const score = calculateScore({
      mode: 'classic',
      difficulty: 'beginner',
      foundGridForms: ['CAT', 'BIRD', 'FROG', 'APPLE'],
      targetCount: 4,
      activeMs: 50_000,
      hintsUsed: 1,
      outcome: 'solved',
    });
    expect(score).toBe(560);
  });

  it('matches exact PRD 380-point revealed fixture (Beginner, first 3 words found, 1 hint)', () => {
    const score = calculateScore({
      mode: 'classic',
      difficulty: 'beginner',
      foundGridForms: ['CAT', 'BIRD', 'FROG'],
      targetCount: 4,
      activeMs: 50_000,
      hintsUsed: 1,
      outcome: 'revealed',
    });
    expect(score).toBe(380);
  });

  it('returns undefined score for Zen and clamps negative score to 0', () => {
    expect(
      calculateScore({
        mode: 'zen',
        difficulty: 'medium',
        foundGridForms: ['APPLE'],
        targetCount: 8,
        activeMs: 20_000,
        hintsUsed: 5,
        outcome: 'solved',
      }),
    ).toBeUndefined();

    expect(
      calculateScore({
        mode: 'countdown',
        difficulty: 'beginner',
        foundGridForms: [],
        targetCount: 4,
        activeMs: 120_000,
        hintsUsed: 3,
        outcome: 'timedOut',
      }),
    ).toBe(0);
  });

  it('applies higher difficulty factors and builds immutable GameResultRecord', () => {
    const expertScore = calculateScore({
      mode: 'classic',
      difficulty: 'expert',
      foundGridForms: ['APPLE'],
      targetCount: 1,
      activeMs: 20_000,
      hintsUsed: 0,
      outcome: 'solved',
    });
    // basePoints = 150, factor = 1.6 -> 240, timeBonus = max(0, 20 - 20) = 0 -> 240
    expect(expertScore).toBe(240);

    const snap = makeFixtureSnapshot();
    const attempt: AttemptState = {
      attemptId: 'att-560',
      puzzleId: snap.spec.puzzleId,
      mode: 'classic',
      status: 'finished',
      foundWords: snap.targets.map((t, i) => ({
        lexemeId: t.lexemeId,
        gridForm: t.gridForm,
        display: t.display,
        placement: {
          lexemeId: t.lexemeId,
          gridForm: t.gridForm,
          start: { row: 0, col: 0 },
          end: { row: 0, col: 1 },
          direction: 'E',
          cells: [{ row: 0, col: 0 }],
        },
        colourIndex: i % 7,
        lineStyle: 'solid',
      })),
      hintsUsed: 1,
      hintMarkers: [],
      revealedWords: [],
      activeMs: 50_000,
      outcome: 'solved',
      revision: 5,
      reversedTipShown: false,
    };

    const record = buildGameResult(attempt, snap, '2026-12-17T12:00:00.000Z');
    expect(record).toMatchObject({
      attemptId: 'att-560',
      mode: 'classic',
      difficulty: 'beginner',
      outcome: 'solved',
      independentlyFoundCount: 4,
      targetCount: 4,
      activeMs: 50_000,
      hintsUsed: 1,
      score: 560,
      eligibleForBest: true,
    });
  });
});
