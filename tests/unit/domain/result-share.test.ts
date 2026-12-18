import { describe, expect, it } from 'vitest';
import { formatSpoilerFreeResultText } from '../../../src/domain/share/result-share';

describe('result-share spoiler-free text', () => {
  it('formats timed Classic/Daily results without any target words or grid letters', () => {
    const text = formatSpoilerFreeResultText({
      themeLabel: 'Ireland',
      mode: 'daily',
      difficulty: 'medium',
      outcome: 'solved',
      foundCount: 10,
      targetCount: 10,
      hintsUsed: 1,
      activeMs: 95_000,
      score: 1240,
      dateKey: '2026-12-17',
    });
    expect(text).toContain('WordGlimpse');
    expect(text).toContain('Daily Challenge · 17 December 2026');
    expect(text).toContain('Ireland · Medium');
    expect(text).toContain('Completed');
    expect(text).toContain('10/10 words found');
    expect(text).toContain('Hints: 1');
    expect(text).toContain('Time: 01:35');
    expect(text).toContain('Score: 1240');
  });

  it('omits time and score for Zen mode and labels Revealed and Time up outcomes accurately', () => {
    const zen = formatSpoilerFreeResultText({
      themeLabel: 'British Garden',
      mode: 'zen',
      difficulty: 'easy',
      outcome: 'solved',
      foundCount: 6,
      targetCount: 6,
      hintsUsed: 4,
      activeMs: 60_000,
    });
    expect(zen).toContain('Zen');
    expect(zen).not.toContain('Time:');
    expect(zen).not.toContain('Score:');

    const revealed = formatSpoilerFreeResultText({
      themeLabel: 'Ireland',
      mode: 'classic',
      difficulty: 'beginner',
      outcome: 'revealed',
      foundCount: 3,
      targetCount: 4,
      hintsUsed: 1,
      activeMs: 50_000,
      score: 380,
    });
    expect(revealed).toContain('Completed · Revealed');
    expect(revealed).toContain('3/4 words found');

    const timedOut = formatSpoilerFreeResultText({
      themeLabel: 'Ireland',
      mode: 'countdown',
      difficulty: 'beginner',
      outcome: 'timedOut',
      foundCount: 2,
      targetCount: 4,
      hintsUsed: 0,
      activeMs: 60_000,
      score: 260,
    });
    expect(timedOut).toContain("Time's up");
  });
});
