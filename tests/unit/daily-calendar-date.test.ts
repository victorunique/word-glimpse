import { describe, expect, it } from 'vitest';
import {
  addCalendarDays,
  classifyDailyDate,
  dateKeyToDayNumber,
  dayNumberToDateKey,
  diffCalendarDays,
  formatBritishDate,
  listDailyCalendarWindow,
  parseDateKey,
} from '../../src/domain/daily/calendar-date';

describe('calendar-date pure domain', () => {
  it('parses valid YYYY-MM-DD keys and rejects impossible dates', () => {
    expect(parseDateKey('2026-12-17')).toEqual({ year: 2026, month: 12, day: 17 });
    expect(parseDateKey('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });
    expect(parseDateKey('2026-02-29')).toBeNull();
    expect(parseDateKey('2026-02-30')).toBeNull();
    expect(parseDateKey('2026-13-01')).toBeNull();
    expect(parseDateKey('2026-00-10')).toBeNull();
    expect(parseDateKey('not-a-date')).toBeNull();
  });

  it('round-trips day numbers across leap years, months, and years', () => {
    const dates = ['2025-12-31', '2026-01-01', '2026-03-29', '2028-02-29', '2028-03-01'];
    for (const d of dates) {
      expect(dayNumberToDateKey(dateKeyToDayNumber(d))).toBe(d);
    }
    expect(addCalendarDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addCalendarDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addCalendarDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(diffCalendarDays('2026-11-17', '2026-12-17')).toBe(30);
    expect(diffCalendarDays('2026-12-17', '2026-12-18')).toBe(1);
  });

  it('classifies today, 30-day archive, 31-day expired, and future dates', () => {
    const today = '2026-12-17';
    expect(classifyDailyDate('2026-12-17', today)).toBe('today');
    expect(classifyDailyDate('2026-12-16', today)).toBe('archive');
    expect(classifyDailyDate(addCalendarDays(today, -30), today)).toBe('archive');
    expect(classifyDailyDate(addCalendarDays(today, -31), today)).toBe('expired');
    expect(classifyDailyDate('2026-12-18', today)).toBe('future');
  });

  it('lists today plus 30 previous calendar days (31 entries)', () => {
    const window = listDailyCalendarWindow('2026-12-17');
    expect(window).toHaveLength(31);
    expect(window[0]).toBe('2026-12-17');
    expect(window[30]).toBe('2026-11-17');
  });

  it('formats British English display dates deterministically', () => {
    expect(formatBritishDate('2026-12-17')).toBe('17 December');
    expect(formatBritishDate('2026-01-05', true)).toBe('5 January 2026');
    expect(formatBritishDate('invalid')).toBe('invalid');
    expect(() => dateKeyToDayNumber('invalid')).toThrow(RangeError);
  });
});
