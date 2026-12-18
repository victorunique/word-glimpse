import { openDB, type IDBPDatabase } from 'idb';

export const DB_NAME = 'word-glimpse-db';
export const DB_VERSION = 1;

export const OBJECT_STORES = [
  'themes',
  'lexemes',
  'snapshots',
  'attempts',
  'results',
  'daily',
  'profile',
  'bookmarks',
] as const;

export type StoreName = (typeof OBJECT_STORES)[number];

export interface StorageHandle {
  readonly persistent: boolean;
  readonly db: IDBPDatabase | null;
}

export async function openAppStorage(): Promise<StorageHandle> {
  if (typeof indexedDB === 'undefined') {
    return { persistent: false, db: null };
  }
  try {
    const db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        for (const store of OBJECT_STORES) {
          if (!database.objectStoreNames.contains(store)) {
            database.createObjectStore(store);
          }
        }
      },
    });
    return { persistent: true, db };
  } catch {
    return { persistent: false, db: null };
  }
}
