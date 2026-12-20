import { useState, type ReactElement } from 'react';
import { listBuiltinThemes } from '../../app/content-catalog';
import { useGameStore } from '../../app/store/game-store';
import { DIFFICULTIES, DIFFICULTY_ORDER, type DifficultyId } from '../../domain/content/difficulty';
import type { GameMode } from '../../domain/game/attempt';

interface PuzzleSetupPageProps {
  readonly onStarted: () => void;
}

const MODES: readonly { id: GameMode; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'zen', label: 'Zen' },
  { id: 'stopwatch', label: 'Stopwatch' },
  { id: 'countdown', label: 'Countdown' },
];

function ModePicker({ mode, limitMs, onMode, onLimit }: {
  readonly mode: GameMode;
  readonly limitMs: number;
  readonly onMode: (m: GameMode) => void;
  readonly onLimit: (ms: number) => void;
}): ReactElement {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-bold">Mode</legend>
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => { onMode(m.id); }} className="wg-btn-secondary px-3.5 text-sm" style={mode === m.id ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' } : undefined}>
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'countdown' && (
        <div className="flex gap-2 pt-1">
          {[60_000, 120_000, 180_000].map((ms) => (
            <button key={ms} type="button" aria-pressed={limitMs === ms} onClick={() => { onLimit(ms); }} className="wg-btn-secondary px-3 text-xs" style={limitMs === ms ? { backgroundColor: 'var(--surface-tint)' } : undefined}>
              {ms / 1000} seconds
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}

function DifficultyPicker({ selected, onSelect }: { readonly selected: DifficultyId; readonly onSelect: (id: DifficultyId) => void }): ReactElement {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-bold">Difficulty</legend>
      <div className="flex flex-wrap gap-2">
        {DIFFICULTY_ORDER.map((id) => {
          const spec = DIFFICULTIES[id];
          const active = selected === id;
          return (
            <button key={id} type="button" aria-pressed={active} onClick={() => { onSelect(id); }} className="wg-btn-secondary px-3.5 text-sm" style={active ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' } : undefined}>
              {spec.label} ({spec.gridSize}×{spec.gridSize})
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function ThemeOption({ name, category, count, active, onClick }: { readonly name: string; readonly category: string; readonly count: number; readonly active: boolean; readonly onClick: () => void }): ReactElement {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="wg-btn-secondary flex items-center justify-between gap-2 px-4 py-2 text-left text-sm" style={active ? { backgroundColor: 'var(--surface-tint)', borderColor: 'var(--action-bg)' } : undefined}>
      <span className="flex flex-col">
        <span>{name}</span>
        <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>{category}</span>
      </span>
      <span className="wg-badge shrink-0 px-2 py-0.5 text-xs" style={{ backgroundColor: 'var(--surface-warm)', color: 'var(--accent-amber-ink)' }}>{count}</span>
    </button>
  );
}

function ThemeGrid({ selectedIds, onToggle, onSelectRandom }: { readonly selectedIds: readonly string[]; readonly onToggle: (id: string) => void; readonly onSelectRandom: () => void }): ReactElement {
  const themes = listBuiltinThemes();
  const isRandom = selectedIds.length === 0;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-bold">Themes ({themes.length} built-in · select one, mix several, or Random)</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
        <button type="button" aria-pressed={isRandom} onClick={onSelectRandom} className="wg-btn-secondary px-4 text-left text-sm" style={isRandom ? { backgroundColor: 'var(--surface-tint)' } : undefined}>
          Random Theme
        </button>
        {themes.map((t) => (
          <ThemeOption key={t.themeId} name={t.name} category={t.category} count={t.lexemeIds.length} active={selectedIds.includes(t.themeId)} onClick={() => { onToggle(t.themeId); }} />
        ))}
      </div>
    </fieldset>
  );
}

export function PuzzleSetupPage({ onStarted }: PuzzleSetupPageProps): ReactElement {
  const { lastNormalDifficulty, generating, generationError, requestStartGame } = useGameStore();
  const [mode, setMode] = useState<GameMode>('classic');
  const [limitMs, setLimitMs] = useState<number>(120_000);
  const [difficulty, setDifficulty] = useState<DifficultyId>(lastNormalDifficulty);
  const [selectedThemes, setSelectedThemes] = useState<string[]>(['ireland']);
  const toggleTheme = (id: string): void => { setSelectedThemes((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); };
  const start = (): void => {
    const req = mode === 'countdown' ? { themeIds: selectedThemes, difficulty, mode, limitMs } : { themeIds: selectedThemes, difficulty, mode };
    void requestStartGame(req).then((ok) => { if (ok) { onStarted(); } });
  };
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">Browse Themes</h1>
      <section className="wg-card flex flex-col gap-5 p-5">
        <ModePicker mode={mode} limitMs={limitMs} onMode={setMode} onLimit={setLimitMs} />
        <DifficultyPicker selected={difficulty} onSelect={setDifficulty} />
        <ThemeGrid selectedIds={selectedThemes} onToggle={toggleTheme} onSelectRandom={() => { setSelectedThemes([]); }} />
        {generationError && <p role="alert" className="text-sm font-bold" style={{ color: 'var(--danger)' }}>{generationError}</p>}
        <button type="button" disabled={generating} onClick={start} className="wg-btn-primary w-fit px-6 text-base">
          {generating ? 'Preparing your puzzle...' : 'Start Classic Puzzle'}
        </button>
      </section>
    </div>
  );
}
