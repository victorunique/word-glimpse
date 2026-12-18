export interface ParsedDateKey {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export type DailyDateClassification = 'today' | 'archive' | 'expired' | 'future';

export const MAX_DAILY_ARCHIVE_DAYS = 30;
const MS_PER_DAY = 86_400_000;
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const BRITISH_MONTHS: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function parseDateKey(dateKey: string): ParsedDateKey | null {
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function dateKeyToDayNumber(dateKey: string): number {
  const parsed = parseDateKey(dateKey);
  if (!parsed) {
    throw new RangeError(`Invalid dateKey: ${dateKey}`);
  }
  return Math.floor(Date.UTC(parsed.year, parsed.month - 1, parsed.day) / MS_PER_DAY);
}

export function dayNumberToDateKey(dayNumber: number): string {
  const date = new Date(dayNumber * MS_PER_DAY);
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addCalendarDays(dateKey: string, deltaDays: number): string {
  return dayNumberToDateKey(dateKeyToDayNumber(dateKey) + deltaDays);
}

export function diffCalendarDays(earlierKey: string, laterKey: string): number {
  return dateKeyToDayNumber(laterKey) - dateKeyToDayNumber(earlierKey);
}

export function classifyDailyDate(dateKey: string, todayKey: string): DailyDateClassification {
  const ageDays = diffCalendarDays(dateKey, todayKey);
  if (ageDays === 0) {
    return 'today';
  }
  if (ageDays < 0) {
    return 'future';
  }
  return ageDays <= MAX_DAILY_ARCHIVE_DAYS ? 'archive' : 'expired';
}

export function listDailyCalendarWindow(
  todayKey: string,
  archiveDays: number = MAX_DAILY_ARCHIVE_DAYS,
): readonly string[] {
  const todayNum = dateKeyToDayNumber(todayKey);
  const days: string[] = [];
  for (let offset = 0; offset <= archiveDays; offset += 1) {
    days.push(dayNumberToDateKey(todayNum - offset));
  }
  return days;
}

export function formatBritishDate(dateKey: string, includeYear = false): string {
  const parsed = parseDateKey(dateKey);
  if (!parsed) {
    return dateKey;
  }
  const monthName = BRITISH_MONTHS[parsed.month - 1] ?? '';
  return includeYear
    ? `${String(parsed.day)} ${monthName} ${String(parsed.year)}`
    : `${String(parsed.day)} ${monthName}`;
}
