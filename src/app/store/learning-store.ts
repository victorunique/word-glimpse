import { create } from 'zustand';
import {
  loadAllBookmarks,
  persistBookmark,
  removeBookmarkRecord,
} from '../../adapters/bookmarks-repository';
import {
  loadAllCustomLists,
  persistCustomList,
  removeCustomListById,
} from '../../adapters/custom-lists-repository';
import type { CustomWordList } from '../../domain/custom-lists/types';
import type { TargetWord } from '../../domain/generator/types';
import {
  hasBookmark,
  removeBookmark,
  upsertBookmark,
  type SavedWordBookmark,
} from '../../domain/learning/vocabulary';

export interface LearningStoreState {
  readonly hydrated: boolean;
  readonly customLists: readonly CustomWordList[];
  readonly bookmarks: readonly SavedWordBookmark[];
  readonly hydrateLearning: () => Promise<void>;
  readonly saveCustomList: (list: CustomWordList) => void;
  readonly deleteCustomList: (listId: string) => void;
  readonly toggleWordBookmark: (word: TargetWord) => boolean;
  readonly removeBookmarkByGridForm: (gridForm: string) => void;
}

type SetState = (partial: Partial<LearningStoreState>) => void;
type GetState = () => LearningStoreState;

function buildBookmarkFromTarget(word: TargetWord): SavedWordBookmark {
  return {
    bookmarkId: `bm-${word.gridForm.toLowerCase()}`,
    lexemeId: word.lexemeId,
    display: word.display,
    gridForm: word.gridForm,
    partOfSpeech: word.partOfSpeech,
    ipaGB: word.ipaGB,
    definition: word.definition,
    example: word.example,
    savedAt: new Date().toISOString(),
  };
}

function handleToggleBookmark(word: TargetWord, get: GetState, set: SetState): boolean {
  const current = get().bookmarks;
  if (hasBookmark(current, word.gridForm)) {
    set({ bookmarks: removeBookmark(current, word.gridForm) });
    void removeBookmarkRecord(word.gridForm);
    return false;
  }
  const nextItem = buildBookmarkFromTarget(word);
  set({ bookmarks: upsertBookmark(current, nextItem) });
  void persistBookmark(nextItem);
  return true;
}

function handleSaveList(list: CustomWordList, get: GetState, set: SetState): void {
  const lists = get().customLists;
  const exists = lists.some((l) => l.listId === list.listId);
  const next = exists ? lists.map((l) => (l.listId === list.listId ? list : l)) : [list, ...lists];
  set({ customLists: next });
  void persistCustomList(list);
}

export const useLearningStore = create<LearningStoreState>((set, get) => ({
  hydrated: false,
  customLists: [],
  bookmarks: [],
  hydrateLearning: async () => {
    const [customLists, bookmarks] = await Promise.all([loadAllCustomLists(), loadAllBookmarks()]);
    set({ hydrated: true, customLists, bookmarks });
  },
  saveCustomList: (list) => { handleSaveList(list, get, set); },
  deleteCustomList: (listId) => {
    set({ customLists: get().customLists.filter((l) => l.listId !== listId) });
    void removeCustomListById(listId);
  },
  toggleWordBookmark: (word) => handleToggleBookmark(word, get, set),
  removeBookmarkByGridForm: (gridForm) => {
    set({ bookmarks: removeBookmark(get().bookmarks, gridForm) });
    void removeBookmarkRecord(gridForm);
  },
}));
