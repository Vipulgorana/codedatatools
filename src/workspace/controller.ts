/**
 * Workspace state machine (ARCHITECTURE.md §5.2). Framework-free; the React island binds it with
 * useSyncExternalStore. It never holds the input text — it pulls it with `getInput()` only when
 * processing starts (avoids an O(n) copy per keystroke) — and never persists or logs anything.
 *
 *   empty ──edit──► dirty ──(auto debounce | manual)──► processing ──ok──► success
 *     ▲               ▲  ▲                                  │  │ not ok──► invalid (output cleared)
 *     └──edit(empty)──┴──┴────────── edit during run ◄──────┘  │ crash/timeout──► failed
 *                                                              └ user cancel──► cancelled
 *
 * Staleness: every edit/option change bumps `inputRevision`. Output is stale whenever
 * `outputRevision !== inputRevision`; stale output can never be exported (copy/download).
 * Late results are dropped by (runId, revision) so a delayed response cannot overwrite newer state.
 */
import type { Diagnostic, FailureCode, RunId, Runner } from './contracts';
import { formatBytes } from './format';
import type { WorkspaceLimits } from './limits';
import type { Timers } from './runner';
import { utf8ByteLength } from './utf8';

export type Status =
  'empty' | 'dirty' | 'processing' | 'success' | 'invalid' | 'cancelled' | 'failed';

export interface RunStats {
  inputBytes: number;
  /** null when the run produced no output (invalid input). */
  outputBytes: number | null;
  savedBytes: number | null;
  savedPercent: number | null;
  /** Wall time from request to response (includes worker round-trip), measured with performance.now(). */
  durationMs: number;
}

export interface WorkspaceState {
  status: Status;
  auto: boolean;
  /** True when a typed change to an input above limits.softBytes waits for the button. */
  autoSuspended: boolean;
  isEmpty: boolean;
  inputRevision: number;
  outputRevision: number | null;
  output: string | null;
  outputData: unknown | null;
  diagnostics: Diagnostic[];
  stats: RunStats | null;
  failure: { code: FailureCode; message: string } | null;
  progress: { done: number; total: number } | null;
  options: unknown;
}

export const isStale = (s: WorkspaceState): boolean =>
  s.output !== null && s.outputRevision !== s.inputRevision;
/** Copy/download are allowed only for fresh, successful output. */
export const canExport = (s: WorkspaceState): boolean =>
  s.status === 'success' && s.output !== null && !isStale(s);

export interface ControllerDeps {
  isBlank?: (input: string) => boolean;
  getInput: () => string;
  runner: Runner;
  limits: WorkspaceLimits;
  auto?: boolean;
  options?: unknown;
  now?: () => number;
  timers?: Timers;
}

export interface Controller {
  getState(): WorkspaceState;
  subscribe(listener: () => void): () => void;
  /**
   * Call after every input change. `length` = UTF-16 length of the input. `loaded`: the text was
   * opened or pasted, not typed, so it is processed once whatever its size is.
   */
  edit(info: { length: number; loaded?: boolean }): void;
  process(): void;
  cancel(): void;
  setAuto(auto: boolean): void;
  setOptions(options: unknown): void;
  setBinaryInput(file: { name: string; bytes: Uint8Array } | null): void;
  dispose(): void;
}

const defaultTimers: Timers = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>),
};

export function createController(deps: ControllerDeps): Controller {
  const { runner, limits } = deps;
  const now = deps.now ?? (() => performance.now());
  const timers = deps.timers ?? defaultTimers;
  const listeners = new Set<() => void>();
  let timer: unknown;
  let activeRunId: RunId | null = null;
  let binaryInput: { name: string; bytes: Uint8Array } | null = null;
  let disposed = false;
  let state: WorkspaceState = {
    status: 'empty',
    auto: deps.auto ?? true,
    autoSuspended: false,
    isEmpty: true,
    inputRevision: 0,
    outputRevision: null,
    output: null,
    outputData: null,
    diagnostics: [],
    stats: null,
    failure: null,
    progress: null,
    options: deps.options,
  };

  function set(patch: Partial<WorkspaceState>): void {
    if (disposed) return;
    state = { ...state, ...patch };
    for (const l of [...listeners]) l();
  }
  function clearTimer(): void {
    if (timer !== undefined) timers.clearTimeout(timer);
    timer = undefined;
  }

  /** Exact only when it can matter: UTF-16 length bounds the byte length to [length, 3·length]. */
  function exceeds(length: number, limit: number): boolean {
    if (length > limit) return true;
    if (length * 3 <= limit) return false;
    return utf8ByteLength(deps.getInput()) > limit;
  }

  function schedule(): void {
    clearTimer();
    timer = timers.setTimeout(() => {
      timer = undefined;
      process();
    }, limits.debounceMs);
  }

  /** Any change that makes existing output out of date (edit, option change). */
  function invalidate(length: number, typed = false): void {
    clearTimer();
    if (activeRunId !== null) {
      activeRunId = null;
      runner.cancel(); // the user moved on: stop the superseded run
    }
    const inputRevision = state.inputRevision + 1;
    if (length === 0) {
      set({
        inputRevision,
        isEmpty: true,
        status: 'empty',
        output: null,
        outputData: null,
        outputRevision: null,
        diagnostics: [],
        stats: null,
        failure: null,
        progress: null,
        autoSuspended: false,
      });
      return;
    }
    const autoSuspended = typed && state.auto && exceeds(length, limits.softBytes);
    set({
      inputRevision,
      isEmpty: false,
      status: 'dirty',
      diagnostics: [],
      failure: null,
      progress: null,
      autoSuspended,
    });
    if (state.auto && !autoSuspended) schedule();
  }

  function process(): void {
    clearTimer();
    if (disposed || (state.isEmpty && !binaryInput)) return;
    const activeBinary = binaryInput;
    const input = activeBinary ? '' : deps.getInput();
    const inputBytes = activeBinary ? activeBinary.bytes.length : utf8ByteLength(input);
    if (!activeBinary && (input.length === 0 || deps.isBlank?.(input))) {
      invalidate(0);
      return;
    }
    if (inputBytes > limits.hardBytes) {
      set({
        status: 'failed',
        diagnostics: [],
        progress: null,
        failure: {
          code: 'INPUT_TOO_LARGE',
          message: `The input is ${formatBytes(inputBytes)}. This tool takes up to ${formatBytes(limits.hardBytes)}.`,
        },
      });
      return;
    }
    const revision = state.inputRevision;
    const started = now();
    const runOptions = activeBinary
      ? {
          ...(typeof state.options === 'object' && state.options !== null
            ? (state.options as Record<string, unknown>)
            : {}),
          binaryBytes: activeBinary.bytes,
        }
      : state.options;
    const { runId, promise } = runner.run(input, runOptions, {
      inputBytes,
      onProgress: (done, total) => {
        if (activeRunId === runId) set({ progress: { done, total } });
      },
    });
    activeRunId = runId;
    set({
      status: 'processing',
      failure: null,
      diagnostics: [],
      progress: null,
      autoSuspended: false,
    });

    void promise.then((outcome) => {
      // Late or superseded response → ignored (delayed-response regression guard).
      if (outcome.runId !== activeRunId || revision !== state.inputRevision) return;
      activeRunId = null;
      if (outcome.kind === 'cancelled') {
        set({ status: 'cancelled', progress: null });
      } else if (outcome.kind === 'failed') {
        set({
          status: 'failed',
          progress: null,
          failure: { code: outcome.code, message: outcome.message },
        });
      } else {
        const durationMs = now() - started;
        const { result } = outcome;
        if (result.ok) {
          const output = result.output ?? '';
          const outputData = result.data ?? null;
          const dataObj =
            typeof outputData === 'object' && outputData !== null
              ? (outputData as Record<string, unknown>)
              : null;
          const outputBytes =
            dataObj && typeof dataObj['outputByteLength'] === 'number'
              ? (dataObj['outputByteLength'] as number)
              : utf8ByteLength(output);
          const savedBytes = inputBytes - outputBytes;
          set({
            status: 'success',
            output,
            outputData,
            outputRevision: revision,
            diagnostics: result.diagnostics,
            progress: null,
            stats: {
              inputBytes,
              outputBytes,
              savedBytes,
              savedPercent: inputBytes > 0 ? (savedBytes / inputBytes) * 100 : 0,
              durationMs,
            },
          });
        } else {
          set({
            status: 'invalid',
            output: null,
            outputData: null,
            outputRevision: null,
            diagnostics: result.diagnostics,
            progress: null,
            stats: {
              inputBytes,
              outputBytes: null,
              savedBytes: null,
              savedPercent: null,
              durationMs,
            },
          });
        }
      }
    });
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    edit: ({ length, loaded }) => invalidate(length, loaded !== true),
    process,
    cancel() {
      if (state.status !== 'processing') return;
      activeRunId = null;
      runner.cancel();
      set({ status: 'cancelled', progress: null });
    },
    setAuto(auto) {
      clearTimer();
      set({ auto, autoSuspended: false });
      if (auto && state.status === 'dirty') schedule();
    },
    setOptions(options) {
      state = { ...state, options };
      if (state.isEmpty && !binaryInput) set({});
      else
        invalidate(
          binaryInput ? Math.max(1, binaryInput.bytes.length) : Math.max(1, deps.getInput().length),
        );
    },
    setBinaryInput(file) {
      binaryInput = file;
      if (file) {
        invalidate(Math.max(1, file.bytes.length));
      }
    },
    dispose() {
      clearTimer();
      activeRunId = null;
      binaryInput = null;
      runner.dispose();
      state = {
        ...state,
        output: null,
        outputData: null,
        outputRevision: null,
        diagnostics: [],
        stats: null,
        progress: null,
      };
      disposed = true;
      listeners.clear();
    },
  };
}
