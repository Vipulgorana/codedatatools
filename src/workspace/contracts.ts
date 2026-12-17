/**
 * UI-independent processing contracts (ARCHITECTURE.md §5.3–5.4, ADR-024). Nothing here imports
 * a framework, the DOM or CodeMirror. Engines are pure functions; the worker protocol is a thin,
 * validated message layer around them.
 */

export interface TextEdit {
  from: number;
  to: number;
  insert: string;
}

/** Positions: `offset` = UTF-16 index into the exact string the engine received; line/column 1-based. */
export interface Diagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  line: number;
  column: number;
  offset: number;
  /** Applied only on explicit user action, as ONE undoable editor transaction. */
  fix?: { label: string; edits: TextEdit[] };
}

export interface EngineResult {
  ok: boolean;
  /** Required when ok (may be '' when structured `data` carries the payload). */
  output?: string;
  /** Optional structured payload passed directly across structured clone without JSON round-tripping. */
  data?: unknown;
  diagnostics: Diagnostic[];
}

export interface EngineContext {
  /** Optional progress reporting; a no-op when the engine runs inline. */
  progress(done: number, total: number): void;
}

/** Engines are synchronous and must not throw for invalid user input (return diagnostics). */
export type Engine<O = unknown> = (input: string, options: O, ctx: EngineContext) => EngineResult;

// ---- worker protocol -------------------------------------------------------------------------

export type RunId = number;

export interface WorkerRequest {
  type: 'run';
  runId: RunId;
  input: string;
  options: unknown;
}

export type WorkerResponse =
  | { type: 'result'; runId: RunId; result: EngineResult; durationMs: number }
  | { type: 'error'; runId: RunId; message: string }
  | { type: 'progress'; runId: RunId; done: number; total: number };

/** Why a run did not produce an engine result. */
export type FailureCode =
  | 'WORKER_UNAVAILABLE' // the worker could not be created (CSP, unsupported, quota)
  | 'WORKER_ERROR' // uncaught error / crash inside the worker
  | 'TIMEOUT'
  | 'ENGINE_THREW'
  | 'INVALID_RESPONSE'
  | 'INPUT_TOO_LARGE'
  | 'DISPOSED';

export type RunOutcome =
  | {
      kind: 'result';
      runId: RunId;
      result: EngineResult;
      durationMs: number;
      via: 'inline' | 'worker';
    }
  | { kind: 'cancelled'; runId: RunId }
  | { kind: 'failed'; runId: RunId; code: FailureCode; message: string };

/**
 * The minimal worker surface the runner needs. `fromWebWorker()` adapts a real Worker; tests
 * supply scripted fakes. Keeping this tiny is what makes races testable without a browser.
 */
export interface WorkerLike {
  postMessage(message: WorkerRequest): void;
  terminate(): void;
  onMessage(listener: (data: unknown) => void): void;
  onError(listener: (message: string) => void): void;
}

export interface Runner {
  run(
    input: string,
    options: unknown,
    meta: { inputBytes: number; onProgress?: (done: number, total: number) => void },
  ): { runId: RunId; promise: Promise<RunOutcome> };
  /** Cancels the active run (terminates its worker). No-op when idle. */
  cancel(): void;
  /** Terminates the worker and rejects further runs. */
  dispose(): void;
}
