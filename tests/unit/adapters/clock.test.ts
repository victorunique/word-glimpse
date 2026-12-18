import { describe, expect, it } from 'vitest';
import {
  createBrowserClock,
  createFixedClock,
  formatLocalDateKey,
} from '../../../src/adapters/clock';

describe('clock adapter', () => {
  it('formats local date key as YYYY-MM-DD with zero-padding', () => {
    const date = new Date(2026, 0, 5, 14, 30, 0);
    expect(formatLocalDateKey(date)).toBe('2026-01-05');
  });

  it('provides deterministic fixed clock values', () => {
    const clock = createFixedClock('2026-12-17T10:00:00', 1250);
    expect(clock.localDateKey()).toBe('2026-12-17');
    expect(clock.monotonicMs()).toBe(1250);
    expect(clock.now().getFullYear()).toBe(2026);
  });

  it('provides a working browser clock', () => {
    const clock = createBrowserClock();
    expect(clock.localDateKey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(typeof clock.monotonicMs()).toBe('number');
    expect(clock.now()).toBeInstanceOf(Date);
  });
});
