import { useEffect, useRef, useState, type ReactElement } from 'react';
import { lookupWordOnline, type OnlineDictionaryEntry } from '../../adapters/dictionary-client';
import { speakBritishWord } from '../../adapters/speech';
import { useLearningStore } from '../../app/store/learning-store';
import type { TargetWord } from '../../domain/generator/types';
import { hasBookmark } from '../../domain/learning/vocabulary';

interface WordCardProps {
  readonly word: TargetWord | null;
  readonly onClose: () => void;
}

function useWordCardLookup(word: TargetWord | null): {
  readonly lookupEntry: OnlineDictionaryEntry | null;
  readonly lookupError: string | null;
  readonly lookingUp: boolean;
  readonly runLookup: () => void;
} {
  const [lookupEntry, setLookupEntry] = useState<OnlineDictionaryEntry | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setLookupEntry(null); setLookupError(null); setLookingUp(false);
    return () => { abortRef.current?.abort(); };
  }, [word?.gridForm]);

  const runLookup = (): void => {
    if (!word) { return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLookingUp(true); setLookupError(null);
    void lookupWordOnline(word.display, controller.signal).then((res) => {
      if (controller.signal.aborted) { return; }
      setLookingUp(false);
      if (res.ok) { setLookupEntry(res.entry); } else { setLookupError(res.message); }
    });
  };
  return { lookupEntry, lookupError, lookingUp, runLookup };
}

function resolveCardFields(word: TargetWord, lookupEntry: OnlineDictionaryEntry | null): {
  readonly ipa: string;
  readonly pos: string;
  readonly def: string;
  readonly ex: string;
} {
  return {
    ipa: word.ipaGB || (lookupEntry ? lookupEntry.ipaGB : ''),
    pos: word.partOfSpeech,
    def: word.definition || (lookupEntry ? lookupEntry.definition : 'No local definition saved yet.'),
    ex: word.example || (lookupEntry ? lookupEntry.example : ''),
  };
}

function WordCardBody({
  word, lookupEntry, speechNotice, lookupError,
}: {
  readonly word: TargetWord;
  readonly lookupEntry: OnlineDictionaryEntry | null;
  readonly speechNotice: string | null;
  readonly lookupError: string | null;
}): ReactElement {
  const { ipa, pos, def, ex } = resolveCardFields(word, lookupEntry);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 id="word-card-title" className="text-3xl">{word.display}</h2>
        <span className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{pos}</span>
        {ipa && <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{ipa}</span>}
      </div>
      <p className="text-sm">{def}</p>
      {ex && <p className="text-sm italic" style={{ color: 'var(--text-muted)' }}>&ldquo;{ex}&rdquo;</p>}
      {speechNotice && <p role="status" className="rounded-lg p-2 text-xs" style={{ backgroundColor: 'var(--surface-tint)' }}>{speechNotice}</p>}
      {lookupError && <p role="alert" className="rounded-lg p-2 text-xs font-bold" style={{ color: 'var(--danger)', backgroundColor: 'var(--surface-tint)' }}>{lookupError}</p>}
    </div>
  );
}

export function WordCard({ word, onClose }: WordCardProps): ReactElement | null {
  const { bookmarks, toggleWordBookmark } = useLearningStore();
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const { lookupEntry, lookupError, lookingUp, runLookup } = useWordCardLookup(word);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!word) { return undefined; }
    setSpeechNotice(null);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  }, [word, onClose]);
  if (!word) { return null; }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="word-card-title" className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center">
      <div className="wg-card flex w-full max-w-md flex-col gap-4 p-6">
        <WordCardBody word={word} lookupEntry={lookupEntry} speechNotice={speechNotice} lookupError={lookupError} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { const r = speakBritishWord(word.display); setSpeechNotice(r.ok ? null : r.message); }} className="wg-btn-secondary px-4 text-sm">Listen</button>
          <button type="button" onClick={() => { toggleWordBookmark(word); }} className="wg-btn-secondary px-4 text-sm">{hasBookmark(bookmarks, word.gridForm) ? 'Saved' : 'Save Word'}</button>
          <button type="button" disabled={lookingUp} onClick={runLookup} className="wg-btn-secondary px-4 text-sm">{lookingUp ? 'Looking up...' : 'Look up online'}</button>
        </div>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Only this word will be sent to the dictionary service.</p>
        <div className="flex justify-end"><button ref={closeRef} type="button" onClick={onClose} className="wg-btn-primary px-5 text-sm">Close</button></div>
      </div>
    </div>
  );
}
