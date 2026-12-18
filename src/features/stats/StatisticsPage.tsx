import type { ReactElement } from 'react';
import { useGameStore } from '../../app/store/game-store';
import { getDifficultySpec } from '../../domain/content/difficulty';
import { computeDailyStreak } from '../../domain/daily/daily-record';
import { formatDuration } from '../../domain/game/format';
import type { GameResultRecord } from '../../domain/game/scoring';
import { computeStatistics } from '../../domain/game/statistics';

function StatCard({ label, value }: { readonly label: string; readonly value: string }): ReactElement {
  return (
    <div className="wg-card flex flex-col gap-1 p-4">
      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span className="wg-tabular text-2xl font-bold">{value}</span>
    </div>
  );
}

function formatGroupTitle(record: GameResultRecord): string {
  const diff = getDifficultySpec(record.difficulty).label;
  if (record.mode === 'countdown' && record.limitMs !== undefined) {
    return `Countdown (${String(record.limitMs / 1000)}s) · ${diff}`;
  }
  const modeLabel = record.mode.charAt(0).toUpperCase() + record.mode.slice(1);
  return `${modeLabel} · ${diff}`;
}

function BestRow({ record, avgMs }: { readonly record: GameResultRecord; readonly avgMs: number | undefined }): ReactElement {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <span className="font-bold">{formatGroupTitle(record)}</span>
      <span className="wg-tabular text-sm">
        Best {record.score !== undefined ? `${String(record.score)} pts · ` : ''}{formatDuration(record.activeMs)}
        {avgMs !== undefined ? ` · Avg ${formatDuration(avgMs)}` : ''}
      </span>
    </li>
  );
}

export function StatisticsPage(): ReactElement {
  const { results, creditedDates, todayDateKey } = useGameStore();
  const stats = computeStatistics(results);
  const streak = computeDailyStreak(creditedDates, todayDateKey);
  const rate = stats.completionRate === null ? '-' : `${String(Math.round(stats.completionRate * 100))}%`;
  const bestEntries = Object.entries(stats.personalBestByGroup);
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl">Statistics</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <StatCard label="Games Played" value={String(stats.gamesPlayed)} />
        <StatCard label="Completed" value={String(stats.gamesCompleted)} />
        <StatCard label="Completion Rate" value={rate} />
        <StatCard label="Words Found" value={String(stats.totalWordsFound)} />
        <StatCard label="Current Streak" value={`${String(streak)}d`} />
      </div>
      <section aria-labelledby="bests-heading" className="wg-card flex flex-col gap-3 p-5">
        <h2 id="bests-heading" className="text-xl">Personal Bests &amp; Average Times</h2>
        {bestEntries.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No personal bests yet. Complete a timed puzzle without revealing answers to set your first record.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {bestEntries.map(([key, rec]) => (<BestRow key={key} record={rec} avgMs={stats.averageTimeMsByGroup[key]} />))}
          </ul>
        )}
      </section>
    </div>
  );
}
