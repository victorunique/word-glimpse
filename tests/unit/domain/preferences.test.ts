import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  parsePreferencesMirror,
  resolveReducedMotion,
} from '../../../src/domain/preferences/preferences';

describe('preferences domain logic', () => {
  it('defines exact default preferences for single unified theme', () => {
    expect(DEFAULT_PREFERENCES).toEqual({
      textSize: 'standard',
      colourAssist: false,
      reducedMotion: false,
      sound: true,
    });
  });

  it('activates reduced motion if either user or system prefers it', () => {
    expect(resolveReducedMotion(false, false)).toBe(false);
    expect(resolveReducedMotion(true, false)).toBe(true);
    expect(resolveReducedMotion(false, true)).toBe(true);
    expect(resolveReducedMotion(true, true)).toBe(true);
  });

  it('accepts every valid textSize literal and safely ignores legacy appearance fields', () => {
    for (const textSize of ['standard', 'large', 'extra-large'] as const) {
      const parsed = parsePreferencesMirror(
        JSON.stringify({
          appearance: 'dark',
          textSize,
          colourAssist: true,
          reducedMotion: true,
          sound: false,
        }),
      );
      expect(parsed).toEqual({
        textSize,
        colourAssist: true,
        reducedMotion: true,
        sound: false,
      });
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
          textSize: 'huge',
          colourAssist: 'yes',
          reducedMotion: 1,
          sound: null,
        }),
      ),
    ).toEqual(DEFAULT_PREFERENCES);
  });
});
