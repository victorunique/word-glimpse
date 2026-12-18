import type { ReactElement } from 'react';
import type {
  ColourAssistLineStyle,
  FoundWordRecord,
  HintMarker,
} from '../../domain/game/attempt';
import type { CellCoord } from '../../domain/generator/types';

interface PathOverlayProps {
  readonly gridSize: number;
  readonly foundWords: readonly FoundWordRecord[];
  readonly hintMarkers: readonly HintMarker[];
  readonly previewCells: readonly CellCoord[];
  readonly colourAssist: boolean;
}

interface SegmentProps {
  readonly start: CellCoord;
  readonly end: CellCoord;
  readonly stroke: string;
  readonly dash: string | undefined;
  readonly opacity: number;
}

function dashForStyle(style: ColourAssistLineStyle, enabled: boolean): string | undefined {
  if (!enabled || style === 'solid') { return undefined; }
  return style === 'dashed' ? '0.42 0.22' : '0.02 0.28';
}

function PathSegment({ start, end, stroke, dash, opacity }: SegmentProps): ReactElement {
  const x1 = start.col + 0.5;
  const y1 = start.row + 0.5;
  const x2 = end.col + 0.5;
  const y2 = end.row + 0.5;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-primary)" strokeOpacity={0.22} strokeWidth={0.78} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeOpacity={opacity} strokeWidth={0.68} strokeLinecap="round" strokeDasharray={dash} />
    </g>
  );
}

function HintCircle({ hint }: { readonly hint: HintMarker }): ReactElement {
  return (
    <circle
      cx={hint.cell.col + 0.5}
      cy={hint.cell.row + 0.5}
      r={0.42}
      fill="var(--surface-tint)"
      stroke="var(--focus-ring)"
      strokeWidth={0.09}
      strokeDasharray="0.16 0.1"
    />
  );
}

export function PathOverlay({ gridSize, foundWords, hintMarkers, previewCells, colourAssist }: PathOverlayProps): ReactElement {
  const previewStart = previewCells[0];
  const previewEnd = previewCells[previewCells.length - 1];
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${String(gridSize)} ${String(gridSize)}`} className="pointer-events-none absolute inset-0 z-0 h-full w-full">
      {foundWords.map((word) => (
        <PathSegment key={word.gridForm} start={word.placement.start} end={word.placement.end} stroke={`var(--path-${String(word.colourIndex + 1)})`} dash={dashForStyle(word.lineStyle, colourAssist)} opacity={0.92} />
      ))}
      {hintMarkers.map((hint, idx) => (<HintCircle key={`${hint.gridForm}-${String(idx)}`} hint={hint} />))}
      {previewStart && previewEnd && (
        <PathSegment start={previewStart} end={previewEnd} stroke="var(--action-bg)" dash={undefined} opacity={0.32} />
      )}
    </svg>
  );
}
