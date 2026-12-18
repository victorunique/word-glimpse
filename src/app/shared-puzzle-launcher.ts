import type { Lexeme } from '../domain/content/validator';
import { normaliseWord } from '../domain/normaliser/normaliser';
import {
  decodePuzzleSharePayload,
  extractShareParamFromHash,
  resolveSharedDailyRouting,
  type SharedPuzzlePayload,
} from '../domain/share/puzzle-codec';
import { findBuiltinLexemeByGridForm } from './content-catalog';
import { useGameStore } from './store/game-store';

function buildCustomCandidates(payload: SharedPuzzlePayload): Lexeme[] {
  const result: Lexeme[] = [];
  (payload.words ?? []).forEach((w, idx) => {
    const norm = normaliseWord(w.display, idx + 1);
    if (!norm.ok) { return; }
    const builtin = findBuiltinLexemeByGridForm(norm.gridForm);
    result.push({
      lexemeId: `shared:${norm.gridForm.toLowerCase()}:${String(idx)}`,
      display: norm.display,
      gridForm: norm.gridForm,
      partOfSpeech: builtin ? builtin.partOfSpeech : 'noun',
      ipaGB: builtin ? builtin.ipaGB : '',
      definition: w.definition ?? (builtin ? builtin.definition : ''),
      example: w.example ?? (builtin ? builtin.example : ''),
      sourceRef: 'shared-puzzle',
    });
  });
  return result;
}

export async function launchDecodedSharedPuzzle(payload: SharedPuzzlePayload): Promise<boolean> {
  const store = useGameStore.getState();
  if (payload.source === 'daily' && payload.dateKey) {
    const routing = resolveSharedDailyRouting(payload.dateKey, store.todayDateKey);
    if (routing === 'today' || routing === 'archive') {
      return store.openDailyChallenge(payload.dateKey, payload.difficulty, false);
    }
  }
  const baseReq = { themeIds: payload.themeIds, difficulty: payload.difficulty, mode: 'classic' as const, seed: payload.seed };
  if (payload.source === 'custom') {
    return store.requestStartGame({ ...baseReq, customCandidates: buildCustomCandidates(payload), customThemeLabel: payload.themeLabel ?? 'Shared Puzzle' });
  }
  return store.requestStartGame(baseReq);
}

export async function tryLaunchSharedPuzzleFromLocation(): Promise<{
  readonly attempted: boolean;
  readonly opened: boolean;
  readonly error: string | null;
}> {
  if (typeof window === 'undefined') { return { attempted: false, opened: false, error: null }; }
  const token = extractShareParamFromHash(window.location.hash);
  if (!token) { return { attempted: false, opened: false, error: null }; }
  const decoded = decodePuzzleSharePayload(token);
  if (!decoded.ok) { return { attempted: true, opened: false, error: decoded.message }; }
  const opened = await launchDecodedSharedPuzzle(decoded.payload);
  return { attempted: true, opened, error: opened ? null : "This puzzle can't be opened." };
}
