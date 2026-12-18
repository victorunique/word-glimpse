import type { ReactElement } from 'react';
import { DIFFICULTY_ORDER, getDifficultySpec } from '../../domain/content/difficulty';
import type { ImportPreviewResult } from '../../domain/custom-lists/types';

interface ImportPreviewPanelProps {
  readonly preview: ImportPreviewResult;
  readonly parseError: string | null;
}

export function ImportPreviewPanel({ preview, parseError }: ImportPreviewPanelProps): ReactElement {
  if (parseError) {
    return <div role="alert" className="rounded-xl p-3 text-sm font-bold" style={{ color: 'var(--danger)', backgroundColor: 'var(--surface-tint)' }}>{parseError}</div>;
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl p-4" style={{ backgroundColor: 'var(--surface-tint)' }}>
      <p className="text-sm font-bold">Preview: {preview.validEntries.length} valid unique words · {preview.issues.length} issues</p>
      <div className="flex flex-wrap gap-2 text-xs">
        {DIFFICULTY_ORDER.map((d) => {
          const spec = getDifficultySpec(d);
          return <span key={d} className="rounded-lg px-2 py-1 font-bold" style={{ backgroundColor: 'var(--surface-card)' }}>{spec.label}: {preview.buckets[d]}/{spec.minTargets}+</span>;
        })}
      </div>
      {preview.issues.length > 0 && (
        <ul className="flex max-h-32 flex-col gap-1 overflow-y-auto text-xs" style={{ color: 'var(--danger)' }}>
          {preview.issues.slice(0, 20).map((issue) => (<li key={`${String(issue.lineNumber)}-${issue.reason}-${issue.raw}`}>{issue.message}</li>))}
        </ul>
      )}
    </div>
  );
}
