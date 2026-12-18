import { useEffect, type ReactElement } from 'react';

interface OnboardingModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

const GUIDE_ITEMS: readonly string[] = [
  'Select every target word from its first letter to its last letter.',
  'Drag across the grid, tap the first and last letters, or use Arrow keys with Enter.',
  'On narrow screens, switch between Move and Select to pan large Expert boards.',
  'All progress stays on your device and works offline with no account needed.',
];

function useEscapeClose(open: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!open) { return undefined; }
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);
}

export function OnboardingModal({ open, onClose }: OnboardingModalProps): ReactElement | null {
  useEscapeClose(open, onClose);
  if (!open) { return null; }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="onboarding-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="wg-card flex w-full max-w-md flex-col gap-4 p-6">
        <h2 id="onboarding-title" className="text-2xl">How to Play WordGlimpse</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          {GUIDE_ITEMS.map((item) => (<li key={item}>{item}</li>))}
        </ul>
        <div className="flex justify-end pt-2">
          <button type="button" onClick={onClose} className="wg-btn-primary px-5 text-sm">Start Playing</button>
        </div>
      </div>
    </div>
  );
}
