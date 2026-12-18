import { describe, expect, it } from 'vitest';
import {
  applySelection,
  createAttempt,
  isCountdownExpired,
  pauseAttempt,
  restartAttempt,
  resumeAttempt,
  revealAttempt,
  startAttempt,
  timeoutAttempt,
} from '../../../src/domain/game/attempt';
import {
  GENERATOR_VERSION,
  RULES_VERSION,
  type BoardSnapshot,
  type WordPlacement,
} from '../../../src/domain/generator/types';

function makeTwoWordSnapshot(): BoardSnapshot {
  const cat: WordPlacement = {
    lexemeId: 't:cat',
    gridForm: 'CAT',
    start: { row: 0, col: 0 },
    end: { row: 0, col: 2 },
    direction: 'E',
    cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }],
  };
  const car: WordPlacement = {
    lexemeId: 't:car',
    gridForm: 'CAR',
    start: { row: 0, col: 0 },
    end: { row: 2, col: 0 },
    direction: 'S',
    cells: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 0 }],
  };
  return {
    spec: {
      puzzleId: 'p-2',
      seed: 's-2',
      source: 'builtin',
      themeIds: ['t'],
      difficulty: 'beginner',
      rulesVersion: RULES_VERSION,
      generatorVersion: GENERATOR_VERSION,
      contentVersion: '0.2.0-c2',
    },
    grid: [
      ['C', 'A', 'T'],
      ['A', 'X', 'Y'],
      ['R', 'Z', 'Q'],
    ],
    targets: [
      {
        lexemeId: 't:cat',
        display: 'Cat',
        gridForm: 'CAT',
        partOfSpeech: 'noun',
        ipaGB: '/kæt/',
        definition: 'Feline.',
        example: 'A cat.',
      },
      {
        lexemeId: 't:car',
        display: 'Car',
        gridForm: 'CAR',
        partOfSpeech: 'noun',
        ipaGB: '/kɑː/',
        definition: 'Vehicle.',
        example: 'A car.',
      },
    ],
    allowedDirections: ['E', 'S'],
    placements: [cat, car],
    validPathsByWord: { CAT: [cat], CAR: [car] },
  };
}

describe('attempt state machine', () => {
  it('transitions ready -> playing -> paused -> playing -> finished cleanly', () => {
    const snap = makeTwoWordSnapshot();
    const ready = createAttempt(snap, 'att-1', 'classic');
    expect(ready.status).toBe('ready');
    expect(ready.activeMs).toBe(0);
    expect(ready.revision).toBe(0);

    const playing = startAttempt(ready);
    expect(playing.status).toBe('playing');
    expect(playing.revision).toBe(1);

    // Reversed selection shows first-letter tip once and does not change foundWords
    const rev1 = applySelection(playing, snap, [
      { row: 0, col: 2 },
      { row: 0, col: 1 },
      { row: 0, col: 0 },
    ]);
    expect(rev1.feedback).toBe('Start with the first letter.');
    expect(rev1.attempt.reversedTipShown).toBe(true);
    expect(rev1.attempt.foundWords).toHaveLength(0);

    // Second reversed selection does not repeat the tip
    const rev2 = applySelection(rev1.attempt, snap, [
      { row: 0, col: 2 },
      { row: 0, col: 1 },
      { row: 0, col: 0 },
    ]);
    expect(rev2.feedback).toBeNull();

    // Pause adds elapsed delta and hides board
    const paused = pauseAttempt(rev2.attempt, 4500);
    expect(paused.status).toBe('paused');
    expect(paused.activeMs).toBe(4500);

    // Selections while paused are ignored
    const ignored = applySelection(paused, snap, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);
    expect(ignored.outcome).toBe('ignored');
    expect(ignored.attempt.foundWords).toHaveLength(0);

    const resumed = resumeAttempt(paused);
    expect(resumed.status).toBe('playing');

    // Find first word
    const f1 = applySelection(resumed, snap, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);
    expect(f1.outcome).toBe('found');
    expect(f1.feedback).toBe('Cat found. 1 word left.');
    expect(f1.attempt.foundWords).toHaveLength(1);
    expect(f1.attempt.foundWords[0]?.colourIndex).toBe(0);
    expect(f1.attempt.foundWords[0]?.lineStyle).toBe('solid');

    // Duplicate does not re-add or overwrite
    const dup = applySelection(f1.attempt, snap, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);
    expect(dup.outcome).toBe('duplicate');
    expect(dup.attempt.foundWords).toHaveLength(1);

    // Find final word -> finishes puzzle
    const f2 = applySelection(dup.attempt, snap, [
      { row: 0, col: 0 },
      { row: 1, col: 0 },
      { row: 2, col: 0 },
    ]);
    expect(f2.outcome).toBe('found');
    expect(f2.feedback).toBe('Car found. Puzzle complete!');
    expect(f2.attempt.status).toBe('finished');
    expect(f2.attempt.outcome).toBe('solved');
    expect(f2.attempt.foundWords[1]?.colourIndex).toBe(1);
    expect(f2.attempt.foundWords[1]?.lineStyle).toBe('dashed');
  });

  it('restarts the same puzzle with a fresh attemptId and zeroed progress', () => {
    const snap = makeTwoWordSnapshot();
    const restarted = restartAttempt(snap, 'att-2', 'classic');
    expect(restarted.attemptId).toBe('att-2');
    expect(restarted.puzzleId).toBe(snap.spec.puzzleId);
    expect(restarted.status).toBe('playing');
    expect(restarted.foundWords).toEqual([]);
    expect(restarted.activeMs).toBe(0);
  });

  it('handles revealAttempt, timeoutAttempt, and exact countdown cutoff boundary', () => {
    const snap = makeTwoWordSnapshot();
    expect(isCountdownExpired(59_999, 60_000)).toBe(false);
    expect(isCountdownExpired(60_000, 60_000)).toBe(true);
    expect(isCountdownExpired(10_000, undefined)).toBe(false);

    const playing = startAttempt(createAttempt(snap, 'att-rev', 'classic'));
    const revealed = revealAttempt(playing, snap, 12_345);
    expect(revealed.status).toBe('finished');
    expect(revealed.outcome).toBe('revealed');
    expect(revealed.foundWords).toHaveLength(0);
    expect(revealed.revealedWords).toHaveLength(2);
    expect(revealed.activeMs).toBe(12_345);
    expect(revealAttempt(revealed, snap, 99_999)).toBe(revealed);

    const cd = startAttempt(createAttempt(snap, 'att-cd', 'countdown', 60_000));
    const timedOut = timeoutAttempt(cd);
    expect(timedOut.status).toBe('finished');
    expect(timedOut.outcome).toBe('timedOut');
    expect(timedOut.activeMs).toBe(60_000);
    expect(timeoutAttempt(timedOut)).toBe(timedOut);
  });
});
