import {
  DEFAULT_PREFERENCES,
  parsePreferencesMirror,
  resolveReducedMotion,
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

export function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applyRootThemeAttributes(
  prefs: UserPreferences,
  systemReduced: boolean,
): { effectiveReducedMotion: boolean } {
  const effectiveReducedMotion = resolveReducedMotion(prefs.reducedMotion, systemReduced);
  const root = document.documentElement;
  root.style.colorScheme = 'light';
  root.dataset['textSize'] = prefs.textSize;
  root.dataset['colourAssist'] = prefs.colourAssist ? 'on' : 'off';
  root.dataset['motion'] = effectiveReducedMotion ? 'reduced' : 'normal';
  return { effectiveReducedMotion };
}
