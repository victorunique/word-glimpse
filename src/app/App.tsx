import { useEffect, useState, type ReactElement } from 'react';
import { pwaController } from '../adapters/pwa';
import {
  DIFFICULTY_ORDER,
  getDifficultySpec,
  type DifficultyId,
} from '../domain/content/difficulty';
import type { GameMode } from '../domain/game/attempt';
import { GamePage } from '../features/board/GamePage';
import { WordListsPage } from '../features/custom-lists/WordListsPage';
import { DailyCalendarPage } from '../features/daily/DailyCalendarPage';
import { HelpFaqPage } from '../features/help/HelpFaqPage';
import { OnboardingModal } from '../features/help/OnboardingModal';
import { HomePage } from '../features/home/HomePage';
import { VocabularyPage } from '../features/learning/VocabularyPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { PuzzleSetupPage } from '../features/setup/PuzzleSetupPage';
import { ReplaceGameDialog } from '../features/setup/ReplaceGameDialog';
import { StatisticsPage } from '../features/stats/StatisticsPage';
import { AppShell, type ShellRoute } from './AppShell';
import { tryLaunchSharedPuzzleFromLocation } from './shared-puzzle-launcher';
import { useGameStore } from './store/game-store';
import { useLearningStore } from './store/learning-store';
import { ThemeProvider } from './ThemeProvider';

const VALID_MODES = new Set<string>(['classic', 'zen', 'stopwatch', 'countdown']);

function parseCountdownLimit(mode: GameMode, raw: string | null): number | undefined {
  if (mode !== 'countdown' || !raw) { return undefined; }
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseLaunchQuery(): { themeId: string; difficulty: DifficultyId; seed: string; mode: GameMode; limitMs?: number } | null {
  if (typeof window === 'undefined') { return null; }
  const params = new URLSearchParams(window.location.search);
  const themeId = params.get('theme');
  const diff = params.get('difficulty');
  const seed = params.get('seed');
  if (!themeId || !seed || !diff || !DIFFICULTY_ORDER.includes(diff as DifficultyId)) { return null; }
  const rawMode = params.get('mode') ?? 'classic';
  const mode: GameMode = VALID_MODES.has(rawMode) ? (rawMode as GameMode) : 'classic';
  const limitMs = parseCountdownLimit(mode, params.get('limitMs'));
  const base = { themeId, difficulty: diff as DifficultyId, seed, mode };
  return limitMs !== undefined ? { ...base, limitMs } : base;
}

function RouteView({ route, onNavigate }: { readonly route: ShellRoute; readonly onNavigate: (r: ShellRoute) => void }): ReactElement {
  if (route === 'daily') { return <DailyCalendarPage onOpenGame={() => { onNavigate('game'); }} />; }
  if (route === 'lists') { return <WordListsPage onStarted={() => { onNavigate('game'); }} />; }
  if (route === 'vocab') { return <VocabularyPage />; }
  if (route === 'setup') { return <PuzzleSetupPage onStarted={() => { onNavigate('game'); }} />; }
  if (route === 'game') { return <GamePage onOpenSetup={() => { onNavigate('setup'); }} onOpenDaily={() => { onNavigate('daily'); }} onOpenHome={() => { onNavigate('home'); }} />; }
  if (route === 'stats') { return <StatisticsPage />; }
  if (route === 'help') { return <HelpFaqPage />; }
  if (route === 'settings') { return <SettingsPage onOpenHelp={() => { onNavigate('help'); }} />; }
  return <HomePage onOpenGame={() => { onNavigate('game'); }} onOpenDaily={() => { onNavigate('daily'); }} onOpenSetup={() => { onNavigate('setup'); }} onOpenLists={() => { onNavigate('lists'); }} onOpenVocab={() => { onNavigate('vocab'); }} onOpenSettings={() => { onNavigate('settings'); }} />;
}

function useMidnightWatcher(): void {
  const refreshLocalDate = useGameStore((s) => s.refreshLocalDate);
  useEffect(() => {
    const id = window.setInterval(refreshLocalDate, 30_000);
    const onFocus = (): void => { refreshLocalDate(); };
    const onVisible = (): void => { if (!document.hidden) { refreshLocalDate(); } };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshLocalDate]);
}

function useBootHydration(onOpenGame: () => void, onShareError: (msg: string) => void): void {
  const { hydrated, hydrate, requestStartGame } = useGameStore();
  const hydrateLearning = useLearningStore((s) => s.hydrateLearning);
  useEffect(() => {
    if (hydrated) { return; }
    void pwaController.register();
    void hydrateLearning();
    void hydrate().then(async () => {
      const shared = await tryLaunchSharedPuzzleFromLocation();
      if (shared.attempted) {
        if (shared.opened) { onOpenGame(); }
        else if (shared.error) { onShareError(shared.error); }
        return;
      }
      const launch = parseLaunchQuery();
      if (!launch) { return; }
      const req = launch.limitMs !== undefined
        ? { themeIds: [launch.themeId], difficulty: launch.difficulty, mode: launch.mode, seed: launch.seed, limitMs: launch.limitMs }
        : { themeIds: [launch.themeId], difficulty: launch.difficulty, mode: launch.mode, seed: launch.seed };
      if (await requestStartGame(req)) { onOpenGame(); }
    });
  }, [hydrated, hydrate, hydrateLearning, requestStartGame, onOpenGame, onShareError]);
}

export function App(): ReactElement {
  const [route, setRoute] = useState<ShellRoute>('home');
  const [shareError, setShareError] = useState<string | null>(null);
  const { showOnboarding, pendingNewGame, normalSave, dismissOnboarding, cancelReplaceGame, confirmReplaceGame } = useGameStore();
  useBootHydration(() => { setRoute('game'); }, setShareError);
  useMidnightWatcher();
  const diffLabel = normalSave ? getDifficultySpec(normalSave.snapshot.spec.difficulty).label : '';

  return (
    <ThemeProvider>
      <AppShell route={route} onNavigate={setRoute}>
        {shareError && (
          <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl p-3 text-sm font-bold" style={{ color: 'var(--danger)', backgroundColor: 'var(--surface-tint)' }}>
            <span>{shareError}</span>
            <button type="button" onClick={() => { setShareError(null); }} className="wg-btn-secondary px-3 text-xs">Dismiss</button>
          </div>
        )}
        <RouteView route={route} onNavigate={setRoute} />
      </AppShell>
      <OnboardingModal open={showOnboarding} onClose={dismissOnboarding} />
      <ReplaceGameDialog
        open={Boolean(pendingNewGame)}
        currentSummary={`${normalSave?.themeLabel ?? ''} (${diffLabel})`}
        onKeepPlaying={cancelReplaceGame}
        onConfirmReplace={() => { void confirmReplaceGame().then((ok) => { if (ok) { setRoute('game'); } }); }}
      />
    </ThemeProvider>
  );
}
