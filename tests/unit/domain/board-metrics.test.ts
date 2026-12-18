import { describe, expect, it } from 'vitest';
import { computeBoardMetrics } from '../../../src/domain/game/board-metrics';

describe('computeBoardMetrics', () => {
  it('matches UI-UX spec for 320px screen inner width 278px on Medium and Expert', () => {
    const medium = computeBoardMetrics(278, 10, 'standard');
    expect(medium.cellSize).toBe(27);
    expect(medium.boardSize).toBe(270);
    expect(medium.overflows).toBe(false);
    expect(medium.letterFontSize).toBe(14);

    const expert = computeBoardMetrics(278, 15, 'standard');
    expect(expert.cellSize).toBe(24);
    expect(expert.boardSize).toBe(360);
    expect(expert.overflows).toBe(true);
    expect(expert.horizontalOverflow).toBe(82);
    expect(expert.letterFontSize).toBe(14);
  });

  it('enforces minimum cell sizes and letter lower bounds for Large and Extra Large', () => {
    const large = computeBoardMetrics(278, 15, 'large');
    expect(large.cellSize).toBe(32);
    expect(large.boardSize).toBe(480);
    expect(large.overflows).toBe(true);
    expect(large.letterFontSize).toBe(17);

    const extraLarge = computeBoardMetrics(278, 15, 'extra-large');
    expect(extraLarge.cellSize).toBe(40);
    expect(extraLarge.boardSize).toBe(600);
    expect(extraLarge.overflows).toBe(true);
    expect(extraLarge.letterFontSize).toBe(20);
  });

  it('caps letter font size at 29px on wide desktop boards', () => {
    const desktopBeginner = computeBoardMetrics(560, 6, 'standard');
    expect(desktopBeginner.cellSize).toBe(93);
    expect(desktopBeginner.boardSize).toBe(558);
    expect(desktopBeginner.overflows).toBe(false);
    expect(desktopBeginner.letterFontSize).toBe(29);
  });
});
