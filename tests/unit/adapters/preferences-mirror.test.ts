import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyRootThemeAttributes,
  getSystemPrefersDark,
  getSystemReducedMotion,
  PREFERENCES_MIRROR_KEY,
  readPreferencesMirror,
  writePreferencesMirror,
} from '../../../src/adapters/preferences-mirror';
import { DEFAULT_PREFERENCES } from '../../../src/domain/preferences/preferences';

describe('preferences mirror adapter', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('round-trips preferences through localStorage mirror', () => {
    const custom = {
      ...DEFAULT_PREFERENCES,
      appearance: 'dark' as const,
      textSize: 'large' as const,
      colourAssist: true,
    };
    expect(writePreferencesMirror(custom)).toBe(true);
    expect(window.localStorage.getItem(PREFERENCES_MIRROR_KEY)).toBeTruthy();
    expect(readPreferencesMirror()).toEqual(custom);
  });

  it('handles storage read/write exceptions gracefully', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(writePreferencesMirror(DEFAULT_PREFERENCES)).toBe(false);
    expect(readPreferencesMirror()).toEqual(DEFAULT_PREFERENCES);
    setSpy.mockRestore();
    getSpy.mockRestore();
  });

  it('applies semantic root dataset and color-scheme attributes', () => {
    const res = applyRootThemeAttributes(
      { ...DEFAULT_PREFERENCES, appearance: 'system', textSize: 'extra-large', colourAssist: true },
      true,
      true,
    );
    expect(res).toEqual({ effectiveTheme: 'dark', effectiveReducedMotion: true });
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(document.documentElement.dataset['textSize']).toBe('extra-large');
    expect(document.documentElement.dataset['colourAssist']).toBe('on');
    expect(document.documentElement.dataset['motion']).toBe('reduced');
  });

  it('reads matchMedia safely when unavailable or mocked', () => {
    expect(getSystemPrefersDark()).toBe(false);
    expect(getSystemReducedMotion()).toBe(false);
  });
});
