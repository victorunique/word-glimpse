import { useState, type ReactElement } from 'react';
import { getDailyThemeOrder, getThemeById } from '../../app/content-catalog';
import { useGameStore } from '../../app/store/game-store';
import { resolveThemeArtwork, type ThemeArtworkSpec } from '../../app/theme-artwork';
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
          ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)', borderColor: 'var(--action-shadow)' }
          : { backgroundColor: 'var(--surface-card)', color: 'var(--text-primary)', borderColor: 'var(--control-border)' };
        return (
          <button key={diff} type="button" aria-pressed={active} onClick={() => { onSelect(diff); }} className="min-h-[36px] rounded-full border px-3 py-1 text-xs font-bold transition-colors" style={style}>
            {getDifficultySpec(diff).label}
          </button>
        );
      })}
    </div>
  );
}

function DailyHeroArtwork({ artwork }: { readonly artwork: ThemeArtworkSpec }): ReactElement {
  return (
    <div className="relative min-h-[190px] md:min-h-[250px]" style={{ backgroundColor: artwork.badgeBg }}>
      <img src={artwork.src} alt="" aria-hidden="true" data-testid="daily-hero-artwork" className="h-full w-full object-cover" />
    </div>
  );
}

function DailyHeroMeta({ dateKey, streak, category }: { readonly dateKey: string; readonly streak: number; readonly category: string | undefined }): ReactElement {
  const artwork = resolveThemeArtwork(category);
  return (
    <p className="wg-badge w-fit px-3.5 py-1 text-xs uppercase tracking-wider" style={{ backgroundColor: artwork.badgeBg, color: artwork.badgeFg }}>
      Daily Challenge · {formatBritishDate(dateKey)} · Streak {streak} {streak === 1 ? 'day' : 'days'}
    </p>
  );
}

function resolveDailyAction(rec: ReturnType<typeof useGameStore.getState>['dailyRecords'][string] | undefined): {
  readonly label: string;
  readonly forceReplay: boolean;
} {
  const hasActive = Boolean(rec?.activeSave && rec.activeSave.attempt.status !== 'finished');
  if (hasActive) { return { label: 'Continue', forceReplay: false }; }
  return rec?.firstResult ? { label: 'Play Again', forceReplay: true } : { label: 'Play', forceReplay: false };
}

function DailyHeroCard({ onOpenGame, onOpenDaily }: { readonly onOpenGame: () => void; readonly onOpenDaily: () => void }): ReactElement {
  const { todayDateKey, dailyRecords, creditedDates, openDailyChallenge } = useGameStore();
  const [selectedDiff, setSelectedDiff] = useState<DifficultyId>('medium');
  const theme = getThemeById(resolveDailyThemeId(todayDateKey, getDailyThemeOrder()));
  const themeName = theme?.name ?? 'Daily';
  const artwork = resolveThemeArtwork(theme?.category);
  const action = resolveDailyAction(dailyRecords[makeDailyRecordKey(todayDateKey, selectedDiff)]);
  const streak = computeDailyStreak(creditedDates, todayDateKey);
  const launch = (): void => { void openDailyChallenge(todayDateKey, selectedDiff, action.forceReplay).then((ok) => { if (ok) { onOpenGame(); } }); };
  return (
    <section aria-labelledby="daily-heading" className="wg-card overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr]">
        <div className="flex flex-col justify-between gap-5 p-6 sm:p-8">
          <div className="flex flex-col gap-3">
            <DailyHeroMeta dateKey={todayDateKey} streak={streak} category={theme?.category} />
            <h1 id="daily-heading" className="text-4xl sm:text-5xl">{themeName}</h1>
            <DailyDifficultyPicker selected={selectedDiff} onSelect={setSelectedDiff} />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={launch} className="wg-btn-primary px-6 text-base">{action.label} {themeName} ({getDifficultySpec(selectedDiff).label})</button>
            <button type="button" onClick={onOpenDaily} className="wg-btn-secondary px-4 text-sm">Previous Days</button>
          </div>
        </div>
        <DailyHeroArtwork artwork={artwork} />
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
  const pct = Math.round((attempt.foundWords.length / Math.max(1, snapshot.targets.length)) * 100);
  return (
    <section aria-label="Continue Playing" className="wg-card flex flex-wrap items-center justify-between gap-4 p-5" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--action-bg)' }}>Continue Playing · {modeLabel}</p>
        <h2 className="text-2xl">{themeLabel} · {diff}</h2>
        <div className="flex items-center gap-3">
          <div className="h-2.5 max-w-[200px] flex-1 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full" style={{ width: `${String(pct)}%`, backgroundColor: 'var(--action-bg)' }} />
          </div>
          <p className="wg-tabular text-xs font-bold" style={{ color: 'var(--text-muted)' }}>{attempt.foundWords.length} of {snapshot.targets.length} words found</p>
        </div>
      </div>
      <button type="button" onClick={() => { if (resumeNormalGame()) { onContinue(); } }} className="wg-btn-primary px-5 text-sm">Continue Playing</button>
    </section>
  );
}

function ModeCardHeader({ badge, bg, fg, title, copy }: { readonly badge: string; readonly bg: string; readonly fg: string; readonly title: string; readonly copy: string }): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="wg-badge w-fit px-2.5 py-0.5 text-xs" style={{ backgroundColor: bg, color: fg }}>{badge}</span>
      <h3 className="text-xl">{title}</h3>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{copy}</p>
    </div>
  );
}

function TimeTrialCard({ onStartMode }: { readonly onStartMode: (mode: GameMode, limitMs?: number) => void }): ReactElement {
  const [countdownMs, setCountdownMs] = useState<number>(120_000);
  return (
    <article className="wg-card flex flex-col justify-between gap-4 border-t-4 p-5" style={{ borderTopColor: 'var(--accent-coral)' }}>
      <div className="flex flex-col gap-2">
        <span className="wg-badge w-fit px-2.5 py-0.5 text-xs" style={{ backgroundColor: 'var(--surface-coral)', color: 'var(--danger)' }}>Speed Run</span>
        <h3 className="text-xl">Time Trial</h3>
        <div className="flex gap-1.5">
          {COUNTDOWN_PRESETS.map((ms) => (
            <button key={ms} type="button" aria-pressed={countdownMs === ms} onClick={() => { setCountdownMs(ms); }} className="rounded-full border px-2.5 py-1 text-xs font-bold" style={countdownMs === ms ? { backgroundColor: 'var(--surface-coral)', borderColor: 'var(--accent-coral)', color: 'var(--danger)' } : { borderColor: 'var(--control-border)' }}>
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
    <section aria-labelledby="quick-play-heading" className="flex flex-col gap-3.5">
      <h2 id="quick-play-heading" className="text-2xl">Quick Play ({diffLabel})</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <article className="wg-card flex flex-col justify-between gap-4 border-t-4 p-5" style={{ borderTopColor: 'var(--action-bg)' }}>
          <ModeCardHeader badge="Most Popular" bg="var(--surface-tint)" fg="var(--action-bg)" title="Classic" copy="Timed play with 3 hints and personal bests." />
          <button type="button" onClick={() => { onStartMode('classic'); }} className="wg-btn-primary w-full px-4 text-sm">Quick Play · Classic</button>
        </article>
        <article className="wg-card flex flex-col justify-between gap-4 border-t-4 p-5" style={{ borderTopColor: 'var(--accent-teal)' }}>
          <ModeCardHeader badge="Relaxed" bg="var(--surface-teal)" fg="var(--accent-teal-ink)" title="Zen" copy="No timer, no score, and unlimited hints." />
          <button type="button" onClick={() => { onStartMode('zen'); }} className="wg-btn-secondary w-full px-4 text-sm">Quick Play · Zen</button>
        </article>
        <TimeTrialCard onStartMode={onStartMode} />
      </div>
      <div className="flex flex-wrap gap-2.5 pt-1">
        <button type="button" onClick={onOpenSetup} className="wg-btn-secondary px-4 text-sm">Browse Themes</button>
        <button type="button" onClick={onOpenLists} className="wg-btn-secondary px-4 text-sm">My Word Lists</button>
        <button type="button" onClick={onOpenVocab} className="wg-btn-secondary px-4 text-sm">My Vocabulary</button>
        <button type="button" onClick={onOpenSettings} className="wg-btn-secondary px-4 text-sm">Text Size &amp; Sound</button>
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
