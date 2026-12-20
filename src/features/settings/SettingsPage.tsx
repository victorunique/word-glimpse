import { useEffect, useState, type ReactElement } from 'react';
import { pwaController, type OfflineStatus } from '../../adapters/pwa';
import { useGameStore } from '../../app/store/game-store';
import { usePreferencesStore } from '../../app/store/preferences-store';
import type { TextSizePreference } from '../../domain/preferences/preferences';
import { BackupRestorePanel } from './BackupRestorePanel';

const TEXT_SIZES: readonly { id: TextSizePreference; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
  { id: 'extra-large', label: 'Extra Large' },
];

interface ChoiceGroupProps<T extends string> {
  readonly legend: string;
  readonly options: readonly { id: T; label: string }[];
  readonly selected: T;
  readonly onSelect: (id: T) => void;
}

function ChoiceGroup<T extends string>({ legend, options, selected, onSelect }: ChoiceGroupProps<T>): ReactElement {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={selected === opt.id}
            onClick={() => { onSelect(opt.id); }}
            className="wg-btn-secondary px-4 text-sm"
            style={
              selected === opt.id
                ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)', borderColor: 'var(--action-shadow)' }
                : undefined
            }
          >
            {opt.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (next: boolean) => void;
}): ReactElement {
  return (
    <label className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3 py-1.5" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <span className="font-bold">{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => { onChange(e.target.checked); }} className="h-5 w-5 accent-[#5B4BFF]" />
    </label>
  );
}

function offlineCopy(status: OfflineStatus): string {
  if (status === 'ready') { return 'Offline ready - all built-in puzzles and fonts are cached.'; }
  if (status === 'updateAvailable') { return 'Update ready - save or finish your game, then apply.'; }
  if (status === 'incomplete') { return 'Offline setup incomplete.'; }
  if (status === 'preparing') { return 'Preparing offline files...'; }
  return 'Offline caching is not supported in this browser.';
}

function OfflineStatusCard(): ReactElement {
  const [status, setStatus] = useState<OfflineStatus>(() => pwaController.getStatus());
  useEffect(() => pwaController.subscribe(setStatus), []);
  return (
    <section aria-labelledby="offline-heading" className="wg-card flex flex-col gap-3 p-5">
      <h2 id="offline-heading" className="text-xl">Offline Readiness</h2>
      <p className="text-sm font-bold" style={{ color: status === 'ready' ? 'var(--accent-teal-ink)' : 'var(--text-muted)' }}>
        {offlineCopy(status)}
      </p>
      <div className="flex flex-wrap gap-2">
        {status === 'incomplete' && (
          <button type="button" onClick={() => { void pwaController.retryPrecache(); }} className="wg-btn-secondary px-4 text-xs">Retry</button>
        )}
        {status === 'updateAvailable' && (
          <button type="button" onClick={() => { pwaController.applyUpdate(); }} className="wg-btn-primary px-4 text-xs">Apply Update</button>
        )}
      </div>
    </section>
  );
}

export function SettingsPage({ onOpenHelp }: { readonly onOpenHelp?: () => void }): ReactElement {
  const { preferences, setTextSize, setColourAssist, setReducedMotion, setSound } =
    usePreferencesStore();
  const reopenOnboarding = useGameStore((s) => s.reopenOnboarding);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl">Settings</h1>
      <section className="wg-card flex flex-col gap-4 p-5">
        <ChoiceGroup legend="Text Size" options={TEXT_SIZES} selected={preferences.textSize} onSelect={setTextSize} />
        <div className="flex flex-col gap-2 pt-2">
          <ToggleRow label="Colour Assist (distinct line styles)" checked={preferences.colourAssist} onChange={setColourAssist} />
          <ToggleRow label="Reduced Motion" checked={preferences.reducedMotion} onChange={setReducedMotion} />
          <ToggleRow label="Sound Effects" checked={preferences.sound} onChange={setSound} />
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button type="button" onClick={reopenOnboarding} className="wg-btn-secondary px-4 text-sm">How to Play</button>
          {onOpenHelp && (
            <button type="button" onClick={onOpenHelp} className="wg-btn-secondary px-4 text-sm">Help &amp; FAQ</button>
          )}
        </div>
      </section>
      <OfflineStatusCard />
      <BackupRestorePanel />
    </div>
  );
}
