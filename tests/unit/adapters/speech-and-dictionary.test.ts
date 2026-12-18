import { describe, expect, it, vi } from 'vitest';
import {
  loadAllBookmarks,
  persistBookmark,
  removeBookmarkRecord,
  resetBookmarksRepositoryCache,
} from '../../../src/adapters/bookmarks-repository';
import {
  loadAllCustomLists,
  persistCustomList,
  removeCustomListById,
  resetCustomListsRepositoryCache,
} from '../../../src/adapters/custom-lists-repository';
import { lookupWordOnline } from '../../../src/adapters/dictionary-client';
import { findLocalBritishVoice, speakBritishWord } from '../../../src/adapters/speech';

describe('speech, dictionary, and learning repositories', () => {
  it('selects only localService en-GB voices and reports clear fallback when unavailable', () => {
    const remoteGb = { localService: false, lang: 'en-GB' } as SpeechSynthesisVoice;
    const localUs = { localService: true, lang: 'en-US' } as SpeechSynthesisVoice;
    const localGb = { localService: true, lang: 'en-GB' } as SpeechSynthesisVoice;
    expect(findLocalBritishVoice([remoteGb, localUs])).toBeNull();
    expect(findLocalBritishVoice([remoteGb, localGb])).toBe(localGb);

    const res = speakBritishWord('kettle');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.message).toContain('No local British English voice');
    }
  });

  it('sends only the requested word to the dictionary endpoint and handles errors/aborts cleanly', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([
        {
          phonetic: '/ˈkɛtəl/',
          meanings: [
            {
              partOfSpeech: 'noun',
              definitions: [{ definition: 'A vessel for boiling water.', example: 'Boil the kettle.' }],
            },
          ],
        },
      ]),
    } as Response);

    const okRes = await lookupWordOnline('kettle', undefined, mockFetch);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0]?.[0]).toBe('https://api.dictionaryapi.dev/api/v2/entries/en/kettle');
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.entry.ipaGB).toBe('/ˈkɛtəl/');
      expect(okRes.entry.definition).toBe('A vessel for boiling water.');
    }

    const failFetch = vi.fn<typeof fetch>().mockResolvedValue({ ok: false } as Response);
    const failRes = await lookupWordOnline('unknownword', undefined, failFetch);
    expect(failRes.ok).toBe(false);
    if (!failRes.ok) { expect(failRes.message).toBe("Couldn't look up this word."); }

    const controller = new AbortController();
    const abortFetch = vi.fn<typeof fetch>().mockRejectedValue(new DOMException('Aborted', 'AbortError'));
    controller.abort();
    const aborted = await lookupWordOnline('kettle', controller.signal, abortFetch);
    expect(aborted.ok).toBe(false);
    if (!aborted.ok) { expect(aborted.aborted).toBe(true); }
  });

  it('gracefully falls back in custom-lists and bookmarks repositories without IndexedDB', async () => {
    resetCustomListsRepositoryCache();
    resetBookmarksRepositoryCache();
    expect(await loadAllCustomLists()).toEqual([]);
    expect(await persistCustomList({ listId: 'l1', name: 'A', entries: [], createdAt: '', updatedAt: '' })).toBe(false);
    expect(await removeCustomListById('l1')).toBe(false);
    expect(await loadAllBookmarks()).toEqual([]);
    expect(await persistBookmark({ bookmarkId: 'b1', lexemeId: 'x', display: 'oak', gridForm: 'OAK', partOfSpeech: 'noun', ipaGB: '', definition: '', example: '', savedAt: '' })).toBe(false);
    expect(await removeBookmarkRecord('OAK')).toBe(false);
  });
});
