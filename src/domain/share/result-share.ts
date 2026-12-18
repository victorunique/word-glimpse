import { getDifficultySpec, type DifficultyId } from '../content/difficulty';
import { formatBritishDate } from '../daily/calendar-date';
import type { AttemptOutcome, GameMode } from '../game/attempt';
import { formatDuration } from '../game/format';

export interface ResultShareInput {
  readonly themeLabel: string;
  readonly mode: GameMode;
  readonly difficulty: DifficultyId;
  readonly outcome: AttemptOutcome;
  readonly foundCount: number;
  readonly targetCount: number;
  readonly hintsUsed: number;
  readonly activeMs: number;
  readonly score?: number;
  readonly dateKey?: string;
}

function formatOutcomeLine(outcome: AttemptOutcome): string {
  if (outcome === 'revealed') { return 'Completed · Revealed'; }
  if (outcome === 'timedOut') { return "Time's up"; }
  return 'Completed';
}

function formatModeHeader(mode: GameMode, dateKey?: string): string {
  if (mode === 'daily' && dateKey) {
    return `Daily Challenge · ${formatBritishDate(dateKey, true)}`;
  }
  return mode.charAt(0).toUpperCase() + mode.slice(1);
}

export function formatSpoilerFreeResultText(input: ResultShareInput): string {
  const diffLabel = getDifficultySpec(input.difficulty).label;
  const lines = [
    `WordGlimpse - ${formatModeHeader(input.mode, input.dateKey)}`,
    `${input.themeLabel} · ${diffLabel}`,
    `${formatOutcomeLine(input.outcome)} · ${String(input.foundCount)}/${String(input.targetCount)} words found`,
    `Hints: ${String(input.hintsUsed)}`,
  ];
  if (input.mode !== 'zen') {
    lines.push(`Time: ${formatDuration(input.activeMs)}`);
    if (input.score !== undefined) {
      lines.push(`Score: ${String(input.score)}`);
    }
  }
  return lines.join('\n');
}
