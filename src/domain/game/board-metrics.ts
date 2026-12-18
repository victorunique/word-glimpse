import type { TextSizePreference } from '../preferences/preferences';

export interface BoardMetrics {
  readonly cellSize: number;
  readonly boardSize: number;
  readonly overflows: boolean;
  readonly horizontalOverflow: number;
  readonly letterFontSize: number;
}

const MIN_CELL_BY_TEXT_SIZE: Readonly<Record<TextSizePreference, number>> = {
  standard: 24,
  large: 32,
  'extra-large': 40,
};

const MIN_LETTER_BY_TEXT_SIZE: Readonly<Record<TextSizePreference, number>> = {
  standard: 14,
  large: 17,
  'extra-large': 20,
};

const MAX_LETTER_PX = 29;

export function computeBoardMetrics(
  innerWidth: number,
  gridSize: number,
  textSize: TextSizePreference,
): BoardMetrics {
  const minCell = MIN_CELL_BY_TEXT_SIZE[textSize];
  const minLetter = MIN_LETTER_BY_TEXT_SIZE[textSize];
  const fittedCell = Math.floor(innerWidth / gridSize);
  const cellSize = Math.max(minCell, fittedCell);
  const boardSize = cellSize * gridSize;
  const horizontalOverflow = Math.max(0, boardSize - innerWidth);
  const scaledLetter = Math.round(cellSize * 0.48);
  const letterFontSize = Math.min(MAX_LETTER_PX, Math.max(minLetter, scaledLetter));

  return {
    cellSize,
    boardSize,
    overflows: horizontalOverflow > 0,
    horizontalOverflow,
    letterFontSize,
  };
}
