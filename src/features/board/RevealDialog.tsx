import { useEffect, useRef, type ReactElement } from 'react';
import type { DailyDateClassification } from '../../domain/daily/calendar-date';
import type { GameMode } from '../../domain/game/attempt';

interface RevealDialogProps {
  readonly open: boolean;
  readonly mode: GameMode;
  readonly dailyClassification?: DailyDateClassification | null;
  readonly onKeepPlaying: () => void;
  readonly onConfirmReveal: () => void;
}

function impactCopy(mode: GameMode, dailyClassification?: DailyDateClassification | null): string {
  if (mode === 'zen') {
    return 'Remaining words will be marked as revealed.';
  }
  if (mode === 'daily') {
    if (dailyClassification === 'today') {
      return "This counts towards today's streak, but won't set a personal best.";
    }
    return "This won't change your streak or personal best.";
  }
  return "Remaining words will be marked as revealed and won't set a personal best.";
}

export function RevealDialog({
  open,
  mode,
  dailyClassification = null,
  onKeepPlaying,
  onConfirmReveal,
}: RevealDialogProps): ReactElement | null {
  const safeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) { return undefined; }
    safeRef.current?.focus();
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { onKeepPlaying(); } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  }, [open, onKeepPlaying]);

  if (!open) { return null; }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="reveal-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="wg-card flex w-full max-w-md flex-col gap-4 p-6">
        <h2 id="reveal-title" className="text-2xl">Reveal the remaining words?</h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{impactCopy(mode, dailyClassification)}</p>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button ref={safeRef} type="button" onClick={onKeepPlaying} className="wg-btn-secondary px-4 text-sm">Keep playing</button>
          <button type="button" onClick={onConfirmReveal} className="wg-btn-primary px-4 text-sm">Reveal answers</button>
        </div>
      </div>
    </div>
  );
}
