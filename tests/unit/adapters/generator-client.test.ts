import { describe, expect, it, vi } from 'vitest';
import {
  createGeneratorClient,
  type WorkerLike,
} from '../../../src/adapters/generator-client';
import type { Lexeme } from '../../../src/domain/content/validator';
import {
  GENERATOR_VERSION,
  RULES_VERSION,
  type PuzzleSpec,
} from '../../../src/domain/generator/types';
import type {
  WorkerGenerateRequest,
  WorkerGenerateResponse,
} from '../../../src/workers/generator.worker';

const SAMPLE_LEXEMES: Lexeme[] = ['CAT', 'DOG', 'FOX', 'OWL', 'ELK'].map((w, i) => ({
  lexemeId: `t:${String(i)}`,
  display: w,
  gridForm: w,
  partOfSpeech: 'noun',
  ipaGB: '/test/',
  definition: 'Test definition.',
  example: 'Test example.',
  sourceRef: 'test',
}));

const SPEC: PuzzleSpec = {
  puzzleId: 'p-1',
  seed: 's-1',
  source: 'builtin',
  themeIds: ['t'],
  difficulty: 'beginner',
  rulesVersion: RULES_VERSION,
  generatorVersion: GENERATOR_VERSION,
  contentVersion: '0.1.0',
};

describe('generator client adapter', () => {
  it('falls back synchronously when Worker is unavailable', async () => {
    const client = createGeneratorClient(() => null);
    const res = await client.generate(SPEC, SAMPLE_LEXEMES);
    expect(res.cancelled).toBe(false);
    if (!res.cancelled) {
      expect(res.result.ok).toBe(true);
    }
    client.dispose();
  });

  it('discards stale responses and resolves cancelled jobs cleanly', async () => {
    const posted: WorkerGenerateRequest[] = [];
    const terminate = vi.fn();
    const fakeWorker: WorkerLike = {
      onmessage: null,
      postMessage: (msg) => { posted.push(msg); },
      terminate,
    };
    const client = createGeneratorClient(() => fakeWorker);

    const p1 = client.generate(SPEC, SAMPLE_LEXEMES);
    const p2 = client.generate({ ...SPEC, seed: 's-2' }, SAMPLE_LEXEMES);

    expect(await p1).toEqual({ cancelled: true });
    expect(posted).toHaveLength(2);

    // Deliver stale response for request 1 -> must be ignored
    fakeWorker.onmessage?.(
      new MessageEvent<WorkerGenerateResponse>('message', {
        data: {
          requestId: posted[0]?.requestId ?? 1,
          result: { ok: false, reason: 'budget-exceeded', message: 'stale', problemWords: [], suggestions: [] },
        },
      }),
    );

    // Deliver valid response for request 2
    fakeWorker.onmessage?.(
      new MessageEvent<WorkerGenerateResponse>('message', {
        data: {
          requestId: posted[1]?.requestId ?? 2,
          result: { ok: false, reason: 'budget-exceeded', message: 'latest', problemWords: [], suggestions: [] },
        },
      }),
    );

    const r2 = await p2;
    expect(r2.cancelled).toBe(false);
    if (!r2.cancelled && !r2.result.ok) {
      expect(r2.result.message).toBe('latest');
    }

    const p3 = client.generate(SPEC, SAMPLE_LEXEMES);
    client.cancel();
    expect(await p3).toEqual({ cancelled: true });

    client.dispose();
    expect(terminate).toHaveBeenCalledTimes(1);
  });
});
