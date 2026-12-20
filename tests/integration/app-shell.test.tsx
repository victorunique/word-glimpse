import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/app/App';
import { useGameStore } from '../../src/app/store/game-store';
import { usePreferencesStore } from '../../src/app/store/preferences-store';

async function clickFirst(user: ReturnType<typeof userEvent.setup>, name: string | RegExp): Promise<void> {
  const btn = screen.getAllByRole('button', { name })[0];
  expect(btn).toBeDefined();
  if (btn) { await user.click(btn); }
}

async function clickCell(user: ReturnType<typeof userEvent.setup>, row: number, col: number): Promise<void> {
  const btn = document.querySelector<HTMLButtonElement>(`[data-cell="${String(row)}-${String(col)}"]`);
  expect(btn).not.toBeNull();
  if (btn) { await user.click(btn); }
}

describe('AppShell, Settings & Classic Gameplay integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePreferencesStore.getState().setTextSize('standard');
    usePreferencesStore.getState().setColourAssist(false);
    usePreferencesStore.getState().setReducedMotion(false);
    usePreferencesStore.getState().setSound(true);
    useGameStore.setState({
      hydrated: true,
      storagePersistent: true,
      lastNormalDifficulty: 'medium',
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

  it('renders HomePage with single unified theme and updates Settings controls', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText(/daily challenge ·/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /switch to dark theme/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /switch to light theme/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.queryByRole('group', { name: 'Appearance' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Large' }));
    expect(document.documentElement.dataset['textSize']).toBe('large');
    await user.click(screen.getByLabelText(/colour assist/i));
    expect(document.documentElement.dataset['colourAssist']).toBe('on');
    await user.click(screen.getByRole('button', { name: 'How to Play' }));
    expect(screen.getByRole('dialog', { name: /how to play/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start Playing' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /help & faq/i }));
    expect(screen.getByRole('heading', { name: 'Help & FAQ' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quick Guide' }));
    expect(screen.getByRole('dialog', { name: /how to play/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start Playing' }));
  });

  it('plays a complete Beginner Classic puzzle with reversed-tip, pause/resume, replace-cancel, and Results', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Browse Themes' }));
    await user.click(screen.getByRole('button', { name: 'Random Theme' }));
    await user.click(screen.getByRole('button', { name: /ireland/i }));
    await user.click(screen.getByRole('button', { name: /beginner \(6×6\)/i }));
    await user.click(screen.getByRole('button', { name: 'Start Classic Puzzle' }));

    await waitFor(() => {
      expect(screen.getByRole('grid')).toBeInTheDocument();
    });

    const snap = useGameStore.getState().snapshot;
    expect(snap).not.toBeNull();
    if (!snap) { return; }

    // Attempt reversed selection on first placement -> must show first-letter tip and NOT score
    const first = snap.placements[0];
    expect(first).toBeDefined();
    if (!first) { return; }
    await clickCell(user, first.end.row, first.end.col);
    await clickCell(user, first.start.row, first.start.col);
    expect(useGameStore.getState().attempt?.foundWords).toHaveLength(0);
    expect(screen.getByText('Start with the first letter.')).toBeInTheDocument();

    // Pause hides board, Resume restores it
    await user.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('heading', { name: 'Game Paused' })).toBeInTheDocument();
    await clickFirst(user, 'Resume');
    expect(screen.getByRole('grid')).toBeInTheDocument();

    // Try starting a new game while unfinished -> Keep playing preserves current puzzle
    await clickFirst(user, 'Home');
    expect(screen.getByRole('region', { name: 'Continue Playing' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /quick play · classic/i }));
    expect(screen.getByRole('dialog', { name: /replace your unfinished game/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Keep playing' }));
    await user.click(screen.getByRole('button', { name: 'Continue Playing' }));

    // Test start banner Cancel button
    await clickCell(user, 0, 0);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();

    // Solve all placements in forward order via two-tap
    for (const p of snap.placements) {
      await clickCell(user, p.start.row, p.start.col);
      await clickCell(user, p.end.row, p.end.col);
    }

    await waitFor(() => {
      expect(screen.getByText(/completed · classic/i)).toBeInTheDocument();
    });

    // Play Again restarts same board
    await user.click(screen.getByRole('button', { name: 'Play Again' }));
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(useGameStore.getState().attempt?.foundWords).toHaveLength(0);

    // Keyboard navigation across grid cells and Escape to cancel start selection
    const cell00 = document.querySelector<HTMLButtonElement>('[data-cell="0-0"]');
    expect(cell00).not.toBeNull();
    if (cell00) {
      cell00.focus();
      await user.keyboard('{Enter}{ArrowRight}{ArrowDown}{ArrowLeft}{ArrowUp}{End}{Home}{Escape}');
    }
    expect(screen.queryByText(/starts at/i)).not.toBeInTheDocument();

    // Open HintMenu, use all 3 hint types, then verify quota exhausted
    for (const label of [/random hint/i, /first letter/i]) {
      await user.click(screen.getByRole('button', { name: /hint/i }));
      await user.click(screen.getByRole('button', { name: label }));
    }
    await user.click(screen.getByRole('button', { name: /hint/i }));
    await user.click(screen.getByRole('button', { name: /reveal starting letter/i }));
    await user.click(screen.getByRole('button', { name: /hint/i }));
    expect(screen.getByText('No hints left.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));

    // Reveal answers -> Results shows Completed · Revealed and Statistics updates
    await user.click(screen.getByRole('button', { name: 'Reveal' }));
    await user.click(screen.getByRole('button', { name: 'Reveal answers' }));
    expect(screen.getByText(/completed · revealed/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Stats' }));
    expect(screen.getByRole('heading', { name: 'Statistics' })).toBeInTheDocument();
    expect(screen.getByText(/personal bests/i)).toBeInTheDocument();
  });

  it('runs Zen mode without any visible timer or score and allows unlimited hints', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /quick play · zen/i }));
    await waitFor(() => { expect(screen.getByRole('grid')).toBeInTheDocument(); });

    expect(screen.queryByText(/^Time /)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Left /)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hint' })).toBeInTheDocument();

    // Also verify Countdown preset selection on HomePage
    await user.click(screen.getByRole('button', { name: 'Reveal' }));
    await user.click(screen.getByRole('button', { name: 'Reveal answers' }));
    await clickFirst(user, 'Home');
    await user.click(screen.getByRole('button', { name: '60s' }));
    await user.click(screen.getByRole('button', { name: 'Countdown' }));
    await waitFor(() => { expect(screen.getByText(/^Left 01:00/)).toBeInTheDocument(); });
  });

  it('opens Daily Calendar, plays a Beginner daily puzzle, reveals, and displays First vs Best records', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Previous Days' }));
    expect(screen.getByRole('heading', { name: 'Daily Challenge' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Previous 30 Days' })).toBeInTheDocument();

    const dayButtons = screen.getAllByRole('button', { name: /open|completed/i });
    if (dayButtons[1]) { await user.click(dayButtons[1]); }
    if (dayButtons[0]) { await user.click(dayButtons[0]); }

    const dayList = screen.getByRole('list');
    const playBtns = within(dayList).getAllByRole('button', { name: 'Play' });
    expect(playBtns.length).toBe(5);
    if (playBtns[0]) { await user.click(playBtns[0]); }
    await waitFor(() => { expect(screen.getByRole('grid')).toBeInTheDocument(); });

    await user.click(screen.getByRole('button', { name: 'Reveal' }));
    expect(screen.getByText(/counts towards today's streak/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reveal answers' }));
    expect(screen.getByText(/first attempt: revealed/i)).toBeInTheDocument();
    expect(screen.getByText(/personal best: no personal best yet/i)).toBeInTheDocument();
    expect(screen.getByText(/current streak: 1 day/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Daily Calendar' }));
    expect(screen.getByRole('heading', { name: 'Daily Challenge' })).toBeInTheDocument();
  });
});
