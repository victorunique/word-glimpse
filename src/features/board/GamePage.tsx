import { useEffect, useState, type ReactElement } from 'react';
import { isFullscreenSupported, toggleFullscreen } from '../../adapters/fullscreen';
import { useGameStore } from '../../app/store/game-store';
import { getDifficultySpec } from '../../domain/content/difficulty';
import { classifyDailyDate, formatBritishDate } from '../../domain/daily/calendar-date';
import type { GameMode } from '../../domain/game/attempt';
import { formatDuration } from '../../domain/game/format';
import { getHintQuota } from '../../domain/game/hints';
import type { TargetWord } from '../../domain/generator/types';
import { WordCard } from '../learning/WordCard';
import { ResultsView } from '../results/ResultsView';
import { BoardViewport } from './BoardViewport';
import { HintMenu } from './HintMenu';
import { RevealDialog } from './RevealDialog';
import { WordList } from './WordList';

interface GamePageProps {
  readonly onOpenSetup: () => void;
  readonly onOpenDaily: () => void;
  readonly onOpenHome: () => void;
}

interface ToolbarProps {
  readonly themeLabel: string;
  readonly difficultyLabel: string;
  readonly dailyDateKey: string | undefined;
  readonly mode: GameMode;
  readonly elapsedMs: number;
  readonly limitMs: number | undefined;
  readonly hintsUsed: number;
  readonly paused: boolean;
  readonly onOpenHint: () => void;
  readonly onPauseToggle: () => void;
  readonly onOpenReveal: () => void;
  readonly onRestart: () => void;
  readonly onNewGame: () => void;
}

function formatTimerLabel(mode: GameMode, elapsedMs: number, limitMs: number | undefined): string | null {
  if (mode === 'zen') { return null; }
  if (mode === 'countdown' && limitMs !== undefined) {
    return `Left ${formatDuration(Math.max(0, limitMs - elapsedMs))}`;
  }
  return `Time ${formatDuration(elapsedMs)}`;
}

function ToolbarTitle({
  themeLabel, difficultyLabel, dailyDateKey, timerLabel,
}: {
  readonly themeLabel: string;
  readonly difficultyLabel: string;
  readonly dailyDateKey: string | undefined;
  readonly timerLabel: string | null;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1">
      {dailyDateKey && (
        <span className="wg-badge w-fit px-2.5 py-0.5 text-xs uppercase tracking-wider" style={{ backgroundColor: 'var(--surface-warm)', color: 'var(--accent-amber-ink)' }}>
          Daily Challenge · {formatBritishDate(dailyDateKey, true)}
        </span>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-2xl sm:text-3xl">{themeLabel} · {difficultyLabel}</h1>
        {timerLabel && (
          <span className="wg-badge wg-tabular px-3 py-1 text-xs" style={{ backgroundColor: 'var(--surface-tint)', color: 'var(--action-bg)' }}>
            {timerLabel}
          </span>
        )}
      </div>
    </div>
  );
}

function GameToolbar({
  themeLabel, difficultyLabel, dailyDateKey, mode, elapsedMs, limitMs, hintsUsed, paused,
  onOpenHint, onPauseToggle, onOpenReveal, onRestart, onNewGame,
}: ToolbarProps): ReactElement {
  const [canFullscreen] = useState<boolean>(() => isFullscreenSupported());
  const timerLabel = formatTimerLabel(mode, elapsedMs, limitMs);
  const quota = getHintQuota(mode);
  const hintBtnLabel = quota === null ? 'Hint' : `Hint (${String(Math.max(0, quota - hintsUsed))})`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <ToolbarTitle themeLabel={themeLabel} difficultyLabel={difficultyLabel} dailyDateKey={dailyDateKey} timerLabel={timerLabel} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={paused} onClick={onOpenHint} className="wg-btn-accent px-3.5 text-sm">{hintBtnLabel}</button>
        <button type="button" onClick={onPauseToggle} className="wg-btn-secondary px-3 text-sm">{paused ? 'Resume' : 'Pause'}</button>
        <button type="button" disabled={paused} onClick={onOpenReveal} className="wg-btn-secondary px-3 text-sm">Reveal</button>
        <button type="button" onClick={onRestart} className="wg-btn-secondary px-3 text-sm">Restart</button>
        <button type="button" onClick={onNewGame} className="wg-btn-secondary px-3 text-sm">{dailyDateKey ? 'Daily Calendar' : 'New Game'}</button>
        {canFullscreen && <button type="button" onClick={() => { void toggleFullscreen(); }} className="wg-btn-secondary px-3 text-sm">Fullscreen</button>}
      </div>
    </div>
  );
}

function useGameLifecycle(status: string | undefined, tickTimer: () => void, pauseGame: () => void): void {
  useEffect(() => {
    if (status !== 'playing') { return undefined; }
    const id = window.setInterval(tickTimer, 250);
    const onHide = (): void => { if (document.hidden) { pauseGame(); } };
    const onBlur = (): void => { pauseGame(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('blur', onBlur);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('blur', onBlur);
    };
  }, [status, tickTimer, pauseGame]);
}

function EmptyGameFallback({ onOpenSetup }: { readonly onOpenSetup: () => void }): ReactElement {
  return (
    <div className="wg-card flex flex-col items-start gap-4 p-6">
      <h1 className="text-2xl">No active puzzle</h1>
      <button type="button" onClick={onOpenSetup} className="wg-btn-primary px-5 text-sm">Browse Themes</button>
    </div>
  );
}

function resolveDailyContext(mode: GameMode, specDateKey: string | undefined, todayDateKey: string): {
  readonly dailyDateKey: string | undefined;
  readonly dailyClass: ReturnType<typeof classifyDailyDate> | null;
} {
  if (mode !== 'daily' || !specDateKey) { return { dailyDateKey: undefined, dailyClass: null }; }
  return { dailyDateKey: specDateKey, dailyClass: classifyDailyDate(specDateKey, todayDateKey) };
}

export function GamePage({ onOpenSetup, onOpenDaily, onOpenHome }: GamePageProps): ReactElement {
  const s = useGameStore();
  const [hintOpen, setHintOpen] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const [cardWord, setCardWord] = useState<TargetWord | null>(null);
  useGameLifecycle(s.attempt?.status, s.tickTimer, s.pauseGame);
  if (!s.snapshot || !s.attempt) { return <EmptyGameFallback onOpenSetup={onOpenSetup} />; }
  if (s.attempt.status === 'finished') {
    return <ResultsView themeLabel={s.themeLabel} snapshot={s.snapshot} attempt={s.attempt} onPlayAgain={s.restartSameBoard} onNewGame={onOpenSetup} onOpenDaily={onOpenDaily} onHome={onOpenHome} />;
  }
  const paused = s.attempt.status === 'paused';
  const foundSet = new Set(s.attempt.foundWords.map((w) => w.gridForm));
  const unfound = s.snapshot.targets.filter((t) => !foundSet.has(t.gridForm));
  const { dailyDateKey, dailyClass } = resolveDailyContext(s.attempt.mode, s.snapshot.spec.dateKey, s.todayDateKey);
  return (
    <div className="mx-auto flex max-w-[956px] flex-col gap-4">
      <GameToolbar themeLabel={s.themeLabel} difficultyLabel={getDifficultySpec(s.snapshot.spec.difficulty).label} dailyDateKey={dailyDateKey} mode={s.attempt.mode} elapsedMs={s.displayElapsedMs} limitMs={s.attempt.limitMs} hintsUsed={s.attempt.hintsUsed} paused={paused} onOpenHint={() => { setHintOpen(true); }} onPauseToggle={paused ? s.resumeGame : s.pauseGame} onOpenReveal={() => { setRevealOpen(true); }} onRestart={s.restartSameBoard} onNewGame={dailyDateKey ? onOpenDaily : onOpenSetup} />
      {!s.storagePersistent && <p role="note" className="rounded-xl px-3 py-2 text-xs font-bold" style={{ backgroundColor: 'var(--surface-tint)' }}>Temporary mode: changes may be lost when you close this tab.</p>}
      <div role="status" aria-live="polite" className="min-h-[24px] text-sm font-bold" style={{ color: 'var(--action-bg)' }}>{s.statusAnnouncement ?? ''}</div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.58fr_1fr]">
        <BoardViewport grid={s.snapshot.grid} foundWords={s.attempt.foundWords} hintMarkers={s.attempt.hintMarkers} paused={paused} onResume={s.resumeGame} onSubmitPath={s.selectCells} />
        <WordList targets={s.snapshot.targets} foundWords={s.attempt.foundWords} paused={paused} onOpenWordCard={(w) => { s.pauseGame(); setCardWord(w); }} />
      </div>
      <HintMenu open={hintOpen} mode={s.attempt.mode} hintsUsed={s.attempt.hintsUsed} unfoundTargets={unfound} onRequestHint={s.useHint} onClose={() => { setHintOpen(false); }} />
      <RevealDialog open={revealOpen} mode={s.attempt.mode} dailyClassification={dailyClass} onKeepPlaying={() => { setRevealOpen(false); }} onConfirmReveal={() => { setRevealOpen(false); s.revealAnswers(); }} />
      <WordCard word={cardWord} onClose={() => { setCardWord(null); }} />
    </div>
  );
}
