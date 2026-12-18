import type { CustomWordList } from '../domain/custom-lists/types';
import { openAppStorage, type StorageHandle } from './storage';

let cachedHandle: Promise<StorageHandle> | null = null;

function getStorage(): Promise<StorageHandle> {
  cachedHandle ??= openAppStorage();
  return cachedHandle;
}

export function resetCustomListsRepositoryCache(): void {
  cachedHandle = null;
}

export async function loadAllCustomLists(): Promise<CustomWordList[]> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) { return []; }
  try {
    const all: unknown[] = await handle.db.getAll('themes');
    return all as CustomWordList[];
  } catch {
    return [];
  }
}

export async function persistCustomList(list: CustomWordList): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) { return false; }
  try {
    await handle.db.put('themes', list, list.listId);
    return true;
  } catch {
    return false;
  }
}

export async function removeCustomListById(listId: string): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) { return false; }
  try {
    await handle.db.delete('themes', listId);
    return true;
  } catch {
    return false;
  }
}
