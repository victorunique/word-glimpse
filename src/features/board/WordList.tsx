import type { ReactElement } from 'react';
import type { TargetWord } from '../../domain/generator/types';

interface WordListProps {
  readonly targets: readonly TargetWord[];
  readonly foundGridForms: ReadonlySet<string>;
  readonly paused: boolean;
  readonly onOpenWordCard?: (word: TargetWord) => void;
}

function WordRow({
  target, found, onOpenWordCard,
}: {
  readonly target: TargetWord;
  readonly found: boolean;
  readonly onOpenWordCard?: ((word: TargetWord) => void) | undefined;
}): ReactElement {
  const style = { color: found ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: found ? 'line-through' : 'none' };
  return (
    <li className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-bold" style={style}>
      <span aria-hidden="true">{found ? '✓' : '·'}</span>
      {found && onOpenWordCard ? (
        <button type="button" onClick={() => { onOpenWordCard(target); }} className="text-left underline-offset-2 hover:underline" style={style}>
          {target.display}
        </button>
      ) : (
        <span>{target.display}</span>
      )}
    </li>
  );
}

export function WordList({ targets, foundGridForms, paused, onOpenWordCard }: WordListProps): ReactElement {
  return (
    <section aria-labelledby="word-list-heading" className="wg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="word-list-heading" className="text-xl">Words</h2>
        <span className="wg-tabular text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{foundGridForms.size} / {targets.length}</span>
      </div>
      {paused ? (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Resume to view remaining words.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
          {targets.map((target) => (
            <WordRow key={target.lexemeId} target={target} found={foundGridForms.has(target.gridForm)} onOpenWordCard={onOpenWordCard} />
          ))}
        </ul>
      )}
    </section>
  );
}
