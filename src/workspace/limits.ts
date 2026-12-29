/**
 * Processing limits. **ALL VALUES ARE PROVISIONAL** until Prompt 11 benchmarks (ADR-010/023);
 * they are configurable per workspace/tool and nothing else may hardcode them.
 */
export interface WorkspaceLimits {
  /** Inputs larger than this are refused before any processing (also checked on file selection). */
  hardBytes: number;
  /** Above this, typing no longer starts a run by itself. Opening, pasting and settings still do. */
  softBytes: number;
  /** At or below this, an inline engine (if provided) runs on the main thread; above → worker. */
  workerThresholdBytes: number;
  /** A worker run exceeding this is terminated and reported as a timeout. */
  timeoutMs: number;
  /** Quiet period after the last edit before automatic processing starts. */
  debounceMs: number;
  /** Above this many UTF-16 units the editor drops syntax highlighting (ADR-023). */
  highlightMaxChars: number;
  /** A longer result is shown up to here; Copy and Download always give all of it. */
  previewMaxChars: number;
}

export const PROVISIONAL_LIMITS: WorkspaceLimits = {
  hardBytes: 20_000_000,
  softBytes: 1_000_000,
  workerThresholdBytes: 256 * 1024,
  timeoutMs: 30_000,
  debounceMs: 300,
  highlightMaxChars: 50_000_000,
  previewMaxChars: 100_000_000,
};
