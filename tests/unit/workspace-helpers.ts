import type {
  EngineResult,
  RunOutcome,
  Runner,
  RunId,
  WorkerLike,
  WorkerRequest,
} from '../../src/workspace/contracts';
import type { Timers } from '../../src/workspace/runner';

/** Scripted worker: tests decide when (and whether) responses arrive. */
export class FakeWorker implements WorkerLike {
  sent: WorkerRequest[] = [];
  terminated = false;
  private messageListener: ((data: unknown) => void) | undefined;
  private errorListener: ((message: string) => void) | undefined;
  postMessage(message: WorkerRequest): void {
    this.sent.push(message);
  }
  terminate(): void {
    this.terminated = true;
  }
  onMessage(listener: (data: unknown) => void): void {
    this.messageListener = listener;
  }
  onError(listener: (message: string) => void): void {
    this.errorListener = listener;
  }
  /** Deliver a message even after terminate() — proves late messages are ignored. */
  emit(data: unknown): void {
    this.messageListener?.(data);
  }
  crash(message: string): void {
    this.errorListener?.(message);
  }
  get lastRunId(): number {
    return this.sent.at(-1)?.runId ?? -1;
  }
}

export const okResult = (output: string): EngineResult => ({ ok: true, output, diagnostics: [] });
export const resultMsg = (runId: number, output: string, durationMs = 1) => ({
  type: 'result',
  runId,
  durationMs,
  result: okResult(output),
});

/** Manual clock for debounce/timeouts. */
export class ManualTimers implements Timers {
  private now = 0;
  private next = 1;
  private tasks = new Map<number, { at: number; fn: () => void }>();
  setTimeout(fn: () => void, ms: number): unknown {
    const id = this.next++;
    this.tasks.set(id, { at: this.now + ms, fn });
    return id;
  }
  clearTimeout(handle: unknown): void {
    this.tasks.delete(handle as number);
  }
  get pending(): number {
    return this.tasks.size;
  }
  advance(ms: number): void {
    const target = this.now + ms;
    for (;;) {
      const due = [...this.tasks.entries()]
        .filter(([, t]) => t.at <= target)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      this.tasks.delete(due[0]);
      this.now = due[1].at;
      due[1].fn();
    }
    this.now = target;
  }
}

/** Runner whose outcomes are resolved by the test (for controller tests). */
export class FakeRunner implements Runner {
  runs: {
    runId: RunId;
    input: string;
    options: unknown;
    resolve: (o: RunOutcome) => void;
    progress?: (d: number, t: number) => void;
  }[] = [];
  cancels = 0;
  disposed = false;
  private counter = 0;
  run(
    input: string,
    options: unknown,
    meta: { inputBytes: number; onProgress?: (d: number, t: number) => void },
  ) {
    const runId = ++this.counter;
    let resolve!: (o: RunOutcome) => void;
    const promise = new Promise<RunOutcome>((r) => (resolve = r));
    this.runs.push({
      runId,
      input,
      options,
      resolve,
      ...(meta.onProgress ? { progress: meta.onProgress } : {}),
    });
    return { runId, promise };
  }
  cancel(): void {
    this.cancels++;
  }
  dispose(): void {
    this.disposed = true;
  }
  succeed(index: number, output: string): void {
    const r = this.runs[index];
    if (r)
      r.resolve({
        kind: 'result',
        runId: r.runId,
        result: okResult(output),
        durationMs: 1,
        via: 'worker',
      });
  }
}

export const flush = () => new Promise<void>((r) => setTimeout(r, 0));
