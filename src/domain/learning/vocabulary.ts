import type { PartOfSpeech } from '../content/validator';

export interface SavedWordBookmark {
  readonly bookmarkId: string;
  readonly lexemeId: string;
  readonly display: string;
  readonly gridForm: string;
  readonly partOfSpeech: PartOfSpeech;
  readonly ipaGB: string;
  readonly definition: string;
  readonly example: string;
  readonly savedAt: string;
}

export function hasBookmark(
  bookmarks: readonly SavedWordBookmark[],
  gridForm: string,
): boolean {
  return bookmarks.some((b) => b.gridForm === gridForm);
}

export function upsertBookmark(
  bookmarks: readonly SavedWordBookmark[],
  next: SavedWordBookmark,
): readonly SavedWordBookmark[] {
  const existingIdx = bookmarks.findIndex((b) => b.gridForm === next.gridForm);
  if (existingIdx < 0) {
    return [next, ...bookmarks];
  }
  return bookmarks.map((b, idx) => (idx === existingIdx ? next : b));
}

export function removeBookmark(
  bookmarks: readonly SavedWordBookmark[],
  gridForm: string,
): readonly SavedWordBookmark[] {
  return bookmarks.filter((b) => b.gridForm !== gridForm);
}
