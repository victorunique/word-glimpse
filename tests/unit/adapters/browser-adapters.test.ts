import { describe, expect, it, vi } from 'vitest';
import {
  isCurrentlyFullscreen,
  isFullscreenSupported,
  toggleFullscreen,
} from '../../../src/adapters/fullscreen';
import {
  loadAllGameResults,
  recordGameResultIdempotent,
  resetResultsRepositoryCache,
} from '../../../src/adapters/results-repository';
import {
  clearActiveNormalGame,
  loadActiveNormalGame,
  loadProfileMeta,
  persistActiveNormalGame,
  resetSaveRepositoryCache,
  saveProfileMeta,
} from '../../../src/adapters/save-repository';
import { playSoundCue } from '../../../src/adapters/sound';
import {
  formatThemeLabel,
  getCandidatesForThemes,
  getContentVersion,
  getThemeById,
  listBuiltinThemes,
  pickRandomThemeId,
} from '../../../src/app/content-catalog';

describe('content catalog', () => {
  it('lists all 50 C4 themes, resolves candidates, and formats theme labels', () => {
    expect(getContentVersion()).toBe('1.0.0-c4');
    expect(listBuiltinThemes()).toHaveLength(50);
    expect(getThemeById('ireland')?.name).toBe('Ireland');
    expect(getCandidatesForThemes(['ireland', 'unknown']).length).toBeGreaterThanOrEqual(100);
    expect(pickRandomThemeId(0)).toBe('ireland');
    expect(formatThemeLabel([])).toBe('Mixed Themes');
    expect(formatThemeLabel(['ireland'])).toBe('Ireland');
    expect(formatThemeLabel(['ireland', 'united-kingdom'])).toBe('Ireland & United Kingdom');
    expect(formatThemeLabel(['ireland', 'united-kingdom', 'british-garden'])).toBe('Ireland + 2 more');
  });
});

describe('fullscreen and sound adapters', () => {
  it('handles unsupported fullscreen cleanly without throwing', async () => {
    expect(isFullscreenSupported()).toBe(false);
    expect(isCurrentlyFullscreen()).toBe(false);
    expect(await toggleFullscreen()).toBe(false);
  });

  it('plays cues safely when disabled or when AudioContext is mocked', () => {
    playSoundCue('found', false);
    const start = vi.fn();
    const stop = vi.fn();
    const connect = vi.fn();
    const setValueAtTime = vi.fn();
    const exponentialRampToValueAtTime = vi.fn();
    class MockAudioContext {
      currentTime = 0;
      destination = {};
      createOscillator() {
        return { type: 'sine', frequency: { setValueAtTime }, connect, start, stop };
      }
      createGain() {
        return { gain: { setValueAtTime, exponentialRampToValueAtTime }, connect };
      }
    }
    vi.stubGlobal('AudioContext', MockAudioContext);
    playSoundCue('found', true);
    playSoundCue('complete', true);
    playSoundCue('miss', true);
    expect(start).toHaveBeenCalledTimes(6);
    vi.unstubAllGlobals();
  });

  it('falls back cleanly in save-repository when indexedDB is unavailable', async () => {
    resetSaveRepositoryCache();
    expect(await loadActiveNormalGame()).toEqual({ persistent: false, save: null });
    expect(await loadProfileMeta()).toEqual({
      lastNormalDifficulty: 'medium',
      onboardingDismissed: false,
    });
    expect(await saveProfileMeta({ lastNormalDifficulty: 'hard', onboardingDismissed: true })).toBe(false);
    await clearActiveNormalGame();
    resetResultsRepositoryCache();
    expect(await loadAllGameResults()).toEqual([]);
    expect(
      await recordGameResultIdempotent({
        attemptId: 'a', puzzleId: 'p', rulesVersion: '1.0.0', mode: 'classic', difficulty: 'beginner',
        outcome: 'solved', independentlyFoundCount: 4, targetCount: 4, activeMs: 1000,
        hintsUsed: 0, score: 500, eligibleForBest: true, completedAt: '2026-12-17T00:00:00.000Z',
      }),
    ).toBe(false);
    expect(
      await persistActiveNormalGame({
        themeLabel: 'Ireland',
        snapshot: {
          spec: {
            puzzleId: 'p', seed: 's', source: 'builtin', themeIds: ['ireland'],
            difficulty: 'beginner', rulesVersion: '1.0.0', generatorVersion: '1.0.0', contentVersion: '0.2.0-c2',
          },
          grid: [['A']], targets: [], allowedDirections: ['E'], placements: [], validPathsByWord: {},
        },
        attempt: {
          attemptId: 'a', puzzleId: 'p', mode: 'classic', status: 'playing',
          foundWords: [], hintsUsed: 0, hintMarkers: [], revealedWords: [], activeMs: 0, revision: 0, reversedTipShown: false,
        },
      }),
    ).toBe(false);
    expect(await loadAllGameResults()).toEqual([]);
    resetResultsRepositoryCache();
    expect(
      await recordGameResultIdempotent({
        attemptId: 'a', puzzleId: 'p', rulesVersion: '1.0.0', mode: 'classic', difficulty: 'beginner',
        outcome: 'solved', independentlyFoundCount: 4, targetCount: 4, activeMs: 1000,
        hintsUsed: 0, score: 500, eligibleForBest: true, completedAt: '2026-12-17T00:00:00.000Z',
      }),
    ).toBe(false);
  });
});
