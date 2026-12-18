import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPwaController } from '../../src/adapters/pwa';
import { App } from '../../src/app/App';
import { launchDecodedSharedPuzzle, tryLaunchSharedPuzzleFromLocation } from '../../src/app/shared-puzzle-launcher';
import { useGameStore } from '../../src/app/store/game-store';
import { useLearningStore } from '../../src/app/store/learning-store';
import { usePreferencesStore } from '../../src/app/store/preferences-store';
import { createBackupDocument } from '../../src/domain/backup/backup-codec';
import { DEFAULT_PREFERENCES } from '../../src/domain/preferences/preferences';

describe('SharePanel, BackupRestorePanel, and Offline Readiness integration', () => {
  beforeEach(() => {
    window.location.hash = '';
    usePreferencesStore.getState().setAppearance('system');
    useLearningStore.setState({ hydrated: true, customLists: [], bookmarks: [] });
    useGameStore.setState({
      hydrated: true,
      storagePersistent: true,
      lastNormalDifficulty: 'beginner',
      onboardingDismissed: true,
      showOnboarding: false,
      themeLabel: '',
      snapshot: null,
      attempt: null,
      normalSave: null,
      dailyRecords: {},
      creditedDates: [],
      results: [],
      lastResult: null,
      generating: false,
      generationError: null,
      pendingNewGame: null,
      statusAnnouncement: null,
      startedAtMonotonicMs: null,
      displayElapsedMs: 0,
    });
  });

  it('exports backup, rejects corrupt restore file, and restores valid backup with preview confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('heading', { name: 'Offline Readiness' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /backup & restore/i })).toBeInTheDocument();

    const createUrl = vi.fn(() => 'blob:backup');
    const revokeUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createUrl, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeUrl, configurable: true, writable: true });
    await user.click(screen.getByRole('button', { name: 'Export Backup' }));
    expect(screen.getByText('Backup exported.')).toBeInTheDocument();

    // Corrupt file -> error, existing data unchanged
    const restoreInput = screen.getByLabelText('Restore Backup');
    const badFile = new File(['{bad-json'], 'corrupt.json', { type: 'application/json' });
    await user.upload(restoreInput, badFile);
    await waitFor(() => { expect(screen.getByText(/your current data is unchanged/i)).toBeInTheDocument(); });

    // Valid backup -> preview dialog -> confirm Replace data
    const validDoc = createBackupDocument(
      {
        preferences: { ...DEFAULT_PREFERENCES, appearance: 'dark' },
        profileMeta: { lastNormalDifficulty: 'hard', onboardingDismissed: true },
        normalSave: null,
        results: [],
        dailyRecords: {},
        creditedDates: ['2026-12-17'],
        customLists: [],
        bookmarks: [],
      },
      '2026-12-17T12:00:00.000Z',
    );
    const goodFile = new File([JSON.stringify(validDoc)], 'valid-backup.json', { type: 'application/json' });
    await user.upload(restoreInput, goodFile);
    await waitFor(() => { expect(screen.getByRole('dialog', { name: /replace local data/i })).toBeInTheDocument(); });
    await user.click(screen.getByRole('button', { name: 'Replace data' }));
    await waitFor(() => { expect(screen.getByText('Backup restored.')).toBeInTheDocument(); });
    expect(usePreferencesStore.getState().preferences.appearance).toBe('dark');
    expect(useGameStore.getState().creditedDates).toEqual(['2026-12-17']);
  });

  it('exercises SharePanel actions, shared puzzle launcher, and PWA controller', async () => {
    const user = userEvent.setup();
    const pwa = createPwaController();
    expect(pwa.getStatus()).toBe('unsupported');
    const unsub = pwa.subscribe(() => undefined);
    await pwa.register();
    await pwa.retryPrecache();
    pwa.applyUpdate();
    unsub();

    expect((await tryLaunchSharedPuzzleFromLocation()).attempted).toBe(false);
    window.location.hash = '#p=invalid-token';
    expect((await tryLaunchSharedPuzzleFromLocation()).error).toBe("This puzzle can't be opened.");
    window.location.hash = '';

    const openedCustom = await launchDecodedSharedPuzzle({
      kind: 'puzzle',
      schemaVersion: '1.0.0',
      source: 'custom',
      themeIds: ['c1'],
      themeLabel: 'Shared Trees',
      difficulty: 'beginner',
      seed: 'shared-s1',
      rulesVersion: '1.0.0',
      generatorVersion: '1.0.0',
      contentVersion: '1.0.0-c4',
      words: [{ display: 'oak' }, { display: 'elm' }, { display: 'ash' }, { display: 'yew' }],
    });
    expect(openedCustom).toBe(true);
    useGameStore.getState().revealAnswers();

    render(<App />);
    const fakeCtx = { fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', fillRect: vi.fn(), strokeRect: vi.fn(), fillText: vi.fn() } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => { cb(new Blob(['png'], { type: 'image/png' })); });
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:png'), configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true, writable: true });

    await user.click(screen.getByRole('button', { name: 'Play' }));
    await user.click(screen.getByRole('button', { name: 'Share Result' }));
    await user.click(screen.getByRole('button', { name: 'Download Result Image' }));
    await user.click(screen.getByRole('button', { name: 'Share Puzzle' }));
    expect(screen.getByRole('status')).toBeInTheDocument();
    vi.restoreAllMocks();

    expect(
      await launchDecodedSharedPuzzle({
        kind: 'puzzle', schemaVersion: '1.0.0', source: 'daily', themeIds: ['ireland'],
        difficulty: 'beginner', seed: 'daily:1.0.0:2026-12-17:beginner', rulesVersion: '1.0.0',
        generatorVersion: '1.0.0', contentVersion: '1.0.0-c4', dateKey: useGameStore.getState().todayDateKey,
      }),
    ).toBe(true);
    expect(
      await launchDecodedSharedPuzzle({
        kind: 'puzzle', schemaVersion: '1.0.0', source: 'builtin', themeIds: ['ireland'],
        difficulty: 'beginner', seed: 'shared-b1', rulesVersion: '1.0.0',
        generatorVersion: '1.0.0', contentVersion: '1.0.0-c4',
      }),
    ).toBe(true);
  });
});
