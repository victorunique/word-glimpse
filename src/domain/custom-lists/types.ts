import type { DifficultyId } from '../content/difficulty';

export const WORD_LIST_KIND = 'word-list';
export const WORD_LIST_SCHEMA_VERSION = '1.0.0';
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_LINES = 5000;
export const MAX_WORD_DISPLAY_LENGTH = 128;

export interface RawImportRow {
  readonly lineNumber: number;
  readonly rawWord: string;
  readonly definition: string;
  readonly example: string;
}

export interface CustomWordEntry {
  readonly entryId: string;
  readonly display: string;
  readonly gridForm: string;
  readonly definition: string;
  readonly example: string;
}

export interface CustomWordList {
  readonly listId: string;
  readonly name: string;
  readonly entries: readonly CustomWordEntry[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type ImportIssueReason = 'empty' | 'invalid-characters' | 'too-long' | 'duplicate';

export interface ImportIssue {
  readonly lineNumber: number;
  readonly raw: string;
  readonly reason: ImportIssueReason;
  readonly message: string;
}

export interface ImportPreviewResult {
  readonly validEntries: readonly CustomWordEntry[];
  readonly issues: readonly ImportIssue[];
  readonly buckets: Readonly<Record<DifficultyId, number>>;
}

export interface WordListJsonDocument {
  readonly kind: typeof WORD_LIST_KIND;
  readonly schemaVersion: typeof WORD_LIST_SCHEMA_VERSION;
  readonly name: string;
  readonly entries: readonly {
    readonly word: string;
    readonly definition?: string;
    readonly example?: string;
  }[];
}
