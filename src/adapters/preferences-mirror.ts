import {
  DEFAULT_PREFERENCES,
  parsePreferencesMirror,
  resolveEffectiveTheme,
  resolveReducedMotion,
  type EffectiveTheme,
  type UserPreferences,
} from '../domain/preferences/preferences';

export const PREFERENCES_MIRROR_KEY = 'wordglimpse.preferences.v1';

export function readPreferencesMirror(): UserPreferences {
  try {
    return parsePreferencesMirror(window.localStorage.getItem(PREFERENCES_MIRROR_KEY));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function writePreferencesMirror(prefs: UserPreferences): boolean {
  try {
    window.localStorage.setItem(PREFERENCES_MIRROR_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applyRootThemeAttributes(
  prefs: UserPreferences,
  systemDark: boolean,
  systemReduced: boolean,
): { effectiveTheme: EffectiveTheme; effectiveReducedMotion: boolean } {
  const effectiveTheme = resolveEffectiveTheme(prefs.appearance, systemDark);
  const effectiveReducedMotion = resolveReducedMotion(prefs.reducedMotion, systemReduced);
  const root = document.documentElement;
  root.dataset['theme'] = effectiveTheme;
  root.style.colorScheme = effectiveTheme;
  root.dataset['textSize'] = prefs.textSize;
  root.dataset['colourAssist'] = prefs.colourAssist ? 'on' : 'off';
  root.dataset['motion'] = effectiveReducedMotion ? 'reduced' : 'normal';
  return { effectiveTheme, effectiveReducedMotion };
}
