import type { DifficultyId } from '../domain/content/difficulty';
import type { AttemptState } from '../domain/game/attempt';
import type { BoardSnapshot } from '../domain/generator/types';
import { openAppStorage, type StorageHandle } from './storage';

export interface SavedNormalGame {
  readonly themeLabel: string;
  readonly snapshot: BoardSnapshot;
  readonly attempt: AttemptState;
}

export interface ProfileMeta {
  readonly lastNormalDifficulty: DifficultyId;
  readonly onboardingDismissed: boolean;
}

const ACTIVE_SAVE_KEY = 'normal-active';
const PROFILE_META_KEY = 'profile-meta';

const DEFAULT_META: ProfileMeta = {
  lastNormalDifficulty: 'medium',
  onboardingDismissed: false,
};

let cachedHandle: Promise<StorageHandle> | null = null;

function getStorage(): Promise<StorageHandle> {
  if (!cachedHandle) {
    cachedHandle = openAppStorage();
  }
  return cachedHandle;
}

export function resetSaveRepositoryCache(): void {
  cachedHandle = null;
}

export async function loadActiveNormalGame(): Promise<{
  readonly persistent: boolean;
  readonly save: SavedNormalGame | null;
}> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return { persistent: false, save: null };
  }
  try {
    const raw: unknown = await handle.db.get('attempts', ACTIVE_SAVE_KEY);
    return { persistent: true, save: (raw as SavedNormalGame | undefined) ?? null };
  } catch {
    return { persistent: false, save: null };
  }
}

export async function persistActiveNormalGame(save: SavedNormalGame): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return false;
  }
  try {
    await handle.db.put('attempts', save, ACTIVE_SAVE_KEY);
    await handle.db.put('snapshots', save.snapshot, save.snapshot.spec.puzzleId);
    return true;
  } catch {
    return false;
  }
}

export async function clearActiveNormalGame(): Promise<void> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return;
  }
  try {
    await handle.db.delete('attempts', ACTIVE_SAVE_KEY);
  } catch {
    /* Non-fatal cleanup error */
  }
}

export async function loadProfileMeta(): Promise<ProfileMeta> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return DEFAULT_META;
  }
  try {
    const raw: unknown = await handle.db.get('profile', PROFILE_META_KEY);
    const parsed = raw as Partial<ProfileMeta> | undefined;
    return {
      lastNormalDifficulty: parsed?.lastNormalDifficulty ?? DEFAULT_META.lastNormalDifficulty,
      onboardingDismissed: parsed?.onboardingDismissed ?? DEFAULT_META.onboardingDismissed,
    };
  } catch {
    return DEFAULT_META;
  }
}

export async function saveProfileMeta(meta: ProfileMeta): Promise<boolean> {
  const handle = await getStorage();
  if (!handle.persistent || !handle.db) {
    return false;
  }
  try {
    await handle.db.put('profile', meta, PROFILE_META_KEY);
    return true;
  } catch {
    return false;
  }
}
