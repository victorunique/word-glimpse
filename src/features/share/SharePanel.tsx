import { useState, type ReactElement } from 'react';
import { renderResultCardPng } from '../../adapters/result-card';
import type { AttemptState } from '../../domain/game/attempt';
import type { BoardSnapshot } from '../../domain/generator/types';
import { encodePuzzleShare, type EncodedPuzzleShare } from '../../domain/share/puzzle-codec';
import { formatSpoilerFreeResultText, type ResultShareInput } from '../../domain/share/result-share';

interface SharePanelProps {
  readonly themeLabel: string;
  readonly snapshot: BoardSnapshot;
  readonly attempt: AttemptState;
  readonly score: number | undefined;
}

function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function buildShareInput(props: SharePanelProps): ResultShareInput {
  const base: ResultShareInput = {
    themeLabel: props.themeLabel,
    mode: props.attempt.mode,
    difficulty: props.snapshot.spec.difficulty,
    outcome: props.attempt.outcome ?? 'solved',
    foundCount: props.attempt.foundWords.length,
    targetCount: props.snapshot.targets.length,
    hintsUsed: props.attempt.hintsUsed,
    activeMs: props.attempt.activeMs,
  };
  const withScore = props.score !== undefined ? { ...base, score: props.score } : base;
  return props.snapshot.spec.dateKey ? { ...withScore, dateKey: props.snapshot.spec.dateKey } : withScore;
}

function sharePuzzleAction(encoded: EncodedPuzzleShare, setNotice: (m: string) => void): void {
  if (encoded.exceedsUrlBudget) {
    downloadBlob('wordglimpse-puzzle.json', new Blob([encoded.jsonFileContent], { type: 'application/json' }));
    setNotice('Share this puzzle as a file.');
    return;
  }
  void copyTextSafe(encoded.url).then((ok) => {
    setNotice(ok ? 'Puzzle link copied.' : 'Copy unavailable. Download the puzzle file instead.');
  });
}

export function SharePanel(props: SharePanelProps): ReactElement {
  const [notice, setNotice] = useState<string | null>(null);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://wordglimpse.app';
  const encoded = encodePuzzleShare(props.snapshot, props.themeLabel, origin);
  const resultInput = buildShareInput(props);
  const onCopyResult = (): void => {
    void copyTextSafe(formatSpoilerFreeResultText(resultInput)).then((ok) => { setNotice(ok ? 'Spoiler-free result copied.' : 'Copy unavailable. You can download the result image instead.'); });
  };
  const onDownloadImage = (): void => {
    void renderResultCardPng(resultInput).then((blob) => {
      if (!blob) { setNotice('Could not generate result image.'); return; }
      downloadBlob('wordglimpse-result.png', blob);
      setNotice('Spoiler-free result image downloaded.');
    });
  };
  return (
    <div className="flex flex-col gap-2 rounded-xl p-4" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <p className="text-sm font-bold">Share</p>
      {encoded.includedWords.length > 0 && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Custom puzzle share includes: {encoded.includedWords.join(', ')}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onCopyResult} className="wg-btn-secondary px-3 text-xs">Share Result</button>
        <button type="button" onClick={onDownloadImage} className="wg-btn-secondary px-3 text-xs">Download Result Image</button>
        <button type="button" onClick={() => { sharePuzzleAction(encoded, setNotice); }} className="wg-btn-secondary px-3 text-xs">{encoded.exceedsUrlBudget ? 'Download Puzzle File' : 'Share Puzzle'}</button>
      </div>
      {notice && <p role="status" className="text-xs font-bold" style={{ color: 'var(--action-bg)' }}>{notice}</p>}
    </div>
  );
}
