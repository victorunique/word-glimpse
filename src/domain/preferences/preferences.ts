export type AppearancePreference = 'system' | 'light' | 'dark';
export type EffectiveTheme = 'light' | 'dark';
export type TextSizePreference = 'standard' | 'large' | 'extra-large';

export interface UserPreferences {
  readonly appearance: AppearancePreference;
  readonly textSize: TextSizePreference;
  readonly colourAssist: boolean;
  readonly reducedMotion: boolean;
  readonly sound: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  appearance: 'system',
  textSize: 'standard',
  colourAssist: false,
  reducedMotion: false,
  sound: true,
};

const VALID_APPEARANCES = new Set<string>(['system', 'light', 'dark']);
const VALID_TEXT_SIZES = new Set<string>(['standard', 'large', 'extra-large']);

export function resolveEffectiveTheme(
  appearance: AppearancePreference,
  systemPrefersDark: boolean,
): EffectiveTheme {
  if (appearance === 'system') {
    return systemPrefersDark ? 'dark' : 'light';
  }
  return appearance;
}

export function resolveReducedMotion(
  userReducedMotion: boolean,
  systemReducedMotion: boolean,
): boolean {
  return userReducedMotion || systemReducedMotion;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickString<T extends string>(
  value: unknown,
  allowed: ReadonlySet<string>,
  fallback: T,
): T {
  return typeof value === 'string' && allowed.has(value) ? (value as T) : fallback;
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function extractPreferences(data: Record<string, unknown>): UserPreferences {
  return {
    appearance: pickString(data['appearance'], VALID_APPEARANCES, DEFAULT_PREFERENCES.appearance),
    textSize: pickString(data['textSize'], VALID_TEXT_SIZES, DEFAULT_PREFERENCES.textSize),
    colourAssist: pickBoolean(data['colourAssist'], DEFAULT_PREFERENCES.colourAssist),
    reducedMotion: pickBoolean(data['reducedMotion'], DEFAULT_PREFERENCES.reducedMotion),
    sound: pickBoolean(data['sound'], DEFAULT_PREFERENCES.sound),
  };
}

export function parsePreferencesMirror(raw: string | null): UserPreferences {
  if (!raw) {
    return DEFAULT_PREFERENCES;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? extractPreferences(parsed) : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}
