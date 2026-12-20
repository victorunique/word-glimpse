import type { ReactElement } from 'react';
import type { FoundWordRecord } from '../../domain/game/attempt';
import type { TargetWord } from '../../domain/generator/types';

interface WordListProps {
  readonly targets: readonly TargetWord[];
  readonly foundWords: readonly FoundWordRecord[];
  readonly paused: boolean;
  readonly onOpenWordCard?: (word: TargetWord) => void;
}

function WordRow({
  target, colourIndex, onOpenWordCard,
}: {
  readonly target: TargetWord;
  readonly colourIndex: number | undefined;
  readonly onOpenWordCard?: ((word: TargetWord) => void) | undefined;
}): ReactElement {
  const found = colourIndex !== undefined;
  const dotBg = found ? `var(--path-${String(colourIndex + 1)})` : 'var(--divider)';
  const rowBg = found ? 'var(--surface-tint)' : 'transparent';
  const textStyle = { color: found ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: found ? 'line-through' : 'none' };
  return (
    <li className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm font-bold transition-colors" style={{ backgroundColor: rowBg }}>
      <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: dotBg }} />
      {found && onOpenWordCard ? (
        <button type="button" onClick={() => { onOpenWordCard(target); }} className="text-left underline-offset-2 hover:underline" style={textStyle}>
          {target.display}
        </button>
      ) : (
        <span style={textStyle}>{target.display}</span>
      )}
    </li>
  );
}

export function WordList({ targets, foundWords, paused, onOpenWordCard }: WordListProps): ReactElement {
  const colourByForm = new Map(foundWords.map((w) => [w.gridForm, w.colourIndex]));
  const pct = Math.round((colourByForm.size / Math.max(1, targets.length)) * 100);
  return (
    <section aria-labelledby="word-list-heading" className="wg-card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h2 id="word-list-heading" className="text-xl">Words</h2>
        <span className="wg-badge wg-tabular px-2.5 py-0.5 text-xs" style={{ backgroundColor: 'var(--surface-tint)', color: 'var(--action-bg)' }}>
          {colourByForm.size} / {targets.length}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-tint)' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${String(pct)}%`, backgroundColor: 'var(--action-bg)' }} />
      </div>
      {paused ? (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Resume to view remaining words.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
          {targets.map((target) => (
            <WordRow key={target.lexemeId} target={target} colourIndex={colourByForm.get(target.gridForm)} onOpenWordCard={onOpenWordCard} />
          ))}
        </ul>
      )}
    </section>
  );
}
