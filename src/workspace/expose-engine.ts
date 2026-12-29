/**
 * Worker-side host (ADR-024): each engine's `worker.ts` is three lines —
 *   import { exposeEngine } from '../../workspace/expose-engine';
 *   import { engine } from './index';
 *   exposeEngine(engine);
 * Validates every request, runs the engine once per message and answers with the same runId.
 * An engine that throws yields an `error` response (the worker stays alive and reusable);
 * anything uncaught surfaces on the main thread as a worker `error` event.
 */
import type { Engine, WorkerRequest, WorkerResponse } from './contracts';

export interface WorkerScopeLike {
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void;
  postMessage(message: WorkerResponse): void;
}

export function isWorkerRequest(data: unknown): data is WorkerRequest {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return d['type'] === 'run' && Number.isSafeInteger(d['runId']) && typeof d['input'] === 'string';
}

export function exposeEngine<O>(
  engine: Engine<O>,
  scope: WorkerScopeLike = self as unknown as WorkerScopeLike,
  now: () => number = () => performance.now(),
): void {
  scope.addEventListener('message', (event) => {
    if (!isWorkerRequest(event.data)) return; // ignore anything that is not our protocol
    const { runId, input, options } = event.data;
    const start = now();
    try {
      const result = engine(input, options as O, {
        progress: (done, total) => scope.postMessage({ type: 'progress', runId, done, total }),
      });
      scope.postMessage({ type: 'result', runId, result, durationMs: now() - start });
    } catch (error) {
      scope.postMessage({
        type: 'error',
        runId,
        // A RangeError is the browser refusing a longer text or list.
        message:
          error instanceof RangeError
            ? 'This input needs more memory than the browser gives a page. Try a smaller one.'
            : error instanceof Error
              ? error.message
              : 'The engine failed.',
      });
    }
  });
}
