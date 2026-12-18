import { create } from 'zustand';
import {
  applyRootThemeAttributes,
  getSystemPrefersDark,
  getSystemReducedMotion,
  readPreferencesMirror,
  writePreferencesMirror,
} from '../../adapters/preferences-mirror';
import type {
  AppearancePreference,
  EffectiveTheme,
  TextSizePreference,
  UserPreferences,
} from '../../domain/preferences/preferences';

export interface PreferencesState {
  readonly preferences: UserPreferences;
  readonly effectiveTheme: EffectiveTheme;
  readonly effectiveReducedMotion: boolean;
  readonly systemPrefersDark: boolean;
  readonly systemReducedMotion: boolean;
  readonly setAppearance: (appearance: AppearancePreference) => void;
  readonly toggleQuickTheme: () => void;
  readonly setTextSize: (textSize: TextSizePreference) => void;
  readonly setColourAssist: (enabled: boolean) => void;
  readonly setReducedMotion: (enabled: boolean) => void;
  readonly setSound: (enabled: boolean) => void;
  readonly syncSystemMedia: (dark: boolean, reducedMotion: boolean) => void;
}

type PrefsSnapshot = Pick<
  PreferencesState,
  'preferences' | 'effectiveTheme' | 'effectiveReducedMotion' | 'systemPrefersDark' | 'systemReducedMotion'
>;

function commitUpdate(
  nextPrefs: UserPreferences,
  systemDark: boolean,
  systemReduced: boolean,
): PrefsSnapshot {
  writePreferencesMirror(nextPrefs);
  const applied = applyRootThemeAttributes(nextPrefs, systemDark, systemReduced);
  return {
    preferences: nextPrefs,
    effectiveTheme: applied.effectiveTheme,
    effectiveReducedMotion: applied.effectiveReducedMotion,
    systemPrefersDark: systemDark,
    systemReducedMotion: systemReduced,
  };
}

function createInitialSnapshot(): PrefsSnapshot {
  const prefs = readPreferencesMirror();
  const dark = getSystemPrefersDark();
  const reduced = getSystemReducedMotion();
  const applied = applyRootThemeAttributes(prefs, dark, reduced);
  return {
    preferences: prefs,
    effectiveTheme: applied.effectiveTheme,
    effectiveReducedMotion: applied.effectiveReducedMotion,
    systemPrefersDark: dark,
    systemReducedMotion: reduced,
  };
}

function patchPrefs(
  get: () => PreferencesState,
  set: (partial: Partial<PreferencesState>) => void,
  patch: Partial<UserPreferences>,
): void {
  const s = get();
  set(commitUpdate({ ...s.preferences, ...patch }, s.systemPrefersDark, s.systemReducedMotion));
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  ...createInitialSnapshot(),
  setAppearance: (appearance) => { patchPrefs(get, set, { appearance }); },
  toggleQuickTheme: () => {
    const next: AppearancePreference = get().effectiveTheme === 'dark' ? 'light' : 'dark';
    patchPrefs(get, set, { appearance: next });
  },
  setTextSize: (textSize) => { patchPrefs(get, set, { textSize }); },
  setColourAssist: (colourAssist) => { patchPrefs(get, set, { colourAssist }); },
  setReducedMotion: (reducedMotion) => { patchPrefs(get, set, { reducedMotion }); },
  setSound: (sound) => { patchPrefs(get, set, { sound }); },
  syncSystemMedia: (dark, reduced) => {
    const applied = applyRootThemeAttributes(get().preferences, dark, reduced);
    set({
      systemPrefersDark: dark,
      systemReducedMotion: reduced,
      effectiveTheme: applied.effectiveTheme,
      effectiveReducedMotion: applied.effectiveReducedMotion,
    });
  },
}));
