import { useState, type ReactElement } from 'react';
import celebrationBadgeUrl from '../../assets/illustrations/celebration-badge.svg';
import { useGameStore } from '../../app/store/game-store';
import { formatBritishDate } from '../../domain/daily/calendar-date';
import {
  computeDailyStreak,
  makeDailyRecordKey,
  type DailyRecord,
} from '../../domain/daily/daily-record';
import type { AttemptOutcome, AttemptState, GameMode } from '../../domain/game/attempt';
import { formatDuration } from '../../domain/game/format';
import type { GameResultRecord } from '../../domain/game/scoring';
import { computeStatistics, makeStatsGroupKey } from '../../domain/game/statistics';
import type { BoardSnapshot, TargetWord } from '../../domain/generator/types';
import { WordCard } from '../learning/WordCard';
import { SharePanel } from '../share/SharePanel';

interface ResultsViewProps {
  readonly themeLabel: string;
  readonly snapshot: BoardSnapshot;
  readonly attempt: AttemptState;
  readonly onPlayAgain: () => void;
  readonly onNewGame: () => void;
  readonly onOpenDaily?: (() => void) | undefined;
  readonly onHome: () => void;
}

function outcomeHeading(outcome: AttemptOutcome | undefined, mode: GameMode): string {
  const modeLabel = mode.charAt(0).toUpperCase() + mode.slice(1);
  if (outcome === 'revealed') { return `Completed · Revealed · ${modeLabel}`; }
  if (outcome === 'timedOut') { return `Time's up · ${modeLabel}`; }
  return `Completed · ${modeLabel}`;
}

function ReviewWordItem({ word, found, onInspect }: { readonly word: TargetWord; readonly found: boolean; readonly onInspect: () => void }): ReactElement {
  return (
    <li className="rounded-xl p-3" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <p className="flex items-center justify-between gap-2 font-bold">
        <button type="button" onClick={onInspect} className="text-left underline-offset-2 hover:underline">
          {word.display} <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>{word.ipaGB}</span>
        </button>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{found ? 'Found' : 'Revealed'}</span>
      </p>
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{word.definition || 'Click to open Word Card.'}</p>
    </li>
  );
}

function formatDailyEntry(rec: GameResultRecord | null): string {
  if (!rec) { return 'No personal best yet'; }
  if (rec.outcome === 'revealed') { return `Revealed (${String(rec.score ?? 0)} pts)`; }
  return `${String(rec.score ?? 0)} pts · ${formatDuration(rec.activeMs)}`;
}

function DailySummaryBox({
  record,
  dateKey,
  streak,
}: {
  readonly record: DailyRecord;
  readonly dateKey: string;
  readonly streak: number;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1 rounded-xl p-4 text-sm" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <p className="font-bold">Daily Record · {formatBritishDate(dateKey, true)}</p>
      <p className="wg-tabular">First attempt: {formatDailyEntry(record.firstResult)}</p>
      <p className="wg-tabular">Personal best: {formatDailyEntry(record.bestResult)}</p>
      <p className="wg-tabular text-xs font-bold" style={{ color: 'var(--action-bg)' }}>
        Current streak: {streak} {streak === 1 ? 'day' : 'days'}
      </p>
    </div>
  );
}

function ResultMetrics({ attempt, targetCount, score, bestText }: {
  readonly attempt: AttemptState;
  readonly targetCount: number;
  readonly score: number | undefined;
  readonly bestText: string | null;
}): ReactElement {
  const found = attempt.foundWords.length;
  const revealed = attempt.revealedWords.length;
  const counts = revealed > 0 ? `${String(found)} found · ${String(revealed)} revealed` : `${String(found)} of ${String(targetCount)} words found`;
  return (
    <div className="flex flex-col gap-1">
      <p className="wg-tabular text-base font-bold">
        {counts}
        {attempt.mode !== 'zen' && ` · Time ${formatDuration(attempt.activeMs)}`}
        {score !== undefined && ` · Score ${String(score)}`}
      </p>
      {bestText && <p className="text-sm font-bold" style={{ color: 'var(--action-bg)' }}>{bestText}</p>}
    </div>
  );
}

function resolveBestBanner(
  mode: GameMode,
  lastResult: ReturnType<typeof useGameStore.getState>['lastResult'],
  results: ReturnType<typeof useGameStore.getState>['results'],
): string | null {
  if (mode === 'zen' || mode === 'daily') { return null; }
  const stats = computeStatistics(results);
  const groupKey = lastResult ? makeStatsGroupKey(lastResult) : null;
  const best = groupKey ? stats.personalBestByGroup[groupKey] : undefined;
  if (!best) { return 'No personal best yet'; }
  if (lastResult && best.attemptId === lastResult.attemptId) { return 'New personal best!'; }
  return `Personal best: ${String(best.score ?? 0)} pts · ${formatDuration(best.activeMs)}`;
}

function ResultsActions({
  mode, onPlayAgain, onNewGame, onOpenDaily, onHome,
}: {
  readonly mode: GameMode;
  readonly onPlayAgain: () => void;
  readonly onNewGame: () => void;
  readonly onOpenDaily?: (() => void) | undefined;
  readonly onHome: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap gap-3 pt-2">
      <button type="button" onClick={onPlayAgain} className="wg-btn-primary px-5 text-sm">Play Again</button>
      {mode === 'daily' && onOpenDaily ? (
        <button type="button" onClick={onOpenDaily} className="wg-btn-secondary px-4 text-sm">Daily Calendar</button>
      ) : (
        <button type="button" onClick={onNewGame} className="wg-btn-secondary px-4 text-sm">New Game</button>
      )}
      <button type="button" onClick={onHome} className="wg-btn-secondary px-4 text-sm">Home</button>
    </div>
  );
}

function ResultsHeader({
  themeLabel, attempt, targetCount, score, bestText,
}: {
  readonly themeLabel: string;
  readonly attempt: AttemptState;
  readonly targetCount: number;
  readonly score: number | undefined;
  readonly bestText: string | null;
}): ReactElement {
  return (
    <div className="flex items-center gap-4">
      <img src={celebrationBadgeUrl} alt="" aria-hidden="true" className="h-16 w-16 shrink-0" />
      <div>
        <p className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--action-bg)' }}>{outcomeHeading(attempt.outcome, attempt.mode)}</p>
        <h1 id="results-heading" className="mt-1 text-3xl sm:text-4xl">{themeLabel}</h1>
        <ResultMetrics attempt={attempt} targetCount={targetCount} score={score} bestText={bestText} />
      </div>
    </div>
  );
}

export function ResultsView({ themeLabel, snapshot, attempt, onPlayAgain, onNewGame, onOpenDaily, onHome }: ResultsViewProps): ReactElement {
  const { results, lastResult, dailyRecords, creditedDates, todayDateKey } = useGameStore();
  const [selectedWord, setSelectedWord] = useState<TargetWord | null>(null);
  const foundSet = new Set(attempt.foundWords.map((w) => w.gridForm));
  const bestText = resolveBestBanner(attempt.mode, lastResult, results);
  const dailyKey = attempt.mode === 'daily' && snapshot.spec.dateKey
    ? makeDailyRecordKey(snapshot.spec.dateKey, snapshot.spec.difficulty) : null;
  const dailyRec = dailyKey ? dailyRecords[dailyKey] : undefined;
  return (
    <section aria-labelledby="results-heading" className="wg-card mx-auto flex max-w-2xl flex-col gap-5 p-6">
      <ResultsHeader themeLabel={themeLabel} attempt={attempt} targetCount={snapshot.targets.length} score={lastResult?.score} bestText={bestText} />
      {dailyRec && snapshot.spec.dateKey && <DailySummaryBox record={dailyRec} dateKey={snapshot.spec.dateKey} streak={computeDailyStreak(creditedDates, todayDateKey)} />}
      <SharePanel themeLabel={themeLabel} snapshot={snapshot} attempt={attempt} score={lastResult?.score} />
      <div>
        <h2 className="mb-2 text-xl">Review Words</h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {snapshot.targets.map((word) => (<ReviewWordItem key={word.lexemeId} word={word} found={foundSet.has(word.gridForm)} onInspect={() => { setSelectedWord(word); }} />))}
        </ul>
      </div>
      <ResultsActions mode={attempt.mode} onPlayAgain={onPlayAgain} onNewGame={onNewGame} onOpenDaily={onOpenDaily} onHome={onHome} />
      <WordCard word={selectedWord} onClose={() => { setSelectedWord(null); }} />
    </section>
  );
}
