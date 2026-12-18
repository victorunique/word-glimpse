import { describe, expect, it } from 'vitest';
import { formatDuration } from '../../../src/domain/game/format';

describe('formatDuration', () => {
  it('formats milliseconds as zero-padded mm:ss and clamps negative values', () => {
    expect(formatDuration(-5000)).toBe('00:00');
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(999)).toBe('00:00');
    expect(formatDuration(1000)).toBe('00:01');
    expect(formatDuration(65_400)).toBe('01:05');
    expect(formatDuration(600_000)).toBe('10:00');
  });
});
