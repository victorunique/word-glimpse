import type { Lexeme } from '../domain/content/validator';
import { generatePuzzle } from '../domain/generator/generator';
import type {
  GenerationOptions,
  GenerationResult,
  PuzzleSpec,
} from '../domain/generator/types';
import type {
  WorkerGenerateRequest,
  WorkerGenerateResponse,
} from '../workers/generator.worker';

export interface WorkerLike {
  onmessage: ((event: MessageEvent<WorkerGenerateResponse>) => void) | null;
  postMessage(message: WorkerGenerateRequest): void;
  terminate(): void;
}

export type GeneratorResponse =
  | { readonly cancelled: true }
  | { readonly cancelled: false; readonly result: GenerationResult };

export interface GeneratorClient {
  generate(
    spec: PuzzleSpec,
    candidates: readonly Lexeme[],
    options?: GenerationOptions,
  ): Promise<GeneratorResponse>;
  cancel(): void;
  dispose(): void;
}

interface ClientState {
  latestRequestId: number;
  pending: {
    readonly requestId: number;
    readonly resolve: (value: GeneratorResponse) => void;
  } | null;
}

function createDefaultWorker(): WorkerLike | null {
  if (typeof Worker === 'undefined') {
    return null;
  }
  return new Worker(new URL('../workers/generator.worker.ts', import.meta.url), {
    type: 'module',
  });
}

function cancelPending(state: ClientState): void {
  if (!state.pending) {
    return;
  }
  const job = state.pending;
  state.pending = null;
  job.resolve({ cancelled: true });
}

function attachWorkerHandler(worker: WorkerLike, state: ClientState): void {
  worker.onmessage = (event: MessageEvent<WorkerGenerateResponse>): void => {
    const { requestId, result } = event.data;
    if (state.pending?.requestId === requestId && requestId === state.latestRequestId) {
      const job = state.pending;
      state.pending = null;
      job.resolve({ cancelled: false, result });
    }
  };
}

function dispatchToWorker(
  worker: WorkerLike,
  state: ClientState,
  spec: PuzzleSpec,
  candidates: readonly Lexeme[],
  options?: GenerationOptions,
): Promise<GeneratorResponse> {
  return new Promise<GeneratorResponse>((resolve) => {
    const requestId = state.latestRequestId;
    state.pending = { requestId, resolve };
    const msg: WorkerGenerateRequest = options
      ? { requestId, spec, candidates, options }
      : { requestId, spec, candidates };
    worker.postMessage(msg);
  });
}

export function createGeneratorClient(
  workerFactory: () => WorkerLike | null = createDefaultWorker,
): GeneratorClient {
  const worker = workerFactory();
  const state: ClientState = { latestRequestId: 0, pending: null };
  if (worker) {
    attachWorkerHandler(worker, state);
  }
  return {
    generate(spec, candidates, options) {
      cancelPending(state);
      state.latestRequestId += 1;
      if (!worker) {
        return Promise.resolve({ cancelled: false, result: generatePuzzle(spec, candidates, options) });
      }
      return dispatchToWorker(worker, state, spec, candidates, options);
    },
    cancel() {
      state.latestRequestId += 1;
      cancelPending(state);
    },
    dispose() {
      state.latestRequestId += 1;
      cancelPending(state);
      worker?.terminate();
    },
  };
}
