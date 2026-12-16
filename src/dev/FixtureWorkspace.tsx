/**
 * DEV-ONLY island: ToolWorkspace + the deterministic fixture engine. Query parameters configure
 * limits/mode so tests can exercise every state without touching production code:
 *   ?mode=worker (default) | inline | mixed&threshold=<bytes>
 *   &hard=<bytes> &soft=<bytes> &timeout=<ms> &debounce=<ms>
 * `window.__cdtFixture` exposes worker lifecycle counters (never user content).
 */
import { ToolWorkspace, type WorkspaceConfig } from '../islands/workspace/ToolWorkspace';
import type { WorkspaceLimits } from '../workspace/limits';
import { fixtureEngine, type FixtureOptions } from './fixture-engine';

const query = new URLSearchParams(window.location.search);
const num = (key: string): number | undefined => {
  const v = query.get(key);
  return v !== null && /^\d+$/.test(v) ? Number(v) : undefined;
};
const mode = query.get('mode') ?? 'worker';

const limits: Partial<WorkspaceLimits> = {
  ...(num('hard') !== undefined && { hardBytes: num('hard') as number }),
  ...(num('soft') !== undefined && { softBytes: num('soft') as number }),
  ...(num('timeout') !== undefined && { timeoutMs: num('timeout') as number }),
  ...(num('debounce') !== undefined && { debounceMs: num('debounce') as number }),
  ...(mode === 'inline' && { workerThresholdBytes: Number.MAX_SAFE_INTEGER }),
  ...(mode === 'mixed' && { workerThresholdBytes: num('threshold') ?? 64 }),
};

const config: WorkspaceConfig = {
  toolName: 'Fixture Tool',
  inputLabel: 'Input text',
  outputLabel: 'Collapsed output',
  language: 'json',
  sampleInput: '{\n  "service": "fixture",\n  "tags": ["a",   "b"]\n}\n',
  processLabel: 'Process',
  validLabel: 'Valid input',
  invalidLabel: 'Invalid input',
  downloadName: 'fixture-output.txt',
  downloadMime: 'text/plain',
  accept: '.txt,.json,text/plain,application/json',
  inputPlaceholder: 'Paste or type text here…',
  outputPlaceholder: 'Output appears here',
  options: [
    {
      type: 'checkbox',
      id: 'escapeNonAscii',
      label: 'Escape non-ASCII characters',
      default: false,
    },
  ],
  limits,
};

interface Counters {
  workersCreated: number;
  workersTerminated: number;
}
const counters: Counters = { workersCreated: 0, workersTerminated: 0 };
(window as unknown as { __cdtFixture: Counters }).__cdtFixture = counters;

function createWorker(): Worker {
  const worker = new Worker(new URL('./fixture-engine/worker.ts', import.meta.url), {
    type: 'module',
  });
  counters.workersCreated++;
  const terminate = worker.terminate.bind(worker);
  worker.terminate = () => {
    counters.workersTerminated++;
    terminate();
  };
  return worker;
}

export default function FixtureWorkspace() {
  return (
    <ToolWorkspace<FixtureOptions>
      config={config}
      createWorker={createWorker}
      {...(mode === 'inline' || mode === 'mixed' ? { inlineEngine: fixtureEngine } : {})}
    />
  );
}
