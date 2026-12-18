import type { GameResultRecord } from './scoring';

export interface StatisticsSummary {
  readonly gamesPlayed: number;
  readonly gamesCompleted: number;
  readonly completionRate: number | null;
  readonly totalWordsFound: number;
  readonly averageTimeMsByGroup: Readonly<Record<string, number>>;
  readonly personalBestByGroup: Readonly<Record<string, GameResultRecord>>;
}

export function makeStatsGroupKey(record: Pick<GameResultRecord, 'rulesVersion' | 'mode' | 'difficulty' | 'limitMs'>): string {
  const base = `${record.rulesVersion}|${record.mode}|${record.difficulty}`;
  return record.limitMs !== undefined ? `${base}|${String(record.limitMs)}` : base;
}

export function deduplicateResults(results: readonly GameResultRecord[]): GameResultRecord[] {
  const seen = new Set<string>();
  const unique: GameResultRecord[] = [];
  for (const r of results) {
    if (!seen.has(r.attemptId)) {
      seen.add(r.attemptId);
      unique.push(r);
    }
  }
  return unique;
}

export function isBetterPersonalBest(
  candidate: GameResultRecord,
  incumbent: GameResultRecord,
): boolean {
  const candScore = candidate.score ?? 0;
  const incScore = incumbent.score ?? 0;
  if (candidate.mode === 'stopwatch') {
    if (candidate.activeMs !== incumbent.activeMs) {
      return candidate.activeMs < incumbent.activeMs;
    }
    return candScore > incScore;
  }
  if (candScore !== incScore) {
    return candScore > incScore;
  }
  return candidate.activeMs < incumbent.activeMs;
}

function accumulateGroupStats(
  unique: readonly GameResultRecord[],
): {
  readonly averageTimeMsByGroup: Record<string, number>;
  readonly personalBestByGroup: Record<string, GameResultRecord>;
} {
  const timeTotals: Record<string, { sum: number; count: number }> = {};
  const personalBestByGroup: Record<string, GameResultRecord> = {};

  for (const r of unique) {
    if (r.mode === 'zen' || r.outcome !== 'solved') { continue; }
    const key = makeStatsGroupKey(r);
    const bucket = timeTotals[key] ?? { sum: 0, count: 0 };
    bucket.sum += r.activeMs;
    bucket.count += 1;
    timeTotals[key] = bucket;

    const currentBest = personalBestByGroup[key];
    if (!currentBest || isBetterPersonalBest(r, currentBest)) {
      personalBestByGroup[key] = r;
    }
  }

  const averageTimeMsByGroup: Record<string, number> = {};
  for (const [key, { sum, count }] of Object.entries(timeTotals)) {
    averageTimeMsByGroup[key] = Math.round(sum / count);
  }
  return { averageTimeMsByGroup, personalBestByGroup };
}

export function computeStatistics(results: readonly GameResultRecord[]): StatisticsSummary {
  const unique = deduplicateResults(results);
  const gamesPlayed = unique.length;
  let gamesCompleted = 0;
  let totalWordsFound = 0;

  for (const r of unique) {
    if (r.outcome === 'solved' || r.outcome === 'revealed') {
      gamesCompleted += 1;
    }
    totalWordsFound += r.independentlyFoundCount;
  }

  const { averageTimeMsByGroup, personalBestByGroup } = accumulateGroupStats(unique);
  return {
    gamesPlayed,
    gamesCompleted,
    completionRate: gamesPlayed > 0 ? gamesCompleted / gamesPlayed : null,
    totalWordsFound,
    averageTimeMsByGroup,
    personalBestByGroup,
  };
}
