import { useState, type ReactElement } from 'react';
import irelandArtworkUrl from '../../assets/illustrations/botanical-ireland.svg';
import { getDailyThemeOrder, getThemeById } from '../../app/content-catalog';
import { useGameStore } from '../../app/store/game-store';
import { DIFFICULTY_ORDER, getDifficultySpec, type DifficultyId } from '../../domain/content/difficulty';
import { formatBritishDate } from '../../domain/daily/calendar-date';
import { computeDailyStreak, makeDailyRecordKey } from '../../domain/daily/daily-record';
import { resolveDailyThemeId } from '../../domain/daily/schedule';
import type { GameMode } from '../../domain/game/attempt';

interface HomePageProps {
  readonly onOpenGame: () => void;
  readonly onOpenDaily: () => void;
  readonly onOpenSetup: () => void;
  readonly onOpenLists: () => void;
  readonly onOpenVocab: () => void;
  readonly onOpenSettings: () => void;
}

const COUNTDOWN_PRESETS: readonly number[] = [60_000, 120_000, 180_000];

function DailyDifficultyPicker({
  selected, onSelect,
}: {
  readonly selected: DifficultyId;
  readonly onSelect: (d: DifficultyId) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Daily difficulty">
      {DIFFICULTY_ORDER.map((diff) => {
        const active = selected === diff;
        const style = active
          ? { backgroundColor: 'var(--surface-tint)', borderColor: 'var(--action-bg)' }
          : { borderColor: 'var(--control-border)' };
        return (
          <button key={diff} type="button" aria-pressed={active} onClick={() => { onSelect(diff); }} className="min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-bold" style={style}>
            {getDifficultySpec(diff).label}
          </button>
        );
      })}
    </div>
  );
}

function DailyHeroArtwork(): ReactElement {
  return (
    <div className="relative min-h-[160px]" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <img src={irelandArtworkUrl} alt="" aria-hidden="true" className="h-full w-full object-cover" />
    </div>
  );
}

function DailyHeroCard({ onOpenGame, onOpenDaily }: { readonly onOpenGame: () => void; readonly onOpenDaily: () => void }): ReactElement {
  const { todayDateKey, dailyRecords, creditedDates, openDailyChallenge } = useGameStore();
  const [selectedDiff, setSelectedDiff] = useState<DifficultyId>('medium');
  const themeName = getThemeById(resolveDailyThemeId(todayDateKey, getDailyThemeOrder()))?.name ?? 'Daily';
  const rec = dailyRecords[makeDailyRecordKey(todayDateKey, selectedDiff)];
  const hasActive = Boolean(rec?.activeSave && rec.activeSave.attempt.status !== 'finished');
  const actionLabel = hasActive ? 'Continue' : rec?.firstResult ? 'Play Again' : 'Play';
  const streak = computeDailyStreak(creditedDates, todayDateKey);
  const launch = (): void => { void openDailyChallenge(todayDateKey, selectedDiff, !hasActive && Boolean(rec?.firstResult)).then((ok) => { if (ok) { onOpenGame(); } }); };
  return (
    <section aria-labelledby="daily-heading" className="wg-card overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col justify-between gap-4 p-5 sm:p-7">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Daily Challenge · {formatBritishDate(todayDateKey)} · Streak {streak} {streak === 1 ? 'day' : 'days'}</p>
            <h1 id="daily-heading" className="text-4xl sm:text-5xl">{themeName}</h1>
            <DailyDifficultyPicker selected={selectedDiff} onSelect={setSelectedDiff} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={launch} className="wg-btn-primary px-6 text-base">{actionLabel} {themeName} ({getDifficultySpec(selectedDiff).label})</button>
            <button type="button" onClick={onOpenDaily} className="wg-btn-secondary px-4 text-sm">Previous Days</button>
          </div>
        </div>
        <DailyHeroArtwork />
      </div>
    </section>
  );
}

function ContinueBanner({ onContinue }: { readonly onContinue: () => void }): ReactElement | null {
  const normalSave = useGameStore((s) => s.normalSave);
  const resumeNormalGame = useGameStore((s) => s.resumeNormalGame);
  if (!normalSave || normalSave.attempt.status === 'finished') { return null; }
  const { snapshot, attempt, themeLabel } = normalSave;
  const diff = getDifficultySpec(snapshot.spec.difficulty).label;
  const modeLabel = attempt.mode.charAt(0).toUpperCase() + attempt.mode.slice(1);
  return (
    <section aria-label="Continue Playing" className="wg-card flex flex-wrap items-center justify-between gap-4 p-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Continue Playing · {modeLabel}</p>
        <h2 className="mt-1 text-2xl">{themeLabel} · {diff}</h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{attempt.foundWords.length} of {snapshot.targets.length} words found</p>
      </div>
      <button type="button" onClick={() => { if (resumeNormalGame()) { onContinue(); } }} className="wg-btn-primary px-5 text-sm">Continue Playing</button>
    </section>
  );
}

function TimeTrialCard({ onStartMode }: { readonly onStartMode: (mode: GameMode, limitMs?: number) => void }): ReactElement {
  const [countdownMs, setCountdownMs] = useState<number>(120_000);
  return (
    <article className="wg-card flex flex-col justify-between gap-3 p-5">
      <div>
        <h3 className="text-xl">Time Trial</h3>
        <div className="mt-2 flex gap-1.5">
          {COUNTDOWN_PRESETS.map((ms) => (
            <button key={ms} type="button" aria-pressed={countdownMs === ms} onClick={() => { setCountdownMs(ms); }} className="rounded-lg border px-2 py-1 text-xs font-bold" style={countdownMs === ms ? { backgroundColor: 'var(--surface-tint)', borderColor: 'var(--action-bg)' } : { borderColor: 'var(--control-border)' }}>
              {ms / 1000}s
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => { onStartMode('stopwatch'); }} className="wg-btn-secondary flex-1 px-2 text-xs">Stopwatch</button>
        <button type="button" onClick={() => { onStartMode('countdown', countdownMs); }} className="wg-btn-secondary flex-1 px-2 text-xs">Countdown</button>
      </div>
    </article>
  );
}

interface QuickPlayGridProps {
  readonly lastDiff: DifficultyId;
  readonly onStartMode: (mode: GameMode, limitMs?: number) => void;
  readonly onOpenSetup: () => void;
  readonly onOpenLists: () => void;
  readonly onOpenVocab: () => void;
  readonly onOpenSettings: () => void;
}

function QuickPlayGrid({ lastDiff, onStartMode, onOpenSetup, onOpenLists, onOpenVocab, onOpenSettings }: QuickPlayGridProps): ReactElement {
  const diffLabel = getDifficultySpec(lastDiff).label;
  return (
    <section aria-labelledby="quick-play-heading" className="flex flex-col gap-3">
      <h2 id="quick-play-heading" className="text-2xl">Quick Play ({diffLabel})</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <article className="wg-card flex flex-col justify-between gap-3 p-5">
          <div><h3 className="text-xl">Classic</h3><p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>Timed play with 3 hints and personal bests.</p></div>
          <button type="button" onClick={() => { onStartMode('classic'); }} className="wg-btn-primary w-full px-4 text-sm">Quick Play · Classic</button>
        </article>
        <article className="wg-card flex flex-col justify-between gap-3 p-5">
          <div><h3 className="text-xl">Zen</h3><p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>No timer, no score, and unlimited hints.</p></div>
          <button type="button" onClick={() => { onStartMode('zen'); }} className="wg-btn-secondary w-full px-4 text-sm">Quick Play · Zen</button>
        </article>
        <TimeTrialCard onStartMode={onStartMode} />
      </div>
      <div className="flex flex-wrap gap-3 pt-1">
        <button type="button" onClick={onOpenSetup} className="wg-btn-secondary px-4 text-sm">Browse Themes</button>
        <button type="button" onClick={onOpenLists} className="wg-btn-secondary px-4 text-sm">My Word Lists</button>
        <button type="button" onClick={onOpenVocab} className="wg-btn-secondary px-4 text-sm">My Vocabulary</button>
        <button type="button" onClick={onOpenSettings} className="wg-btn-secondary px-4 text-sm">Appearance &amp; Text Size</button>
      </div>
    </section>
  );
}

export function HomePage({ onOpenGame, onOpenDaily, onOpenSetup, onOpenLists, onOpenVocab, onOpenSettings }: HomePageProps): ReactElement {
  const lastDiff = useGameStore((s) => s.lastNormalDifficulty);
  const requestStartGame = useGameStore((s) => s.requestStartGame);
  const start = (themeIds: readonly string[], mode: GameMode, difficulty = lastDiff, limitMs?: number): void => {
    const req = limitMs !== undefined ? { themeIds, difficulty, mode, limitMs } : { themeIds, difficulty, mode };
    void requestStartGame(req).then((ok) => { if (ok) { onOpenGame(); } });
  };
  return (
    <div className="flex flex-col gap-6">
      <DailyHeroCard onOpenGame={onOpenGame} onOpenDaily={onOpenDaily} />
      <ContinueBanner onContinue={onOpenGame} />
      <QuickPlayGrid lastDiff={lastDiff} onStartMode={(m, limit) => { start([], m, lastDiff, limit); }} onOpenSetup={onOpenSetup} onOpenLists={onOpenLists} onOpenVocab={onOpenVocab} onOpenSettings={onOpenSettings} />
    </div>
  );
}
