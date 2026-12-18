import { useState, type ReactElement } from 'react';
import type { GameMode, HintKind } from '../../domain/game/attempt';
import { getHintQuota } from '../../domain/game/hints';
import type { TargetWord } from '../../domain/generator/types';

interface HintMenuProps {
  readonly open: boolean;
  readonly mode: GameMode;
  readonly hintsUsed: number;
  readonly unfoundTargets: readonly TargetWord[];
  readonly onRequestHint: (kind: HintKind, targetGridForm?: string) => void;
  readonly onClose: () => void;
}

interface TargetedPickerProps {
  readonly targets: readonly TargetWord[];
  readonly selected: string;
  readonly onSelect: (form: string) => void;
  readonly onConfirm: () => void;
}

function TargetedPicker({ targets, selected, onSelect, onConfirm }: TargetedPickerProps): ReactElement {
  return (
    <div className="flex flex-col gap-2 rounded-xl p-3" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <label className="text-xs font-bold" htmlFor="target-hint-select">Choose an unfound word</label>
      <select id="target-hint-select" value={selected} onChange={(e) => { onSelect(e.target.value); }} className="rounded-lg border px-2 py-2 text-sm" style={{ backgroundColor: 'var(--surface-card)', borderColor: 'var(--control-border)' }}>
        {targets.map((t) => (<option key={t.gridForm} value={t.gridForm}>{t.display}</option>))}
      </select>
      <button type="button" onClick={onConfirm} className="wg-btn-primary px-4 text-sm">Reveal starting letter</button>
    </div>
  );
}

function HintActions({ unfoundTargets, activeTarget, onSelectTarget, onRequestHint, onClose }: {
  readonly unfoundTargets: readonly TargetWord[];
  readonly activeTarget: string;
  readonly onSelectTarget: (form: string) => void;
  readonly onRequestHint: (kind: HintKind, targetGridForm?: string) => void;
  readonly onClose: () => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => { onRequestHint('random'); onClose(); }} className="wg-btn-secondary px-4 text-left text-sm">Random Hint (reveal one letter)</button>
      <button type="button" onClick={() => { onRequestHint('first-letter'); onClose(); }} className="wg-btn-secondary px-4 text-left text-sm">First Letter (reveal a random word start)</button>
      {unfoundTargets.length > 0 && (
        <TargetedPicker targets={unfoundTargets} selected={activeTarget} onSelect={onSelectTarget} onConfirm={() => { onRequestHint('targeted', activeTarget); onClose(); }} />
      )}
    </div>
  );
}

export function HintMenu({ open, mode, hintsUsed, unfoundTargets, onRequestHint, onClose }: HintMenuProps): ReactElement | null {
  const [targetForm, setTargetForm] = useState<string>('');
  if (!open) { return null; }
  const quota = getHintQuota(mode);
  const exhausted = quota !== null && hintsUsed >= quota;
  const activeTarget = targetForm || (unfoundTargets[0]?.gridForm ?? '');

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="hint-menu-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="wg-card flex w-full max-w-md flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <h2 id="hint-menu-title" className="text-2xl">Hints</h2>
          {quota !== null && <span className="wg-tabular text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{Math.max(0, quota - hintsUsed)} / {quota} left</span>}
        </div>
        {exhausted ? <p className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>No hints left.</p> : <HintActions unfoundTargets={unfoundTargets} activeTarget={activeTarget} onSelectTarget={setTargetForm} onRequestHint={onRequestHint} onClose={onClose} />}
        <button type="button" onClick={onClose} className="wg-btn-secondary mt-1 px-4 text-sm">Close</button>
      </div>
    </div>
  );
}
