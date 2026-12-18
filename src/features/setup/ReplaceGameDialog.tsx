import { useEffect, useRef, type ReactElement } from 'react';

interface ReplaceGameDialogProps {
  readonly open: boolean;
  readonly currentSummary: string;
  readonly onKeepPlaying: () => void;
  readonly onConfirmReplace: () => void;
}

function useDialogFocus(open: boolean, ref: React.RefObject<HTMLButtonElement | null>, onCancel: () => void): void {
  useEffect(() => {
    if (!open) { return undefined; }
    ref.current?.focus();
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { onCancel(); } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  }, [open, ref, onCancel]);
}

export function ReplaceGameDialog({ open, currentSummary, onKeepPlaying, onConfirmReplace }: ReplaceGameDialogProps): ReactElement | null {
  const safeButtonRef = useRef<HTMLButtonElement | null>(null);
  useDialogFocus(open, safeButtonRef, onKeepPlaying);
  if (!open) { return null; }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="replace-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="wg-card flex w-full max-w-md flex-col gap-4 p-6">
        <h2 id="replace-title" className="text-2xl">Replace your unfinished game?</h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Starting a new puzzle will replace your current progress in {currentSummary}.
        </p>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button ref={safeButtonRef} type="button" onClick={onKeepPlaying} className="wg-btn-secondary px-4 text-sm">Keep playing</button>
          <button type="button" onClick={onConfirmReplace} className="wg-btn-primary px-4 text-sm">Start new game</button>
        </div>
      </div>
    </div>
  );
}
