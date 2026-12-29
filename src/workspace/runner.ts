/**
 * Processing runner: owns at most ONE active run, executed either inline (small inputs, when an
 * inline engine is supplied) or in a per-engine Web Worker (ADR-010/024).
 *
 * Guarantees (each covered by tests/unit/workspace-runner.test.ts):
 *  - every run has a unique, increasing runId; only a response carrying the active runId is used,
 *    so delayed responses from cancelled/superseded runs can never be applied;
 *  - starting a run supersedes the previous one (it resolves `cancelled`); cancelling a worker run
 *    terminates the worker (engines are synchronous — termination is the only reliable stop);
 *  - a timeout terminates the worker and reports `TIMEOUT`;
 *  - a worker crash/`error` event drops that worker (the next run creates a fresh one);
 *  - `dispose()` terminates the worker and rejects further runs. No user content is stored.
 */
import { formatDuration } from './format';
import type {
  Engine,
  EngineResult,
  FailureCode,
  RunId,
  RunOutcome,
  Runner,
  WorkerLike,
  WorkerResponse,
} from './contracts';

export interface Timers {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface RunnerConfig {
  createWorker: () => WorkerLike;
  /** When provided, inputs ≤ workerThresholdBytes run on the main thread. */
  inline?: Engine<unknown> | undefined;
  workerThresholdBytes: number;
  timeoutMs: number;
  now?: () => number;
  timers?: Timers;
}

interface Pending {
  runId: RunId;
  resolve: (outcome: RunOutcome) => void;
  timer: unknown;
  via: 'inline' | 'worker';
  onProgress: ((done: number, total: number) => void) | undefined;
}

const defaultTimers: Timers = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>),
};

function parseResponse(data: unknown): WorkerResponse | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (!Number.isSafeInteger(d['runId'])) return null;
  const runId = d['runId'] as number;
  if (d['type'] === 'progress' && typeof d['done'] === 'number' && typeof d['total'] === 'number')
    return { type: 'progress', runId, done: d['done'], total: d['total'] };
  if (d['type'] === 'error' && typeof d['message'] === 'string')
    return { type: 'error', runId, message: d['message'] };
  if (d['type'] === 'result' && typeof d['durationMs'] === 'number') {
    const r = d['result'] as Record<string, unknown> | null;
    if (
      r &&
      typeof r === 'object' &&
      typeof r['ok'] === 'boolean' &&
      Array.isArray(r['diagnostics'])
    )
      return {
        type: 'result',
        runId,
        result: r as unknown as EngineResult,
        durationMs: d['durationMs'],
      };
  }
  return null;
}

export function createRunner(config: RunnerConfig): Runner {
  const now = config.now ?? (() => performance.now());
  const timers = config.timers ?? defaultTimers;
  let counter = 0;
  let worker: WorkerLike | null = null;
  let pending: Pending | null = null;
  let disposed = false;

  const failed = (runId: RunId, code: FailureCode, message: string): RunOutcome => ({
    kind: 'failed',
    runId,
    code,
    message,
  });

  function finish(p: Pending, outcome: RunOutcome): void {
    if (pending !== p) return;
    timers.clearTimeout(p.timer);
    pending = null;
    p.resolve(outcome);
  }

  function dropWorker(): void {
    const w = worker;
    worker = null;
    w?.terminate();
  }

  function cancelPending(): void {
    const p = pending;
    if (!p) return;
    if (p.via === 'worker') dropWorker();
    finish(p, { kind: 'cancelled', runId: p.runId });
  }

  function onWorkerMessage(source: WorkerLike, data: unknown): void {
    const p = pending;
    if (source !== worker || !p || p.via !== 'worker') return; // from a dropped worker / no run
    const msg = parseResponse(data);
    if (!msg) {
      dropWorker();
      finish(p, failed(p.runId, 'INVALID_RESPONSE', 'The worker sent an unexpected response.'));
      return;
    }
    if (msg.runId !== p.runId) return; // delayed response from an older run — never applied
    if (msg.type === 'progress') p.onProgress?.(msg.done, msg.total);
    else if (msg.type === 'error') finish(p, failed(p.runId, 'ENGINE_THREW', msg.message));
    else
      finish(p, {
        kind: 'result',
        runId: p.runId,
        result: msg.result,
        durationMs: msg.durationMs,
        via: 'worker',
      });
  }

  function onWorkerError(source: WorkerLike, message: string): void {
    if (source !== worker) return;
    dropWorker(); // a crashed worker is never reused
    const p = pending;
    if (p?.via === 'worker')
      finish(
        p,
        failed(
          p.runId,
          'WORKER_ERROR',
          message ||
            'The browser stopped the work. The input may need more memory than this device has.',
        ),
      );
  }

  function ensureWorker(): WorkerLike {
    if (worker) return worker;
    const w = config.createWorker();
    w.onMessage((data) => onWorkerMessage(w, data));
    w.onError((message) => onWorkerError(w, message));
    worker = w;
    return w;
  }

  return {
    run(input, options, meta) {
      const runId = ++counter;
      let resolve!: (o: RunOutcome) => void;
      const promise = new Promise<RunOutcome>((r) => (resolve = r));
      if (disposed) {
        resolve(failed(runId, 'DISPOSED', 'The workspace was closed.'));
        return { runId, promise };
      }
      cancelPending(); // a new run supersedes the old one
      const useInline =
        config.inline !== undefined && meta.inputBytes <= config.workerThresholdBytes;
      const p: Pending = {
        runId,
        resolve,
        timer: undefined,
        via: useInline ? 'inline' : 'worker',
        onProgress: meta.onProgress,
      };
      pending = p;

      if (useInline && config.inline) {
        const engine = config.inline;
        queueMicrotask(() => {
          if (pending !== p) return; // cancelled before it started
          const start = now();
          try {
            const result = engine(input, options, { progress: () => undefined });
            finish(p, { kind: 'result', runId, result, durationMs: now() - start, via: 'inline' });
          } catch (error) {
            finish(
              p,
              failed(
                runId,
                'ENGINE_THREW',
                error instanceof Error ? error.message : 'The engine failed.',
              ),
            );
          }
        });
        return { runId, promise };
      }

      let w: WorkerLike;
      try {
        w = ensureWorker();
      } catch (error) {
        dropWorker();
        finish(
          p,
          failed(
            runId,
            'WORKER_UNAVAILABLE',
            error instanceof Error && error.message
              ? error.message
              : 'The processing worker could not be started.',
          ),
        );
        return { runId, promise };
      }
      try {
        w.postMessage({ type: 'run', runId, input, options });
      } catch (error) {
        dropWorker();
        finish(
          p,
          failed(
            runId,
            'WORKER_ERROR',
            error instanceof Error ? error.message : 'The request could not be sent to the worker.',
          ),
        );
        return { runId, promise };
      }
      p.timer = timers.setTimeout(() => {
        if (pending !== p) return;
        dropWorker();
        finish(
          p,
          failed(
            runId,
            'TIMEOUT',
            `This took longer than ${formatDuration(config.timeoutMs)}, so it was stopped. Try a smaller input.`,
          ),
        );
      }, config.timeoutMs);
      return { runId, promise };
    },
    cancel: cancelPending,
    dispose() {
      cancelPending();
      disposed = true;
      dropWorker();
    },
  };
}

/** Adapts a browser Worker to the minimal WorkerLike surface. */
export function fromWebWorker(w: Worker): WorkerLike {
  return {
    postMessage: (m) => w.postMessage(m),
    terminate: () => w.terminate(),
    onMessage: (cb) => {
      w.onmessage = (e: MessageEvent<unknown>) => cb(e.data);
      w.onmessageerror = () => cb(undefined); // un-deserialisable → INVALID_RESPONSE
    },
    onError: (cb) => {
      w.onerror = (e: ErrorEvent) => {
        e.preventDefault(); // handled in the UI; avoid a redundant console error
        cb(e.message);
      };
    },
  };
}
