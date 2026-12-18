import type { Lexeme } from '../domain/content/validator';
import { generatePuzzle } from '../domain/generator/generator';
import type {
  GenerationOptions,
  GenerationResult,
  PuzzleSpec,
} from '../domain/generator/types';

export interface WorkerGenerateRequest {
  readonly requestId: number;
  readonly spec: PuzzleSpec;
  readonly candidates: readonly Lexeme[];
  readonly options?: GenerationOptions;
}

export interface WorkerGenerateResponse {
  readonly requestId: number;
  readonly result: GenerationResult;
}

const workerScope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<WorkerGenerateRequest>) => void) | null;
  postMessage: (message: WorkerGenerateResponse) => void;
};

workerScope.onmessage = (event: MessageEvent<WorkerGenerateRequest>): void => {
  const { requestId, spec, candidates, options } = event.data;
  const result = generatePuzzle(spec, candidates, options);
  workerScope.postMessage({ requestId, result });
};
