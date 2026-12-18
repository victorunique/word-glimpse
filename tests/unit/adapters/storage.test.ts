import { describe, expect, it } from 'vitest';
import { OBJECT_STORES, openAppStorage } from '../../../src/adapters/storage';

describe('storage adapter', () => {
  it('defines all eight TDD object stores', () => {
    expect(OBJECT_STORES).toEqual([
      'themes',
      'lexemes',
      'snapshots',
      'attempts',
      'results',
      'daily',
      'profile',
      'bookmarks',
    ]);
  });

  it('falls back cleanly to non-persistent mode when indexedDB is unavailable', async () => {
    const handle = await openAppStorage();
    expect(handle.persistent).toBe(false);
    expect(handle.db).toBeNull();
  });
});
