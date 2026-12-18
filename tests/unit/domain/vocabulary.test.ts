import { describe, expect, it } from 'vitest';
import {
  hasBookmark,
  removeBookmark,
  upsertBookmark,
  type SavedWordBookmark,
} from '../../../src/domain/learning/vocabulary';

const CASTLE: SavedWordBookmark = {
  bookmarkId: 'bm-1',
  lexemeId: 'ireland:castle',
  display: 'castle',
  gridForm: 'CASTLE',
  partOfSpeech: 'noun',
  ipaGB: '/ˈkɑːsəl/',
  definition: 'A large fortified building.',
  example: 'We visited the stone castle.',
  savedAt: '2026-12-17T10:00:00.000Z',
};

const MEADOW: SavedWordBookmark = {
  bookmarkId: 'bm-2',
  lexemeId: 'ireland:meadow',
  display: 'meadow',
  gridForm: 'MEADOW',
  partOfSpeech: 'noun',
  ipaGB: '/ˈmɛdəʊ/',
  definition: 'A field of grass.',
  example: 'Flowers grew in the meadow.',
  savedAt: '2026-12-17T10:05:00.000Z',
};

describe('vocabulary pure domain', () => {
  it('upserts, detects, updates without clobbering siblings, and removes bookmarks by gridForm', () => {
    expect(hasBookmark([], 'CASTLE')).toBe(false);
    const one = upsertBookmark([], CASTLE);
    const two = upsertBookmark(one, MEADOW);
    expect(two.map((b) => b.gridForm)).toEqual(['MEADOW', 'CASTLE']);
    expect(hasBookmark(two, 'CASTLE')).toBe(true);
    expect(hasBookmark(two, 'HARBOUR')).toBe(false);

    const updated = upsertBookmark(two, { ...CASTLE, definition: 'Updated definition.' });
    expect(updated).toHaveLength(2);
    expect(updated[0]?.definition).toBe('A field of grass.');
    expect(updated[1]?.definition).toBe('Updated definition.');

    const removed = removeBookmark(updated, 'CASTLE');
    expect(removed.map((b) => b.gridForm)).toEqual(['MEADOW']);
    expect(hasBookmark(removed, 'CASTLE')).toBe(false);
    expect(hasBookmark(removed, 'MEADOW')).toBe(true);
  });
});
