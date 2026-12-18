import { useState, type ReactElement } from 'react';
import { findBuiltinLexemeByGridForm } from '../../app/content-catalog';
import { useGameStore } from '../../app/store/game-store';
import { DIFFICULTY_ORDER, getDifficultySpec, type DifficultyId } from '../../domain/content/difficulty';
import type { Lexeme } from '../../domain/content/validator';
import { filterEligibleEntries, selectCustomRoster } from '../../domain/custom-lists/preview';
import type { CustomWordEntry, CustomWordList } from '../../domain/custom-lists/types';
import type { GameMode } from '../../domain/game/attempt';

interface CustomPlayModalProps {
  readonly list: CustomWordList | null;
  readonly onClose: () => void;
  readonly onStarted: () => void;
}

function entryToLexeme(entry: CustomWordEntry, listId: string): Lexeme {
  const builtin = findBuiltinLexemeByGridForm(entry.gridForm);
  const fallbackDef = builtin ? builtin.definition : '';
  const fallbackEx = builtin ? builtin.example : '';
  return {
    lexemeId: `custom:${listId}:${entry.gridForm.toLowerCase()}`,
    display: entry.display,
    gridForm: entry.gridForm,
    partOfSpeech: builtin ? builtin.partOfSpeech : 'noun',
    ipaGB: builtin ? builtin.ipaGB : '',
    definition: entry.definition || fallbackDef,
    example: entry.example || fallbackEx,
    sourceRef: 'user-custom-list',
  };
}

function ManualRosterPicker({
  eligible, selectedIds, maxTargets, onToggle,
}: {
  readonly eligible: readonly CustomWordEntry[];
  readonly selectedIds: readonly string[];
  readonly maxTargets: number;
  readonly onToggle: (id: string) => void;
}): ReactElement {
  return (
    <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-xl p-2" style={{ backgroundColor: 'var(--surface-tint)' }}>
      {eligible.map((entry) => {
        const checked = selectedIds.includes(entry.entryId);
        const style = checked
          ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)', borderColor: 'var(--action-bg)' }
          : { borderColor: 'var(--control-border)' };
        return (
          <button key={entry.entryId} type="button" disabled={!checked && selectedIds.length >= maxTargets} aria-pressed={checked} onClick={() => { onToggle(entry.entryId); }} className="rounded-lg border px-2.5 py-1 text-xs font-bold" style={style}>
            {entry.display}
          </button>
        );
      })}
    </div>
  );
}

function CustomModeControls({
  difficulty, mode, onDiff, onMode,
}: {
  readonly difficulty: DifficultyId;
  readonly mode: GameMode;
  readonly onDiff: (d: DifficultyId) => void;
  readonly onMode: (m: GameMode) => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {DIFFICULTY_ORDER.map((d) => (
          <button key={d} type="button" aria-pressed={difficulty === d} onClick={() => { onDiff(d); }} className="rounded-lg border px-2.5 py-1 text-xs font-bold" style={difficulty === d ? { backgroundColor: 'var(--surface-tint)', borderColor: 'var(--action-bg)' } : { borderColor: 'var(--control-border)' }}>
            {getDifficultySpec(d).label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        {(['classic', 'zen'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { onMode(m); }} className="rounded-lg border px-3 py-1 text-xs font-bold" style={mode === m ? { backgroundColor: 'var(--surface-tint)', borderColor: 'var(--action-bg)' } : { borderColor: 'var(--control-border)' }}>
            {m === 'classic' ? 'Classic' : 'Zen'}
          </button>
        ))}
      </div>
    </div>
  );
}

function RosterSelectorSection({
  eligible, maxTargets, pickMode, manualIds, onPickMode, onToggle,
}: {
  readonly eligible: readonly CustomWordEntry[];
  readonly maxTargets: number;
  readonly pickMode: 'random' | 'manual';
  readonly manualIds: readonly string[];
  readonly onPickMode: (m: 'random' | 'manual') => void;
  readonly onToggle: (id: string) => void;
}): ReactElement {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button type="button" aria-pressed={pickMode === 'random'} onClick={() => { onPickMode('random'); }} className="wg-btn-secondary px-3 text-xs">Random Draw ({maxTargets})</button>
        <button type="button" aria-pressed={pickMode === 'manual'} onClick={() => { onPickMode('manual'); }} className="wg-btn-secondary px-3 text-xs">Manual Pick ({manualIds.length}/{maxTargets})</button>
      </div>
      {pickMode === 'manual' && <ManualRosterPicker eligible={eligible} selectedIds={manualIds} maxTargets={maxTargets} onToggle={onToggle} />}
    </div>
  );
}

export function CustomPlayModal({ list, onClose, onStarted }: CustomPlayModalProps): ReactElement | null {
  const requestStartGame = useGameStore((s) => s.requestStartGame);
  const [difficulty, setDifficulty] = useState<DifficultyId>('beginner');
  const [mode, setMode] = useState<GameMode>('classic');
  const [pickMode, setPickMode] = useState<'random' | 'manual'>('random');
  const [manualIds, setManualIds] = useState<readonly string[]>([]);
  if (!list) { return null; }
  const spec = getDifficultySpec(difficulty);
  const filtered = filterEligibleEntries(list.entries, difficulty);
  const needsSelection = filtered.eligible.length > spec.maxTargets;
  const roster = selectCustomRoster(filtered.eligible, difficulty, needsSelection ? pickMode : 'random', manualIds, Date.now());
  const canStart = filtered.enoughToPlay && (pickMode === 'random' || !needsSelection || roster.length >= spec.minTargets);
  const toggleId = (id: string): void => { setManualIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); };
  const handleStart = (): void => {
    void requestStartGame({ themeIds: [list.listId], difficulty, mode, customCandidates: roster.map((e) => entryToLexeme(e, list.listId)), customThemeLabel: list.name }).then((ok) => { if (ok) { onClose(); onStarted(); } });
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="custom-play-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="wg-card flex w-full max-w-lg flex-col gap-4 p-6">
        <h2 id="custom-play-title" className="text-2xl">Play {list.name}</h2>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Saved list: {list.entries.length} words · This puzzle: {roster.length} words ({spec.minTargets}-{spec.maxTargets} allowed)</p>
        <CustomModeControls difficulty={difficulty} mode={mode} onDiff={(d) => { setDifficulty(d); setManualIds([]); }} onMode={setMode} />
        {filtered.reason && <p role="alert" className="text-xs font-bold" style={{ color: 'var(--danger)' }}>{filtered.reason}</p>}
        {needsSelection && <RosterSelectorSection eligible={filtered.eligible} maxTargets={spec.maxTargets} pickMode={pickMode} manualIds={manualIds} onPickMode={setPickMode} onToggle={toggleId} />}
        <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={onClose} className="wg-btn-secondary px-4 text-sm">Cancel</button><button type="button" disabled={!canStart} onClick={handleStart} className="wg-btn-primary px-5 text-sm">Start Puzzle</button></div>
      </div>
    </div>
  );
}
