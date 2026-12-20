import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';
import type { FoundWordRecord, HintMarker } from '../../domain/game/attempt';
import { snapLinePath } from '../../domain/game/path-matcher';
import type { CellCoord } from '../../domain/generator/types';
import { PathOverlay } from './PathOverlay';

interface LetterGridProps {
  readonly grid: readonly (readonly string[])[];
  readonly cellSize: number;
  readonly letterFontSize: number;
  readonly foundWords: readonly FoundWordRecord[];
  readonly hintMarkers: readonly HintMarker[];
  readonly colourAssist: boolean;
  readonly dragEnabled: boolean;
  readonly startCell: CellCoord | null;
  readonly onSetStartCell: (cell: CellCoord | null) => void;
  readonly onSubmitPath: (cells: readonly CellCoord[]) => void;
}

function coordFromPointer(el: HTMLDivElement, x: number, y: number, size: number): CellCoord | null {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) { return null; }
  const col = Math.floor(((x - rect.left) / rect.width) * size);
  const row = Math.floor(((y - rect.top) / rect.height) * size);
  return row >= 0 && row < size && col >= 0 && col < size ? { row, col } : null;
}

function nextFocusCoord(key: string, cur: CellCoord, size: number): CellCoord | null {
  if (key === 'ArrowRight') { return { row: cur.row, col: Math.min(size - 1, cur.col + 1) }; }
  if (key === 'ArrowLeft') { return { row: cur.row, col: Math.max(0, cur.col - 1) }; }
  if (key === 'ArrowDown') { return { row: Math.min(size - 1, cur.row + 1), col: cur.col }; }
  if (key === 'ArrowUp') { return { row: Math.max(0, cur.row - 1), col: cur.col }; }
  if (key === 'Home') { return { row: cur.row, col: 0 }; }
  if (key === 'End') { return { row: cur.row, col: size - 1 }; }
  return null;
}

interface CellButtonProps {
  readonly row: number;
  readonly col: number;
  readonly letter: string;
  readonly cellSize: number;
  readonly letterFontSize: number;
  readonly isStart: boolean;
  readonly isFocused: boolean;
  readonly onClick: () => void;
  readonly onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
  readonly onFocus: () => void;
}

function CellButton({ row, col, letter, cellSize, letterFontSize, isStart, isFocused, onClick, onKeyDown, onFocus }: CellButtonProps): ReactElement {
  return (
    <button
      type="button"
      data-cell={`${String(row)}-${String(col)}`}
      tabIndex={isFocused ? 0 : -1}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      aria-label={`${letter}, row ${String(row + 1)}, column ${String(col + 1)}`}
      className="wg-cell-btn relative z-10 flex items-center justify-center rounded-xl bg-transparent font-extrabold"
      style={{
        width: `${String(cellSize)}px`, height: `${String(cellSize)}px`, fontSize: `${String(letterFontSize)}px`,
        outline: isStart ? '3px solid var(--action-bg)' : undefined,
        backgroundColor: isStart ? 'rgba(91, 75, 255, 0.14)' : undefined,
        borderRadius: isStart ? '9999px' : undefined, color: 'var(--text-primary)',
      }}
    >
      {letter}
    </button>
  );
}

interface PointerDragHandlers {
  readonly consumeSuppressClick: () => boolean;
  readonly onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerCancel: () => void;
}

function handleDragFinish(
  e: PointerEvent<HTMLDivElement>,
  origin: CellCoord | null,
  el: HTMLDivElement | null,
  size: number,
  suppressRef: React.RefObject<boolean>,
  onCommit: (cells: readonly CellCoord[]) => void,
): void {
  if (!origin || !el) { return; }
  const cell = coordFromPointer(el, e.clientX, e.clientY, size);
  if (cell && (cell.row !== origin.row || cell.col !== origin.col)) {
    suppressRef.current = true;
    onCommit(snapLinePath(origin, cell, size));
  }
}

function usePointerDrag(
  gridRef: React.RefObject<HTMLDivElement | null>,
  gridSize: number,
  dragEnabled: boolean,
  setPreview: (cells: CellCoord[]) => void,
  onCommit: (cells: readonly CellCoord[]) => void,
): PointerDragHandlers {
  const originRef = useRef<CellCoord | null>(null);
  const suppressRef = useRef<boolean>(false);
  return {
    consumeSuppressClick: () => { const was = suppressRef.current; suppressRef.current = false; return was; },
    onPointerDown: (e) => {
      if (!dragEnabled || !gridRef.current || e.button !== 0) { return; }
      const cell = coordFromPointer(gridRef.current, e.clientX, e.clientY, gridSize);
      if (cell) { originRef.current = cell; setPreview([cell]); }
    },
    onPointerMove: (e) => {
      if (!originRef.current || !gridRef.current) { return; }
      const cell = coordFromPointer(gridRef.current, e.clientX, e.clientY, gridSize);
      if (cell) { setPreview(snapLinePath(originRef.current, cell, gridSize)); }
    },
    onPointerUp: (e) => {
      const origin = originRef.current;
      originRef.current = null;
      handleDragFinish(e, origin, gridRef.current, gridSize, suppressRef, onCommit);
    },
    onPointerCancel: () => { originRef.current = null; setPreview([]); },
  };
}

function focusGridCell(gridRef: React.RefObject<HTMLDivElement | null>, cell: CellCoord): void {
  const btn = gridRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${String(cell.row)}-${String(cell.col)}"]`);
  btn?.focus();
  if (typeof btn?.scrollIntoView === 'function') {
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

interface GridInteraction extends PointerDragHandlers {
  readonly previewCells: CellCoord[];
  readonly focused: CellCoord;
  readonly setFocused: (c: CellCoord) => void;
  readonly onCellClick: (c: CellCoord) => void;
  readonly onCellKeyDown: (e: KeyboardEvent<HTMLButtonElement>, c: CellCoord) => void;
}

function useGridInteraction(
  gridRef: React.RefObject<HTMLDivElement | null>,
  gridSize: number,
  dragEnabled: boolean,
  startCell: CellCoord | null,
  onSetStartCell: (c: CellCoord | null) => void,
  onSubmitPath: (cells: readonly CellCoord[]) => void,
): GridInteraction {
  const [previewCells, setPreviewCells] = useState<CellCoord[]>([]);
  const [focused, setFocused] = useState<CellCoord>({ row: 0, col: 0 });
  const clear = (): void => { onSetStartCell(null); setPreviewCells([]); };
  const commit = (cells: readonly CellCoord[]): void => { onSubmitPath(cells); clear(); };
  const drag = usePointerDrag(gridRef, gridSize, dragEnabled, setPreviewCells, commit);

  const onCellClick = (cell: CellCoord): void => {
    if (drag.consumeSuppressClick()) { return; }
    if (!startCell) { onSetStartCell(cell); setPreviewCells([cell]); return; }
    if (startCell.row === cell.row && startCell.col === cell.col) { clear(); return; }
    commit(snapLinePath(startCell, cell, gridSize));
  };

  const onCellKeyDown = (e: KeyboardEvent<HTMLButtonElement>, cell: CellCoord): void => {
    if (e.key === 'Escape' && startCell) { e.preventDefault(); clear(); return; }
    const next = nextFocusCoord(e.key, cell, gridSize);
    if (next) { e.preventDefault(); setFocused(next); focusGridCell(gridRef, next); }
  };

  return { previewCells, focused, setFocused, onCellClick, onCellKeyDown, ...drag };
}

function GridRows({
  grid, cellSize, letterFontSize, startCell, io,
}: {
  readonly grid: readonly (readonly string[])[];
  readonly cellSize: number;
  readonly letterFontSize: number;
  readonly startCell: CellCoord | null;
  readonly io: GridInteraction;
}): ReactElement {
  return (
    <>
      {grid.map((rowCells, row) =>
        rowCells.map((letter, col) => (
          <CellButton
            key={`${String(row)}-${String(col)}`}
            row={row} col={col} letter={letter} cellSize={cellSize} letterFontSize={letterFontSize}
            isStart={startCell?.row === row && startCell.col === col}
            isFocused={io.focused.row === row && io.focused.col === col}
            onFocus={() => { io.setFocused({ row, col }); }}
            onKeyDown={(e) => { io.onCellKeyDown(e, { row, col }); }}
            onClick={() => { io.onCellClick({ row, col }); }}
          />
        )),
      )}
    </>
  );
}

export function LetterGrid({
  grid, cellSize, letterFontSize, foundWords, hintMarkers, colourAssist, dragEnabled, startCell, onSetStartCell, onSubmitPath,
}: LetterGridProps): ReactElement {
  const gridSize = grid.length;
  const gridRef = useRef<HTMLDivElement | null>(null);
  const io = useGridInteraction(gridRef, gridSize, dragEnabled, startCell, onSetStartCell, onSubmitPath);
  const dim = `${String(cellSize * gridSize)}px`;

  return (
    <div
      ref={gridRef}
      role="grid"
      aria-label={`Word search board ${String(gridSize)} by ${String(gridSize)}`}
      data-board-flat={grid.map((r) => r.join('')).join('')}
      onPointerDown={io.onPointerDown}
      onPointerMove={io.onPointerMove}
      onPointerUp={io.onPointerUp}
      onPointerCancel={io.onPointerCancel}
      className="relative grid select-none"
      style={{ gridTemplateColumns: `repeat(${String(gridSize)}, ${String(cellSize)}px)`, width: dim, height: dim }}
    >
      <PathOverlay gridSize={gridSize} foundWords={foundWords} hintMarkers={hintMarkers} previewCells={io.previewCells} colourAssist={colourAssist} />
      <GridRows grid={grid} cellSize={cellSize} letterFontSize={letterFontSize} startCell={startCell} io={io} />
    </div>
  );
}
