import type { SavedWordBookmark } from '../domain/learning/vocabulary';
import { openAppStorage, type StorageHandle } from './storage';

let cachedHandle: Promise<StorageHandle> | null = null;

function getStorage(): Promise<StorageHandle> {
  cachedHandle ??= openAppStorage();
  return cachedHandle;
}

export function resetBookmarksRepositoryCache(): void {
  cachedHandle = null;
}

export async function loadAllBookmarks(): Promise<SavedWordBookmark[]> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) { return []; }
  try {
    const all: unknown[] = await handle.db.getAll('bookmarks');
    return all as SavedWordBookmark[];
  } catch {
    return [];
  }
}

export async function persistBookmark(bookmark: SavedWordBookmark): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) { return false; }
  try {
    await handle.db.put('bookmarks', bookmark, bookmark.gridForm);
    return true;
  } catch {
    return false;
  }
}

export async function removeBookmarkRecord(gridForm: string): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) { return false; }
  try {
    await handle.db.delete('bookmarks', gridForm);
    return true;
  } catch {
    return false;
  }
}
