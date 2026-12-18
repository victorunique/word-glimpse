export interface OnlineDictionaryEntry {
  readonly ipaGB: string;
  readonly partOfSpeech: string;
  readonly definition: string;
  readonly example: string;
}

export type OnlineLookupResult =
  | { readonly ok: true; readonly entry: OnlineDictionaryEntry }
  | { readonly ok: false; readonly message: string; readonly aborted?: boolean };

const DICTIONARY_ENDPOINT = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const TIMEOUT_MS = 6000;
const FALLBACK_ERROR = "Couldn't look up this word.";

interface ApiPhonetic { readonly text?: string; }
interface ApiDefinition { readonly definition?: string; readonly example?: string; }
interface ApiMeaning { readonly partOfSpeech?: string; readonly definitions?: readonly ApiDefinition[]; }
interface ApiWordItem {
  readonly phonetic?: string;
  readonly phonetics?: readonly ApiPhonetic[];
  readonly meanings?: readonly ApiMeaning[];
}

function extractIpa(item: ApiWordItem): string {
  if (item.phonetic) { return item.phonetic; }
  const found = item.phonetics?.find((p) => Boolean(p.text));
  return found?.text ?? '';
}

function extractFirstMeaning(first: ApiWordItem): { readonly pos: string; readonly def: ApiDefinition } | null {
  const meaning = first.meanings?.[0];
  const def = meaning?.definitions?.[0];
  if (!meaning || !def?.definition) { return null; }
  return { pos: meaning.partOfSpeech ?? 'noun', def };
}

function extractEntry(payload: unknown): OnlineDictionaryEntry | null {
  if (!Array.isArray(payload) || payload.length === 0) { return null; }
  const first = payload[0] as ApiWordItem | undefined;
  if (!first) { return null; }
  const found = extractFirstMeaning(first);
  if (!found?.def.definition) { return null; }
  return {
    ipaGB: extractIpa(first),
    partOfSpeech: found.pos,
    definition: found.def.definition,
    example: found.def.example ?? '',
  };
}

function makeAbortResult(aborted: boolean): OnlineLookupResult {
  return aborted ? { ok: false, message: FALLBACK_ERROR, aborted: true } : { ok: false, message: FALLBACK_ERROR };
}

export async function lookupWordOnline(
  word: string,
  externalSignal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<OnlineLookupResult> {
  const trimmed = word.trim();
  if (!trimmed) { return { ok: false, message: FALLBACK_ERROR }; }
  const controller = new AbortController();
  const onAbort = (): void => { controller.abort(); };
  externalSignal?.addEventListener('abort', onAbort, { once: true });
  const timer = globalThis.setTimeout(() => { controller.abort(); }, TIMEOUT_MS);
  try {
    const res = await fetcher(`${DICTIONARY_ENDPOINT}${encodeURIComponent(trimmed)}`, { method: 'GET', signal: controller.signal });
    if (!res.ok) { return { ok: false, message: FALLBACK_ERROR }; }
    const entry = extractEntry(await res.json());
    return entry ? { ok: true, entry } : { ok: false, message: FALLBACK_ERROR };
  } catch {
    return makeAbortResult(Boolean(externalSignal?.aborted));
  } finally {
    globalThis.clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}
