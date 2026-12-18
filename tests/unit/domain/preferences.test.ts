import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  parsePreferencesMirror,
  resolveEffectiveTheme,
  resolveReducedMotion,
} from '../../../src/domain/preferences/preferences';

describe('preferences domain logic', () => {
  it('defines exact default preferences matching PRD and UI-UX specs', () => {
    expect(DEFAULT_PREFERENCES).toEqual({
      appearance: 'system',
      textSize: 'standard',
      colourAssist: false,
      reducedMotion: false,
      sound: true,
    });
  });

  it('resolves effective theme from system or explicit preference', () => {
    expect(resolveEffectiveTheme('system', false)).toBe('light');
    expect(resolveEffectiveTheme('system', true)).toBe('dark');
    expect(resolveEffectiveTheme('light', true)).toBe('light');
    expect(resolveEffectiveTheme('dark', false)).toBe('dark');
  });

  it('activates reduced motion if either user or system prefers it', () => {
    expect(resolveReducedMotion(false, false)).toBe(false);
    expect(resolveReducedMotion(true, false)).toBe(true);
    expect(resolveReducedMotion(false, true)).toBe(true);
    expect(resolveReducedMotion(true, true)).toBe(true);
  });

  it('accepts every valid appearance and textSize literal in mirror JSON', () => {
    for (const appearance of ['system', 'light', 'dark'] as const) {
      for (const textSize of ['standard', 'large', 'extra-large'] as const) {
        const parsed = parsePreferencesMirror(
          JSON.stringify({
            appearance,
            textSize,
            colourAssist: true,
            reducedMotion: true,
            sound: false,
          }),
        );
        expect(parsed).toEqual({
          appearance,
          textSize,
          colourAssist: true,
          reducedMotion: true,
          sound: false,
        });
      }
    }
  });

  it('falls back cleanly on null, empty, non-object, corrupt, or invalid field types', () => {
    expect(parsePreferencesMirror(null)).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferencesMirror('')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferencesMirror('not-json{')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferencesMirror('42')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferencesMirror('null')).toEqual(DEFAULT_PREFERENCES);
    expect(
      parsePreferencesMirror(
        JSON.stringify({
          appearance: 'neon',
          textSize: 'huge',
          colourAssist: 'yes',
          reducedMotion: 1,
          sound: null,
        }),
      ),
    ).toEqual(DEFAULT_PREFERENCES);
  });
});
