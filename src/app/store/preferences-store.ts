import { create } from 'zustand';
import {
  applyRootThemeAttributes,
  getSystemReducedMotion,
  readPreferencesMirror,
  writePreferencesMirror,
} from '../../adapters/preferences-mirror';
import type {
  TextSizePreference,
  UserPreferences,
} from '../../domain/preferences/preferences';

export interface PreferencesState {
  readonly preferences: UserPreferences;
  readonly effectiveReducedMotion: boolean;
  readonly systemReducedMotion: boolean;
  readonly setTextSize: (textSize: TextSizePreference) => void;
  readonly setColourAssist: (enabled: boolean) => void;
  readonly setReducedMotion: (enabled: boolean) => void;
  readonly setSound: (enabled: boolean) => void;
  readonly syncSystemMedia: (reducedMotion: boolean) => void;
}

type PrefsSnapshot = Pick<
  PreferencesState,
  'preferences' | 'effectiveReducedMotion' | 'systemReducedMotion'
>;

function commitUpdate(nextPrefs: UserPreferences, systemReduced: boolean): PrefsSnapshot {
  writePreferencesMirror(nextPrefs);
  const applied = applyRootThemeAttributes(nextPrefs, systemReduced);
  return {
    preferences: nextPrefs,
    effectiveReducedMotion: applied.effectiveReducedMotion,
    systemReducedMotion: systemReduced,
  };
}

function createInitialSnapshot(): PrefsSnapshot {
  const prefs = readPreferencesMirror();
  const reduced = getSystemReducedMotion();
  const applied = applyRootThemeAttributes(prefs, reduced);
  return {
    preferences: prefs,
    effectiveReducedMotion: applied.effectiveReducedMotion,
    systemReducedMotion: reduced,
  };
}

function patchPrefs(
  get: () => PreferencesState,
  set: (partial: Partial<PreferencesState>) => void,
  patch: Partial<UserPreferences>,
): void {
  const s = get();
  set(commitUpdate({ ...s.preferences, ...patch }, s.systemReducedMotion));
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  ...createInitialSnapshot(),
  setTextSize: (textSize) => { patchPrefs(get, set, { textSize }); },
  setColourAssist: (colourAssist) => { patchPrefs(get, set, { colourAssist }); },
  setReducedMotion: (reducedMotion) => { patchPrefs(get, set, { reducedMotion }); },
  setSound: (sound) => { patchPrefs(get, set, { sound }); },
  syncSystemMedia: (reduced) => {
    const applied = applyRootThemeAttributes(get().preferences, reduced);
    set({
      systemReducedMotion: reduced,
      effectiveReducedMotion: applied.effectiveReducedMotion,
    });
  },
}));
