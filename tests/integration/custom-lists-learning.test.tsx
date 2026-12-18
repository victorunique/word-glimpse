import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { useGameStore } from '../../src/app/store/game-store';
import { useLearningStore } from '../../src/app/store/learning-store';

describe('Custom Word Lists, WordCard, and Vocabulary integration', () => {
  beforeEach(() => {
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

  it('imports custom list with preview issues, saves, launches custom game, opens WordCard, and bookmarks word', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'My Word Lists' }));
    expect(screen.getByRole('heading', { name: 'My Word Lists' })).toBeInTheDocument();

    const textarea = screen.getByLabelText('Words input');
    // Test format tabs and error display
    await user.click(screen.getByRole('button', { name: 'json' }));
    await user.type(textarea, 'not-json');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /paste \/ comma \/ txt/i }));
    await user.clear(textarea);
    await user.type(textarea, 'quix, elm, ash, yew, pine, birch, quix, bad123!');
    expect(screen.getByText(/preview: 6 valid unique words · 2 issues/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save word list \(6\)/i }));
    expect(screen.getByText(/saved lists \(1\)/i)).toBeInTheDocument();

    // Open CustomPlayModal -> test Manual Pick toggle, Zen/Classic toggle, then Random Draw start
    const listPlayBtns = screen.getAllByRole('button', { name: 'Play' });
    const cardPlayBtn = listPlayBtns[listPlayBtns.length - 1];
    expect(cardPlayBtn).toBeDefined();
    if (cardPlayBtn) { await user.click(cardPlayBtn); }
    expect(screen.getByText(/saved list: 6 words/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /manual pick/i }));
    await user.click(screen.getByRole('button', { name: 'quix' }));
    await user.click(screen.getByRole('button', { name: 'Zen' }));
    await user.click(screen.getByRole('button', { name: 'Classic' }));
    await user.click(screen.getByRole('button', { name: /random draw/i }));

    await user.click(screen.getByRole('button', { name: 'Start Puzzle' }));
    await waitFor(() => { expect(screen.getByRole('grid')).toBeInTheDocument(); });

    // Solve first placement -> click found word in WordList -> pauses game and opens WordCard
    const snap = useGameStore.getState().snapshot;
    const first = snap?.placements[0];
    expect(first).toBeDefined();
    if (!snap || !first) { return; }
    useGameStore.getState().selectCells(first.cells);
    const target = snap.targets.find((t) => t.gridForm === first.gridForm);
    expect(target).toBeDefined();
    if (!target) { return; }

    const targetBtn = await waitFor(() => screen.getByRole('button', { name: target.display }));
    await user.click(targetBtn);
    expect(screen.getByRole('dialog', { name: target.display })).toBeInTheDocument();
    expect(useGameStore.getState().attempt?.status).toBe('paused');

    // Listen shows fallback notice without local en-GB voice; Look up online handles failure cleanly
    await user.click(screen.getByRole('button', { name: 'Listen' }));
    expect(screen.getByText(/no local british english voice/i)).toBeInTheDocument();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false } as Response);
    await user.click(screen.getByRole('button', { name: 'Look up online' }));
    await waitFor(() => { expect(screen.getByText("Couldn't look up this word.")).toBeInTheDocument(); });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve([{ phonetic: '/əʊk/', meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'A large tree.', example: 'Under the oak.' }] }] }]),
    } as Response);
    await user.click(screen.getByRole('button', { name: 'Look up online' }));
    await waitFor(() => { expect(screen.queryByText("Couldn't look up this word.")).not.toBeInTheDocument(); });

    // Save word to Vocabulary
    await user.click(screen.getByRole('button', { name: 'Save Word' }));
    expect(screen.getByRole('button', { name: 'Saved' })).toBeInTheDocument();

    // Close WordCard -> game remains paused until explicit Resume
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('heading', { name: 'Game Paused' })).toBeInTheDocument();

    // Verify Vocabulary page lists the saved word, opens its WordCard, and removes it
    await user.click(screen.getByRole('button', { name: 'Vocab' }));
    await user.click(screen.getByRole('button', { name: target.display }));
    expect(screen.getByRole('dialog', { name: target.display })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByText(/no saved words yet/i)).toBeInTheDocument();

    // Delete custom list on My Lists page
    await user.click(screen.getByRole('button', { name: 'My Lists' }));
    const createUrl = vi.fn(() => 'blob:mock');
    const revokeUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createUrl, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeUrl, configurable: true, writable: true });
    await user.click(screen.getByRole('button', { name: 'JSON' }));
    await user.click(screen.getByRole('button', { name: 'CSV' }));
    await user.click(screen.getByRole('button', { name: 'TXT' }));
    await user.click(screen.getByRole('button', { name: 'CSV Template' }));
    await user.click(screen.getByRole('button', { name: 'JSON Template' }));
    expect(createUrl).toHaveBeenCalledTimes(5);
    expect(revokeUrl).toHaveBeenCalledTimes(5);

    // Upload a JSON word list file
    const fileInput = screen.getByLabelText(/import file/i);
    const jsonFile = new File(
      [JSON.stringify({ kind: 'word-list', schemaVersion: '1.0.0', name: 'Uploaded', entries: [{ word: 'fern' }] })],
      'uploaded.json',
      { type: 'application/json' },
    );
    await user.upload(fileInput, jsonFile);
    await waitFor(() => { expect(screen.getByDisplayValue('Uploaded')).toBeInTheDocument(); });

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByText(/saved lists \(0\)/i)).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
