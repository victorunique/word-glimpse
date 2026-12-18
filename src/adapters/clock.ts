export interface Clock {
  now(): Date;
  monotonicMs(): number;
  localDateKey(): string;
}

export function formatLocalDateKey(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createBrowserClock(): Clock {
  return {
    now: () => new Date(),
    monotonicMs: () => performance.now(),
    localDateKey: () => formatLocalDateKey(new Date()),
  };
}

export function createFixedClock(isoDate: string, startMonotonicMs = 0): Clock {
  const fixedDate = new Date(isoDate);
  return {
    now: () => new Date(fixedDate.getTime()),
    monotonicMs: () => startMonotonicMs,
    localDateKey: () => formatLocalDateKey(fixedDate),
  };
}
