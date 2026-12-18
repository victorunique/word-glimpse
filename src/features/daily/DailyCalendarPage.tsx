import { useState, type ReactElement } from 'react';
import { getDailyThemeOrder, getThemeById } from '../../app/content-catalog';
import { useGameStore } from '../../app/store/game-store';
import { DIFFICULTY_ORDER, getDifficultySpec, type DifficultyId } from '../../domain/content/difficulty';
import {
  classifyDailyDate,
  formatBritishDate,
  listDailyCalendarWindow,
} from '../../domain/daily/calendar-date';
import {
  computeDailyStreak,
  makeDailyRecordKey,
  type DailyRecord,
} from '../../domain/daily/daily-record';
import { resolveDailyThemeId } from '../../domain/daily/schedule';
import { formatDuration } from '../../domain/game/format';

interface DailyCalendarPageProps {
  readonly onOpenGame: () => void;
}

function summarizeRecordAction(record: DailyRecord | undefined): 'Play' | 'Continue' | 'Play Again' {
  if (record?.activeSave && record.activeSave.attempt.status !== 'finished') {
    return 'Continue';
  }
  return record?.firstResult ? 'Play Again' : 'Play';
}

function formatResultLine(label: string, rec: DailyRecord['firstResult']): string {
  if (!rec) { return `${label}: No personal best yet`; }
  if (rec.outcome === 'revealed') {
    return `${label}: Revealed · ${String(rec.independentlyFoundCount)}/${String(rec.targetCount)} found`;
  }
  const scorePart = rec.score !== undefined ? `${String(rec.score)} pts · ` : '';
  return `${label}: ${scorePart}${formatDuration(rec.activeMs)}`;
}

function DayDifficultyRow({
  dateKey, difficulty, record, onLaunch,
}: {
  readonly dateKey: string;
  readonly difficulty: DifficultyId;
  readonly record: DailyRecord | undefined;
  readonly onLaunch: (dateKey: string, diff: DifficultyId, forceReplay: boolean) => void;
}): ReactElement {
  const spec = getDifficultySpec(difficulty);
  const action = summarizeRecordAction(record);
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <div className="flex flex-col gap-0.5">
        <span className="font-bold">{spec.label} ({spec.gridSize}x{spec.gridSize})</span>
        {record?.firstResult ? (
          <span className="wg-tabular text-xs" style={{ color: 'var(--text-muted)' }}>
            {formatResultLine('First', record.firstResult)} · {formatResultLine('Best', record.bestResult)}
          </span>
        ) : (
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{action === 'Continue' ? 'In progress' : 'Not started'}</span>
        )}
      </div>
      <button type="button" onClick={() => { onLaunch(dateKey, difficulty, action === 'Play Again'); }} className={action === 'Continue' ? 'wg-btn-primary px-4 text-xs' : 'wg-btn-secondary px-4 text-xs'}>
        {action}
      </button>
    </li>
  );
}

function SelectedDayPanel({
  activeDate, todayDateKey, themeName, dailyRecords, onLaunch,
}: {
  readonly activeDate: string;
  readonly todayDateKey: string;
  readonly themeName: string;
  readonly dailyRecords: Readonly<Record<string, DailyRecord>>;
  readonly onLaunch: (dateKey: string, diff: DifficultyId, forceReplay: boolean) => void;
}): ReactElement {
  return (
    <section aria-labelledby="selected-day-heading" className="wg-card flex flex-col gap-4 p-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          {activeDate === todayDateKey ? 'Today' : 'Previous Day'} · {formatBritishDate(activeDate, true)}
        </p>
        <h2 id="selected-day-heading" className="mt-1 text-2xl">{themeName}</h2>
      </div>
      <ul className="flex flex-col gap-2">
        {DIFFICULTY_ORDER.map((diff) => (
          <DayDifficultyRow key={diff} dateKey={activeDate} difficulty={diff} record={dailyRecords[makeDailyRecordKey(activeDate, diff)]} onLaunch={onLaunch} />
        ))}
      </ul>
    </section>
  );
}

function DayChip({
  dateKey, todayKey, selected, completed, onSelect,
}: {
  readonly dateKey: string;
  readonly todayKey: string;
  readonly selected: boolean;
  readonly completed: boolean;
  readonly onSelect: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="flex min-h-[56px] flex-col items-start justify-between rounded-xl border p-2.5 text-left text-xs transition-colors"
      style={{
        backgroundColor: selected ? 'var(--surface-tint)' : 'var(--surface-card)',
        borderColor: selected ? 'var(--action-bg)' : 'var(--control-border)',
      }}
    >
      <span className="font-bold">{dateKey === todayKey ? 'Today' : formatBritishDate(dateKey)}</span>
      <span style={{ color: completed ? 'var(--action-bg)' : 'var(--text-muted)' }}>{completed ? 'Completed' : 'Open'}</span>
    </button>
  );
}

function CalendarGridSection({
  windowDates, todayDateKey, activeDate, dailyRecords, onSelectDate,
}: {
  readonly windowDates: readonly string[];
  readonly todayDateKey: string;
  readonly activeDate: string;
  readonly dailyRecords: Readonly<Record<string, DailyRecord>>;
  readonly onSelectDate: (d: string) => void;
}): ReactElement {
  return (
    <section aria-labelledby="calendar-grid-heading" className="flex flex-col gap-3">
      <h2 id="calendar-grid-heading" className="text-xl">Previous 30 Days</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {windowDates.map((d) => {
          const hasDone = DIFFICULTY_ORDER.some((diff) => Boolean(dailyRecords[makeDailyRecordKey(d, diff)]?.firstResult));
          return <DayChip key={d} dateKey={d} todayKey={todayDateKey} selected={d === activeDate} completed={hasDone} onSelect={() => { onSelectDate(d); }} />;
        })}
      </div>
    </section>
  );
}

function OlderRecordsSection({
  olderRecords, onContinue,
}: {
  readonly olderRecords: readonly DailyRecord[];
  readonly onContinue: (dateKey: string, diff: DifficultyId) => void;
}): ReactElement | null {
  if (olderRecords.length === 0) { return null; }
  return (
    <section aria-labelledby="older-daily-heading" className="wg-card flex flex-col gap-3 p-5">
      <h2 id="older-daily-heading" className="text-xl">Earlier Daily History</h2>
      <ul className="flex flex-col gap-2">
        {olderRecords.map((rec) => (
          <li key={makeDailyRecordKey(rec.dateKey, rec.difficulty)} className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm" style={{ backgroundColor: 'var(--surface-tint)' }}>
            <span className="font-bold">{formatBritishDate(rec.dateKey, true)} · {getDifficultySpec(rec.difficulty).label}</span>
            {rec.activeSave && rec.activeSave.attempt.status !== 'finished' ? (
              <button type="button" onClick={() => { onContinue(rec.dateKey, rec.difficulty); }} className="wg-btn-primary px-3 text-xs">Continue</button>
            ) : (
              <span className="wg-tabular text-xs" style={{ color: 'var(--text-muted)' }}>{formatResultLine('First', rec.firstResult)}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CalendarHeader({ streak }: { readonly streak: number }): ReactElement {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl">Daily Challenge</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Today and the previous 30 local calendar days. Catch-up games do not change your streak.</p>
      </div>
      <div className="wg-card px-4 py-2.5 text-sm font-bold">
        Current streak: <span className="wg-tabular">{streak}</span> {streak === 1 ? 'day' : 'days'}
      </div>
    </div>
  );
}

export function DailyCalendarPage({ onOpenGame }: DailyCalendarPageProps): ReactElement {
  const { todayDateKey, dailyRecords, creditedDates, openDailyChallenge, generationError } = useGameStore();
  const windowDates = listDailyCalendarWindow(todayDateKey);
  const [selectedDate, setSelectedDate] = useState<string>(todayDateKey);
  const activeDate = windowDates.includes(selectedDate) ? selectedDate : todayDateKey;
  const themeId = resolveDailyThemeId(activeDate, getDailyThemeOrder());
  const themeName = getThemeById(themeId)?.name ?? themeId;
  const streak = computeDailyStreak(creditedDates, todayDateKey);
  const olderRecords = Object.values(dailyRecords).filter((rec) => classifyDailyDate(rec.dateKey, todayDateKey) === 'expired');
  const launch = (dateKey: string, diff: DifficultyId, forceReplay: boolean): void => {
    void openDailyChallenge(dateKey, diff, forceReplay).then((ok) => { if (ok) { onOpenGame(); } });
  };
  return (
    <div className="flex flex-col gap-6">
      <CalendarHeader streak={streak} />
      {generationError && <p role="alert" className="rounded-xl p-3 text-sm font-bold" style={{ color: 'var(--danger)', backgroundColor: 'var(--surface-tint)' }}>{generationError}</p>}
      <SelectedDayPanel activeDate={activeDate} todayDateKey={todayDateKey} themeName={themeName} dailyRecords={dailyRecords} onLaunch={launch} />
      <CalendarGridSection windowDates={windowDates} todayDateKey={todayDateKey} activeDate={activeDate} dailyRecords={dailyRecords} onSelectDate={setSelectedDate} />
      <OlderRecordsSection olderRecords={olderRecords} onContinue={(d, diff) => { launch(d, diff, false); }} />
    </div>
  );
}
