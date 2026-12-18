import { DIFFICULTY_ORDER, type DifficultyId } from '../content/difficulty';
import { classifyDailyDate, parseDateKey } from '../daily/calendar-date';
import type { BoardSnapshot, PuzzleSource } from '../generator/types';

export const PUZZLE_SHARE_KIND = 'puzzle';
export const PUZZLE_SHARE_VERSION = '1.0.0';
export const MAX_SHARE_URL_LENGTH = 2000;
const MAX_DECODED_BYTES = 128 * 1024;
const OPEN_ERROR = "This puzzle can't be opened.";
const VALID_SOURCES = new Set<string>(['builtin', 'daily', 'mixed', 'custom']);

export interface SharedCustomWord {
  readonly display: string;
  readonly definition?: string;
  readonly example?: string;
}

export interface SharedPuzzlePayload {
  readonly kind: typeof PUZZLE_SHARE_KIND;
  readonly schemaVersion: typeof PUZZLE_SHARE_VERSION;
  readonly source: PuzzleSource;
  readonly themeIds: readonly string[];
  readonly themeLabel?: string;
  readonly difficulty: DifficultyId;
  readonly seed: string;
  readonly rulesVersion: string;
  readonly generatorVersion: string;
  readonly contentVersion: string;
  readonly dateKey?: string;
  readonly words?: readonly SharedCustomWord[];
}

export interface EncodedPuzzleShare {
  readonly url: string;
  readonly exceedsUrlBudget: boolean;
  readonly jsonFileContent: string;
  readonly includedWords: readonly string[];
}

export type DecodePuzzleResult =
  | { readonly ok: true; readonly payload: SharedPuzzlePayload }
  | { readonly ok: false; readonly message: string };

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) { binary += String.fromCharCode(b); }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(token)) { return null; }
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(token.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) { bytes[i] = binary.charCodeAt(i); }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function extractShareParamFromHash(hash: string): string | null {
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(clean);
  const token = params.get('p');
  return token && token.trim() ? token.trim() : null;
}

function buildCustomWords(snapshot: BoardSnapshot): readonly SharedCustomWord[] {
  return snapshot.targets.map((t) => {
    const entry: { display: string; definition?: string; example?: string } = { display: t.display };
    if (t.definition) { entry.definition = t.definition; }
    if (t.example) { entry.example = t.example; }
    return entry;
  });
}

export function encodePuzzleShare(snapshot: BoardSnapshot, themeLabel: string, origin: string): EncodedPuzzleShare {
  const { spec } = snapshot;
  const isCustom = spec.source === 'custom';
  const base: SharedPuzzlePayload = {
    kind: PUZZLE_SHARE_KIND, schemaVersion: PUZZLE_SHARE_VERSION, source: spec.source,
    themeIds: spec.themeIds, difficulty: spec.difficulty, seed: spec.seed,
    rulesVersion: spec.rulesVersion, generatorVersion: spec.generatorVersion, contentVersion: spec.contentVersion,
    ...(spec.dateKey ? { dateKey: spec.dateKey } : {}),
    ...(isCustom ? { themeLabel, words: buildCustomWords(snapshot) } : {}),
  };
  const url = `${origin.replace(/\/$/, '')}/play#p=${toBase64Url(JSON.stringify(base))}`;
  return {
    url,
    exceedsUrlBudget: url.length > MAX_SHARE_URL_LENGTH,
    jsonFileContent: JSON.stringify(base, null, 2),
    includedWords: isCustom ? snapshot.targets.map((t) => t.display) : [],
  };
}

function isValidHeader(obj: Record<string, unknown>): boolean {
  return (
    obj['kind'] === PUZZLE_SHARE_KIND &&
    obj['schemaVersion'] === PUZZLE_SHARE_VERSION &&
    typeof obj['source'] === 'string' &&
    VALID_SOURCES.has(obj['source'])
  );
}

function isValidCustomWords(obj: Record<string, unknown>): boolean {
  return obj['source'] !== 'custom' || (Array.isArray(obj['words']) && obj['words'].length > 0);
}

function isValidPayloadFields(obj: Record<string, unknown>): boolean {
  if (!isValidHeader(obj) || !isValidCustomWords(obj)) { return false; }
  const diff = obj['difficulty'];
  const diffOk = typeof diff === 'string' && DIFFICULTY_ORDER.includes(diff as DifficultyId);
  const seedOk = typeof obj['seed'] === 'string' && obj['seed'].trim().length > 0;
  return diffOk && seedOk && Array.isArray(obj['themeIds']) && obj['themeIds'].length > 0;
}

function extractJsonText(trimmed: string): string | null {
  if (!trimmed || trimmed.length > MAX_DECODED_BYTES) { return null; }
  const text = trimmed.startsWith('{') ? trimmed : fromBase64Url(trimmed);
  return text && text.length <= MAX_DECODED_BYTES ? text : null;
}

export function decodePuzzleSharePayload(encodedOrJson: string): DecodePuzzleResult {
  const jsonText = extractJsonText(encodedOrJson.trim());
  if (!jsonText) { return { ok: false, message: OPEN_ERROR }; }
  let parsed: unknown;
  try { parsed = JSON.parse(jsonText); } catch { return { ok: false, message: OPEN_ERROR }; }
  if (!parsed || typeof parsed !== 'object' || !isValidPayloadFields(parsed as Record<string, unknown>)) {
    return { ok: false, message: OPEN_ERROR };
  }
  return { ok: true, payload: parsed as SharedPuzzlePayload };
}

export function resolveSharedDailyRouting(
  dateKey: string,
  todayDateKey: string,
): 'today' | 'archive' | 'practice' {
  if (!parseDateKey(dateKey)) { return 'practice'; }
  const classification = classifyDailyDate(dateKey, todayDateKey);
  if (classification === 'today') { return 'today'; }
  if (classification === 'archive') { return 'archive'; }
  return 'practice';
}
