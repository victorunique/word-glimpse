import { getDifficultySpec, type DifficultyId } from '../content/difficulty';
import { countDifficultyBuckets } from '../content/validator';
import { normaliseWord } from '../normaliser/normaliser';
import { createMulberry32 } from '../prng/mulberry32';
import {
  MAX_WORD_DISPLAY_LENGTH,
  type CustomWordEntry,
  type ImportIssue,
  type ImportIssueReason,
  type ImportPreviewResult,
  type RawImportRow,
} from './types';

function makeIssue(lineNumber: number, raw: string, reason: ImportIssueReason, message: string): { ok: false; issue: ImportIssue } {
  return { ok: false, issue: { lineNumber, raw, reason, message } };
}

function validateSingleRow(
  row: RawImportRow,
  seenLines: Map<string, number>,
): { readonly ok: true; readonly entry: CustomWordEntry } | { readonly ok: false; readonly issue: ImportIssue } {
  const trimmed = row.rawWord.trim();
  if (trimmed.length > MAX_WORD_DISPLAY_LENGTH) {
    return makeIssue(row.lineNumber, trimmed, 'too-long', `Line ${String(row.lineNumber)}: exceeds ${String(MAX_WORD_DISPLAY_LENGTH)} characters.`);
  }
  const norm = normaliseWord(trimmed, row.lineNumber);
  if (!norm.ok) {
    const msg = norm.reason === 'empty'
      ? `Line ${String(row.lineNumber)}: word is empty.`
      : `Line ${String(row.lineNumber)}: "${trimmed}" contains non-English letters.`;
    return makeIssue(row.lineNumber, row.rawWord, norm.reason, msg);
  }
  const firstLine = seenLines.get(norm.gridForm);
  if (firstLine !== undefined) {
    return makeIssue(row.lineNumber, norm.display, 'duplicate', `Line ${String(row.lineNumber)}: "${norm.display}" duplicates "${norm.gridForm}" from line ${String(firstLine)}.`);
  }
  seenLines.set(norm.gridForm, row.lineNumber);
  return {
    ok: true,
    entry: { entryId: `c-${norm.gridForm.toLowerCase()}-${String(row.lineNumber)}`, display: norm.display, gridForm: norm.gridForm, definition: row.definition, example: row.example },
  };
}

export function buildImportPreview(rows: readonly RawImportRow[]): ImportPreviewResult {
  const validEntries: CustomWordEntry[] = [];
  const issues: ImportIssue[] = [];
  const seenLines = new Map<string, number>();

  for (const row of rows) {
    const res = validateSingleRow(row, seenLines);
    if (res.ok) { validEntries.push(res.entry); }
    else { issues.push(res.issue); }
  }
  return { validEntries, issues, buckets: countDifficultyBuckets(validEntries.map((e) => e.gridForm)) };
}

export interface FilteredCustomEntries {
  readonly eligible: readonly CustomWordEntry[];
  readonly ineligible: readonly CustomWordEntry[];
  readonly enoughToPlay: boolean;
  readonly reason: string | null;
}

export function filterEligibleEntries(
  entries: readonly CustomWordEntry[],
  difficulty: DifficultyId,
): FilteredCustomEntries {
  const spec = getDifficultySpec(difficulty);
  const eligible: CustomWordEntry[] = [];
  const ineligible: CustomWordEntry[] = [];
  for (const entry of entries) {
    const len = entry.gridForm.length;
    if (len >= spec.minLength && len <= spec.maxLength) { eligible.push(entry); }
    else { ineligible.push(entry); }
  }
  const enoughToPlay = eligible.length >= spec.minTargets;
  const reason = enoughToPlay
    ? null
    : `Only ${String(eligible.length)} words fit ${spec.label} (${String(spec.minLength)}-${String(spec.maxLength)} letters); need at least ${String(spec.minTargets)}.`;
  return { eligible, ineligible, enoughToPlay, reason };
}

export function selectCustomRoster(
  eligible: readonly CustomWordEntry[],
  difficulty: DifficultyId,
  mode: 'random' | 'manual',
  selectedIds: readonly string[],
  seed: number,
): readonly CustomWordEntry[] {
  const spec = getDifficultySpec(difficulty);
  if (mode === 'manual') {
    const chosen = new Set(selectedIds);
    return eligible.filter((e) => chosen.has(e.entryId)).slice(0, spec.maxTargets);
  }
  const sorted = [...eligible].sort((a, b) => a.gridForm.localeCompare(b.gridForm));
  return createMulberry32(seed >>> 0).shuffle(sorted).slice(0, spec.maxTargets);
}
