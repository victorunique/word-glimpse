import { useEffect, useRef, useState, type ReactElement } from 'react';
import { usePreferencesStore } from '../../app/store/preferences-store';
import type { FoundWordRecord, HintMarker } from '../../domain/game/attempt';
import { computeBoardMetrics } from '../../domain/game/board-metrics';
import type { CellCoord } from '../../domain/generator/types';
import { LetterGrid } from './LetterGrid';

interface BoardViewportProps {
  readonly grid: readonly (readonly string[])[];
  readonly foundWords: readonly FoundWordRecord[];
  readonly hintMarkers: readonly HintMarker[];
  readonly paused: boolean;
  readonly onResume: () => void;
  readonly onSubmitPath: (cells: readonly CellCoord[]) => void;
}

function useInnerWidth(ref: React.RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = useState<number>(360);
  useEffect(() => {
    const el = ref.current;
    if (!el) { return undefined; }
    const update = (): void => { setWidth(Math.max(200, Math.floor(el.clientWidth - 16))); };
    update();
    if (typeof ResizeObserver === 'undefined') { return undefined; }
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => { obs.disconnect(); };
  }, [ref]);
  return width;
}

function StartBanner({ letter, cell, onCancel }: { readonly letter: string; readonly cell: CellCoord; readonly onCancel: () => void }): ReactElement {
  return (
    <div role="status" className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-bold" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <span>Starts at {letter} · Row {cell.row + 1}, column {cell.col + 1}</span>
      <button type="button" onClick={onCancel} className="underline">Cancel</button>
    </div>
  );
}

function ModeToggle({ mode, onChange }: { readonly mode: 'move' | 'select'; readonly onChange: (next: 'move' | 'select') => void }): ReactElement {
  return (
    <div className="flex items-center justify-end gap-2" role="group" aria-label="Board interaction mode">
      <button type="button" aria-pressed={mode === 'move'} onClick={() => { onChange('move'); }} className="wg-btn-secondary px-3 text-sm">Move</button>
      <button type="button" aria-pressed={mode === 'select'} onClick={() => { onChange('select'); }} className="wg-btn-secondary px-3 text-sm">Select</button>
    </div>
  );
}

function PausedVeil({ onResume }: { readonly onResume: () => void }): ReactElement {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-2xl">Game Paused</h2>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>The board and word list are hidden while paused.</p>
      <button type="button" onClick={onResume} className="wg-btn-primary px-6 text-base">Resume</button>
    </div>
  );
}

function ViewportControls({
  showMode,
  mode,
  onModeChange,
  startCell,
  startLetter,
  onCancelStart,
}: {
  readonly showMode: boolean;
  readonly mode: 'move' | 'select';
  readonly onModeChange: (next: 'move' | 'select') => void;
  readonly startCell: CellCoord | null;
  readonly startLetter: string;
  readonly onCancelStart: () => void;
}): ReactElement {
  return (
    <>
      {showMode && <ModeToggle mode={mode} onChange={onModeChange} />}
      {startCell && <StartBanner letter={startLetter} cell={startCell} onCancel={onCancelStart} />}
    </>
  );
}

export function BoardViewport({ grid, foundWords, hintMarkers, paused, onResume, onSubmitPath }: BoardViewportProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerWidth = useInnerWidth(containerRef);
  const textSize = usePreferencesStore((s) => s.preferences.textSize);
  const colourAssist = usePreferencesStore((s) => s.preferences.colourAssist);
  const metrics = computeBoardMetrics(innerWidth, grid.length, textSize);
  const [mode, setMode] = useState<'move' | 'select'>('move');
  const [startCell, setStartCell] = useState<CellCoord | null>(null);
  const dragEnabled = !metrics.overflows || mode === 'select';
  const startLetter = startCell ? (grid[startCell.row]?.[startCell.col] ?? '') : '';

  return (
    <div className="flex flex-col gap-3">
      {!paused && (
        <ViewportControls showMode={metrics.overflows} mode={mode} onModeChange={setMode} startCell={startCell} startLetter={startLetter} onCancelStart={() => { setStartCell(null); }} />
      )}
      <div ref={containerRef} className="wg-card relative p-2">
        {paused ? (
          <PausedVeil onResume={onResume} />
        ) : (
          <div data-testid="board-scroll-viewport" className="overflow-x-auto" style={{ touchAction: dragEnabled ? 'pinch-zoom' : 'pan-x pan-y pinch-zoom' }}>
            <div className="mx-auto w-fit">
              <LetterGrid grid={grid} cellSize={metrics.cellSize} letterFontSize={metrics.letterFontSize} foundWords={foundWords} hintMarkers={hintMarkers} colourAssist={colourAssist} dragEnabled={dragEnabled} startCell={startCell} onSetStartCell={setStartCell} onSubmitPath={onSubmitPath} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
