import { useRef, useState, type ReactElement } from 'react';
import { useLearningStore } from '../../app/store/learning-store';
import type { TargetWord } from '../../domain/generator/types';
import type { SavedWordBookmark } from '../../domain/learning/vocabulary';
import { WordCard } from './WordCard';

function bookmarkToTarget(bm: SavedWordBookmark): TargetWord {
  return {
    lexemeId: bm.lexemeId, display: bm.display, gridForm: bm.gridForm,
    partOfSpeech: bm.partOfSpeech, ipaGB: bm.ipaGB, definition: bm.definition, example: bm.example,
  };
}

function BookmarkRow({
  bookmark, onInspect, onRemove, buttonRef,
}: {
  readonly bookmark: SavedWordBookmark;
  readonly onInspect: () => void;
  readonly onRemove: () => void;
  readonly buttonRef: (el: HTMLButtonElement | null) => void;
}): ReactElement {
  return (
    <li className="wg-card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="flex flex-col gap-0.5">
        <button ref={buttonRef} type="button" onClick={onInspect} className="text-left text-lg font-bold underline-offset-4 hover:underline">{bookmark.display}</button>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{bookmark.partOfSpeech} {bookmark.ipaGB} {bookmark.definition ? `- ${bookmark.definition}` : ''}</p>
      </div>
      <button type="button" onClick={onRemove} className="wg-btn-secondary px-3 text-xs">Remove</button>
    </li>
  );
}

export function VocabularyPage(): ReactElement {
  const { bookmarks, removeBookmarkByGridForm } = useLearningStore();
  const [selected, setSelected] = useState<TargetWord | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const handleRemove = (gridForm: string, index: number): void => {
    removeBookmarkByGridForm(gridForm);
    window.setTimeout(() => { (itemRefs.current[index] ?? itemRefs.current[index - 1] ?? headingRef.current)?.focus(); }, 0);
  };
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl">My Vocabulary</h1>
      {bookmarks.length === 0 ? (
        <div className="wg-card p-6 text-sm" style={{ color: 'var(--text-muted)' }}>No saved words yet. Click any found word during a puzzle or on the results screen to open its Word Card and save it here.</div>
      ) : (
        <ul className="flex flex-col gap-3">
          {bookmarks.map((bm, idx) => (<BookmarkRow key={bm.gridForm} bookmark={bm} onInspect={() => { setSelected(bookmarkToTarget(bm)); }} onRemove={() => { handleRemove(bm.gridForm, idx); }} buttonRef={(el) => { itemRefs.current[idx] = el; }} />))}
        </ul>
      )}
      <WordCard word={selected} onClose={() => { setSelected(null); }} />
    </div>
  );
}
