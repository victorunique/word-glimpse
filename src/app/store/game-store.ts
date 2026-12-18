import { create } from 'zustand';
import { createBrowserClock, type Clock } from '../../adapters/clock';
import { loadAllDailyRecords, loadCreditedDates } from '../../adapters/daily-repository';
import { createGeneratorClient, type GeneratorClient } from '../../adapters/generator-client';
import { loadAllGameResults, recordGameResultIdempotent } from '../../adapters/results-repository';
import {
  loadActiveNormalGame,
  loadProfileMeta,
  saveProfileMeta,
  type SavedNormalGame,
} from '../../adapters/save-repository';
import { playSoundCue } from '../../adapters/sound';
import type { DifficultyId } from '../../domain/content/difficulty';
import type { Lexeme } from '../../domain/content/validator';
import { classifyDailyDate } from '../../domain/daily/calendar-date';
import { makeDailyRecordKey, type DailyRecord } from '../../domain/daily/daily-record';
import { buildDailyPuzzleSpec, resolveDailyThemeId } from '../../domain/daily/schedule';
import {
  applySelection,
  createAttempt,
  isCountdownExpired,
  pauseAttempt,
  restartAttempt,
  resumeAttempt,
  revealAttempt,
  startAttempt,
  timeoutAttempt,
  type AttemptState,
  type GameMode,
  type HintKind,
} from '../../domain/game/attempt';
import { requestHint } from '../../domain/game/hints';
import { buildGameResult, type GameResultRecord } from '../../domain/game/scoring';
import { deduplicateResults } from '../../domain/game/statistics';
import {
  GENERATOR_VERSION,
  RULES_VERSION,
  type BoardSnapshot,
  type CellCoord,
  type PuzzleSpec,
} from '../../domain/generator/types';
import {
  formatThemeLabel,
  getCandidatesForThemes,
  getContentVersion,
  getDailyThemeOrder,
  pickRandomThemeId,
} from '../content-catalog';
import { checkpointGameSlot, settleGameSlot } from './game-store-daily';
import { usePreferencesStore } from './preferences-store';

export interface StartGameRequest {
  readonly themeIds: readonly string[];
  readonly difficulty: DifficultyId;
  readonly mode: GameMode;
  readonly limitMs?: number;
  readonly seed?: string;
  readonly customCandidates?: readonly Lexeme[];
  readonly customThemeLabel?: string;
}

export interface GameStoreState {
  readonly hydrated: boolean;
  readonly storagePersistent: boolean;
  readonly todayDateKey: string;
  readonly lastNormalDifficulty: DifficultyId;
  readonly onboardingDismissed: boolean;
  readonly showOnboarding: boolean;
  readonly themeLabel: string;
  readonly snapshot: BoardSnapshot | null;
  readonly attempt: AttemptState | null;
  readonly normalSave: SavedNormalGame | null;
  readonly dailyRecords: Readonly<Record<string, DailyRecord>>;
  readonly creditedDates: readonly string[];
  readonly results: readonly GameResultRecord[];
  readonly lastResult: GameResultRecord | null;
  readonly generating: boolean;
  readonly generationError: string | null;
  readonly pendingNewGame: StartGameRequest | null;
  readonly statusAnnouncement: string | null;
  readonly startedAtMonotonicMs: number | null;
  readonly displayElapsedMs: number;
  readonly hydrate: () => Promise<void>;
  readonly refreshLocalDate: () => void;
  readonly requestStartGame: (req: StartGameRequest) => Promise<boolean>;
  readonly openDailyChallenge: (dateKey: string, difficulty: DifficultyId, forceReplay?: boolean) => Promise<boolean>;
  readonly resumeNormalGame: () => boolean;
  readonly confirmReplaceGame: () => Promise<boolean>;
  readonly cancelReplaceGame: () => void;
  readonly selectCells: (cells: readonly CellCoord[]) => void;
  readonly useHint: (kind: HintKind, targetGridForm?: string) => boolean;
  readonly revealAnswers: () => void;
  readonly pauseGame: () => void;
  readonly resumeGame: () => void;
  readonly tickTimer: () => void;
  readonly restartSameBoard: () => void;
  readonly dismissOnboarding: () => void;
  readonly reopenOnboarding: () => void;
}

type SetState = (partial: Partial<GameStoreState>) => void;
type GetState = () => GameStoreState;

let activeClock: Clock = createBrowserClock();
let client: GeneratorClient | null = null;

export function setGameStoreClock(customClock: Clock): void {
  activeClock = customClock;
}

function getClient(): GeneratorClient {
  client ??= createGeneratorClient();
  return client;
}

function makeId(prefix: string): string {
  return `${prefix}-${String(activeClock.now().getTime())}-${String(Math.floor(activeClock.monotonicMs() * 1000))}`;
}

function computeElapsed(state: GameStoreState): number {
  if (!state.attempt) { return 0; }
  if (state.attempt.status !== 'playing' || state.startedAtMonotonicMs === null) {
    return state.attempt.activeMs;
  }
  return state.attempt.activeMs + Math.max(0, Math.round(activeClock.monotonicMs() - state.startedAtMonotonicMs));
}

function buildSpec(req: StartGameRequest, resolvedThemeIds: readonly string[]): PuzzleSpec {
  const seed = req.seed ?? makeId('seed');
  const source = req.customCandidates ? 'custom' : resolvedThemeIds.length > 1 ? 'mixed' : 'builtin';
  return {
    puzzleId: `p-${resolvedThemeIds.join('_')}-${req.difficulty}-${seed}`,
    seed,
    source,
    themeIds: resolvedThemeIds,
    difficulty: req.difficulty,
    rulesVersion: RULES_VERSION,
    generatorVersion: GENERATOR_VERSION,
    contentVersion: getContentVersion(),
  };
}

function saveCheckpoint(
  themeLabel: string, snapshot: BoardSnapshot, attempt: AttemptState, get: GetState, set: SetState,
): void {
  const s = get();
  const updated = checkpointGameSlot(themeLabel, snapshot, attempt, {
    normalSave: s.normalSave, dailyRecords: s.dailyRecords, creditedDates: s.creditedDates,
  });
  set({ normalSave: updated.normalSave, dailyRecords: updated.dailyRecords });
  void updated.persistPromise.then((ok) => { set({ storagePersistent: ok }); });
}

function settleFinishedAttempt(
  attempt: AttemptState, snapshot: BoardSnapshot, feedback: string | null, get: GetState, set: SetState,
): void {
  const s = get();
  const record = buildGameResult(attempt, snapshot, activeClock.now().toISOString());
  void recordGameResultIdempotent(record);
  const todayKey = activeClock.localDateKey();
  const slot = settleGameSlot(record, snapshot, todayKey, {
    normalSave: s.normalSave, dailyRecords: s.dailyRecords, creditedDates: s.creditedDates,
  });
  set({
    attempt, results: deduplicateResults([...s.results, record]), lastResult: record,
    ...slot, todayDateKey: todayKey, displayElapsedMs: attempt.activeMs,
    startedAtMonotonicMs: null, statusAnnouncement: feedback,
  });
}

function enforceCutoff(get: GetState, set: SetState): boolean {
  const s = get();
  if (!s.snapshot || !s.attempt || s.attempt.status !== 'playing') { return false; }
  const elapsed = computeElapsed(s);
  if (!isCountdownExpired(elapsed, s.attempt.limitMs)) { return false; }
  const timedOut = timeoutAttempt(s.attempt);
  playSoundCue('miss', usePreferencesStore.getState().preferences.sound);
  settleFinishedAttempt(timedOut, s.snapshot, "Time's up.", get, set);
  return true;
}

function pauseActiveGame(get: GetState, set: SetState): void {
  if (enforceCutoff(get, set)) { return; }
  const s = get();
  if (!s.snapshot || !s.attempt || s.attempt.status !== 'playing') { return; }
  const delta = s.startedAtMonotonicMs === null ? 0 : activeClock.monotonicMs() - s.startedAtMonotonicMs;
  const paused = pauseAttempt(s.attempt, delta);
  set({ attempt: paused, startedAtMonotonicMs: null, displayElapsedMs: paused.activeMs });
  saveCheckpoint(s.themeLabel, s.snapshot, paused, get, set);
}

function commitNormalBoard(
  req: StartGameRequest,
  resolvedThemeIds: readonly string[],
  snap: BoardSnapshot,
  get: GetState,
  set: SetState,
): void {
  const fresh = startAttempt(createAttempt(snap, makeId('att'), req.mode, req.limitMs));
  const label = req.customThemeLabel ?? formatThemeLabel(resolvedThemeIds);
  set({
    generating: false, pendingNewGame: null, themeLabel: label, snapshot: snap,
    attempt: fresh, lastResult: null, lastNormalDifficulty: req.difficulty,
    startedAtMonotonicMs: activeClock.monotonicMs(), displayElapsedMs: 0,
    statusAnnouncement: `${label} ${req.difficulty} puzzle ready.`,
  });
  saveCheckpoint(label, snap, fresh, get, set);
  void saveProfileMeta({ lastNormalDifficulty: req.difficulty, onboardingDismissed: get().onboardingDismissed });
}

async function runNormalGeneration(req: StartGameRequest, get: GetState, set: SetState): Promise<boolean> {
  pauseActiveGame(get, set);
  const resolvedThemeIds =
    req.themeIds.length > 0 ? req.themeIds : [pickRandomThemeId(activeClock.now().getTime())];
  const candidates = req.customCandidates ?? getCandidatesForThemes(resolvedThemeIds);
  set({ generating: true, generationError: null });
  const response = await getClient().generate(buildSpec(req, resolvedThemeIds), candidates);
  if (response.cancelled) { set({ generating: false }); return false; }
  if (!response.result.ok) { set({ generating: false, generationError: response.result.message }); return false; }
  commitNormalBoard(req, resolvedThemeIds, response.result.snapshot, get, set);
  return true;
}

function loadPausedSave(save: SavedNormalGame, set: SetState): void {
  const paused = pauseAttempt(save.attempt, 0);
  set({
    generating: false, generationError: null, themeLabel: save.themeLabel,
    snapshot: save.snapshot, attempt: paused, lastResult: null,
    displayElapsedMs: paused.activeMs, startedAtMonotonicMs: null,
    statusAnnouncement: null,
  });
}

function commitDailyBoard(themeId: string, difficulty: DifficultyId, snap: BoardSnapshot, get: GetState, set: SetState): void {
  const fresh = startAttempt(createAttempt(snap, makeId('att'), 'daily'));
  const label = formatThemeLabel([themeId]);
  set({
    generating: false, themeLabel: label, snapshot: snap, attempt: fresh,
    lastResult: null, startedAtMonotonicMs: activeClock.monotonicMs(), displayElapsedMs: 0,
    statusAnnouncement: `${label} ${difficulty} daily challenge ready.`,
  });
  saveCheckpoint(label, snap, fresh, get, set);
}

async function runDailyOpen(
  dateKey: string, difficulty: DifficultyId, forceReplay: boolean, get: GetState, set: SetState,
): Promise<boolean> {
  pauseActiveGame(get, set);
  const existing = get().dailyRecords[makeDailyRecordKey(dateKey, difficulty)];
  if (!forceReplay && existing?.activeSave && existing.activeSave.attempt.status !== 'finished') {
    loadPausedSave(existing.activeSave, set);
    return true;
  }
  const classification = classifyDailyDate(dateKey, activeClock.localDateKey());
  if (classification === 'expired' || classification === 'future') {
    set({ generationError: 'This daily challenge is outside the 30-day archive window.' });
    return false;
  }
  const themeId = resolveDailyThemeId(dateKey, getDailyThemeOrder());
  set({ generating: true, generationError: null, todayDateKey: activeClock.localDateKey() });
  const spec = buildDailyPuzzleSpec(dateKey, difficulty, themeId, getContentVersion());
  const response = await getClient().generate(spec, getCandidatesForThemes([themeId]));
  if (response.cancelled) { set({ generating: false }); return false; }
  if (!response.result.ok) { set({ generating: false, generationError: response.result.message }); return false; }
  commitDailyBoard(themeId, difficulty, response.result.snapshot, get, set);
  return true;
}

function playFeedbackCue(outcome: string, finished: boolean): void {
  const soundOn = usePreferencesStore.getState().preferences.sound;
  if (finished) { playSoundCue('complete', soundOn); return; }
  if (outcome === 'found') { playSoundCue('found', soundOn); return; }
  if (outcome === 'miss' || outcome === 'reversed') { playSoundCue('miss', soundOn); }
}

function handleSelection(cells: readonly CellCoord[], get: GetState, set: SetState): void {
  if (enforceCutoff(get, set)) { return; }
  const s = get();
  if (!s.snapshot || !s.attempt) { return; }
  const transition = applySelection(s.attempt, s.snapshot, cells);
  if (transition.outcome === 'ignored') { return; }
  const elapsed = computeElapsed(s);
  const finished = transition.attempt.status === 'finished';
  playFeedbackCue(transition.outcome, finished);
  if (finished) {
    settleFinishedAttempt({ ...transition.attempt, activeMs: elapsed }, s.snapshot, transition.feedback, get, set);
    return;
  }
  set({ attempt: transition.attempt, displayElapsedMs: elapsed, statusAnnouncement: transition.feedback });
  saveCheckpoint(s.themeLabel, s.snapshot, transition.attempt, get, set);
}

function handleHint(kind: HintKind, targetGridForm: string | undefined, get: GetState, set: SetState): boolean {
  if (enforceCutoff(get, set)) { return false; }
  const s = get();
  if (!s.snapshot || !s.attempt) { return false; }
  const seed = Math.floor(activeClock.monotonicMs() * 1000) + s.attempt.hintsUsed * 31;
  const res = requestHint(s.attempt, s.snapshot, kind, seed, targetGridForm);
  if (!res.ok) { set({ statusAnnouncement: res.message }); return false; }
  set({
    attempt: res.attempt,
    statusAnnouncement: `Hint revealed at row ${String(res.marker.cell.row + 1)}, column ${String(res.marker.cell.col + 1)}.`,
  });
  saveCheckpoint(s.themeLabel, s.snapshot, res.attempt, get, set);
  return true;
}

function handleReveal(get: GetState, set: SetState): void {
  if (enforceCutoff(get, set)) { return; }
  const s = get();
  if (!s.snapshot || !s.attempt || s.attempt.status === 'finished') { return; }
  const revealed = revealAttempt(s.attempt, s.snapshot, computeElapsed(s));
  const msg = `${String(revealed.foundWords.length)} found, ${String(revealed.revealedWords.length)} revealed.`;
  settleFinishedAttempt(revealed, s.snapshot, msg, get, set);
}

function buildRestoredNormalPatch(save: SavedNormalGame | null): Partial<GameStoreState> {
  if (!save) {
    return { normalSave: null, themeLabel: '', snapshot: null, attempt: null, displayElapsedMs: 0 };
  }
  const restored = pauseAttempt(save.attempt, 0);
  return {
    normalSave: { ...save, attempt: restored },
    themeLabel: save.themeLabel,
    snapshot: save.snapshot,
    attempt: restored,
    displayElapsedMs: restored.activeMs,
  };
}

async function hydrateStore(set: SetState): Promise<void> {
  const [{ persistent, save }, meta, results, dailyRecords, creditedDates] = await Promise.all([
    loadActiveNormalGame(), loadProfileMeta(), loadAllGameResults(), loadAllDailyRecords(), loadCreditedDates(),
  ]);
  set({
    hydrated: true, storagePersistent: persistent, todayDateKey: activeClock.localDateKey(),
    results: deduplicateResults(results), dailyRecords, creditedDates,
    lastNormalDifficulty: meta.lastNormalDifficulty, onboardingDismissed: meta.onboardingDismissed,
    showOnboarding: !meta.onboardingDismissed, startedAtMonotonicMs: null,
    ...buildRestoredNormalPatch(save),
  });
}

function restartActiveBoard(get: GetState, set: SetState): void {
  const s = get();
  if (!s.snapshot || !s.attempt) { return; }
  const fresh = restartAttempt(s.snapshot, makeId('att'), s.attempt.mode, s.attempt.limitMs);
  set({
    attempt: fresh, lastResult: null, startedAtMonotonicMs: activeClock.monotonicMs(),
    displayElapsedMs: 0, statusAnnouncement: 'Board restarted.',
  });
  saveCheckpoint(s.themeLabel, s.snapshot, fresh, get, set);
}

function resumeStoredNormal(get: GetState, set: SetState): boolean {
  const s = get();
  if (!s.normalSave || s.normalSave.attempt.status === 'finished') { return false; }
  if (s.attempt && s.attempt.mode !== 'daily' && s.attempt.status !== 'finished') { return true; }
  pauseActiveGame(get, set);
  const latest = get().normalSave;
  if (!latest) { return false; }
  loadPausedSave(latest, set);
  return true;
}

const INITIAL_DATA = {
  hydrated: false, storagePersistent: true, todayDateKey: activeClock.localDateKey(),
  lastNormalDifficulty: 'medium' as DifficultyId, onboardingDismissed: false, showOnboarding: false,
  themeLabel: '', snapshot: null, attempt: null, normalSave: null,
  dailyRecords: {} as Readonly<Record<string, DailyRecord>>, creditedDates: [] as readonly string[],
  results: [] as readonly GameResultRecord[], lastResult: null, generating: false, generationError: null,
  pendingNewGame: null, statusAnnouncement: null, startedAtMonotonicMs: null, displayElapsedMs: 0,
};

function buildStoreActions(set: SetState, get: GetState): Omit<GameStoreState, keyof typeof INITIAL_DATA> {
  return {
    hydrate: () => hydrateStore(set),
    refreshLocalDate: () => { const n = activeClock.localDateKey(); if (n !== get().todayDateKey) { set({ todayDateKey: n }); } },
    requestStartGame: async (req) => {
      if (get().normalSave && get().normalSave?.attempt.status !== 'finished') { set({ pendingNewGame: req }); return false; }
      return runNormalGeneration(req, get, set);
    },
    openDailyChallenge: (dateKey, difficulty, forceReplay = false) => runDailyOpen(dateKey, difficulty, forceReplay, get, set),
    resumeNormalGame: () => resumeStoredNormal(get, set),
    confirmReplaceGame: async () => { const p = get().pendingNewGame; return p ? runNormalGeneration(p, get, set) : false; },
    cancelReplaceGame: () => { set({ pendingNewGame: null }); },
    selectCells: (cells) => { handleSelection(cells, get, set); },
    useHint: (kind, target) => handleHint(kind, target, get, set),
    revealAnswers: () => { handleReveal(get, set); },
    pauseGame: () => { pauseActiveGame(get, set); },
    resumeGame: () => { const a = get().attempt; if (a?.status === 'paused') { set({ attempt: resumeAttempt(a), startedAtMonotonicMs: activeClock.monotonicMs() }); } },
    tickTimer: () => { if (!enforceCutoff(get, set)) { set({ displayElapsedMs: computeElapsed(get()) }); } },
    restartSameBoard: () => { restartActiveBoard(get, set); },
    dismissOnboarding: () => { set({ onboardingDismissed: true, showOnboarding: false }); void saveProfileMeta({ lastNormalDifficulty: get().lastNormalDifficulty, onboardingDismissed: true }); },
    reopenOnboarding: () => { set({ showOnboarding: true }); },
  };
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  ...INITIAL_DATA,
  ...buildStoreActions(set, get),
}));
