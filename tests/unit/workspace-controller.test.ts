import { describe, expect, it } from 'vitest';
import { canExport, createController, isStale } from '../../src/workspace/controller';
import { PROVISIONAL_LIMITS, type WorkspaceLimits } from '../../src/workspace/limits';
import { FakeRunner, ManualTimers, flush } from './workspace-helpers';

const limits: WorkspaceLimits = {
  ...PROVISIONAL_LIMITS,
  debounceMs: 300,
  softBytes: 1000,
  hardBytes: 5000,
};

function setup(over: { auto?: boolean; limits?: Partial<WorkspaceLimits> } = {}) {
  const runner = new FakeRunner();
  const timers = new ManualTimers();
  let text = '';
  let clock = 0;
  const controller = createController({
    getInput: () => text,
    runner,
    limits: { ...limits, ...over.limits },
    auto: over.auto ?? true,
    timers,
    now: () => (clock += 10),
    options: { escape: false },
  });
  const type = (t: string) => {
    text = t;
    controller.edit({ length: t.length });
  };
  return { controller, runner, timers, type, s: () => controller.getState() };
}

describe('workspace state machine', () => {
  it('starts empty; typing → dirty; clearing → empty again with output removed', async () => {
    const { runner, timers, type, s } = setup();
    expect(s().status).toBe('empty');
    type('a b');
    expect(s().status).toBe('dirty');
    timers.advance(300);
    runner.succeed(0, 'ab');
    await flush();
    expect(s()).toMatchObject({ status: 'success', output: 'ab' });
    type('');
    expect(s()).toMatchObject({ status: 'empty', output: null, stats: null, isEmpty: true });
    expect(canExport(s())).toBe(false);
  });

  it('debounces automatic processing: rapid typing starts exactly one run with the final input', async () => {
    const { runner, timers, type } = setup();
    type('a');
    timers.advance(200);
    type('ab');
    timers.advance(200);
    type('abc');
    expect(runner.runs).toHaveLength(0);
    timers.advance(300);
    expect(runner.runs).toHaveLength(1);
    expect(runner.runs[0]).toMatchObject({ input: 'abc', options: { escape: false } });
  });

  it('manual mode never processes on its own; process() runs and succeeds with computed stats', async () => {
    const { controller, runner, timers, type, s } = setup({ auto: false });
    type('héllo   world'); // 13 UTF-16 units, 14 UTF-8 bytes (é = 2)
    timers.advance(5000);
    expect(runner.runs).toHaveLength(0);
    expect(s().status).toBe('dirty');
    controller.process();
    expect(s().status).toBe('processing');
    runner.succeed(0, 'héllo world');
    await flush();
    expect(s().stats).toMatchObject({
      inputBytes: 14,
      outputBytes: 12,
      savedBytes: 2,
      durationMs: 10,
    });
    expect(s().stats?.savedPercent).toBeCloseTo((2 / 14) * 100, 5);
    expect(canExport(s())).toBe(true);
  });

  it('invalid input clears output, keeps diagnostics and reports null output stats', async () => {
    const { controller, runner, type, s } = setup({ auto: false });
    type('x');
    controller.process();
    runner.succeed(0, 'x');
    await flush();
    type('y');
    controller.process();
    const r = runner.runs[1];
    r?.resolve({
      kind: 'result',
      runId: r.runId,
      via: 'worker',
      durationMs: 1,
      result: {
        ok: false,
        diagnostics: [
          { severity: 'error', code: 'E', message: 'bad', line: 1, column: 1, offset: 0 },
        ],
      },
    });
    await flush();
    expect(s()).toMatchObject({ status: 'invalid', output: null, outputRevision: null });
    expect(s().diagnostics).toHaveLength(1);
    expect(s().stats).toMatchObject({
      inputBytes: 1,
      outputBytes: null,
      savedBytes: null,
      savedPercent: null,
    });
    expect(canExport(s())).toBe(false);
  });

  it('STALE OUTPUT: any edit after success makes output stale and blocks export until reprocessed', async () => {
    const { controller, runner, type, s } = setup({ auto: false });
    type('a');
    controller.process();
    runner.succeed(0, 'A');
    await flush();
    expect(isStale(s())).toBe(false);
    type('ab');
    expect(isStale(s())).toBe(true);
    expect(s().output).toBe('A'); // still shown (dimmed by the UI)…
    expect(canExport(s())).toBe(false); // …but never exportable
    controller.process();
    runner.succeed(1, 'AB');
    await flush();
    expect(isStale(s())).toBe(false);
    expect(canExport(s())).toBe(true);
  });

  it('DELAYED-RESPONSE REGRESSION: an old run resolving after a newer edit/run is discarded', async () => {
    const { controller, runner, type, s } = setup({ auto: false });
    type('first');
    controller.process();
    type('second'); // user edits while run 1 is in flight → run 1 cancelled
    expect(runner.cancels).toBe(1);
    controller.process();
    runner.succeed(0, 'LATE FIRST'); // run 1 "arrives" after the edit
    await flush();
    expect(s().output).toBeNull();
    expect(s().status).toBe('processing');
    runner.succeed(1, 'SECOND');
    await flush();
    expect(s()).toMatchObject({ status: 'success', output: 'SECOND' });
    // A response for the still-latest run but a stale revision is also dropped:
    controller.process();
    type('third');
    runner.succeed(2, 'LATE SECOND-RUN');
    await flush();
    expect(s().output).toBe('SECOND'); // unchanged (and stale)
    expect(isStale(s())).toBe(true);
  });

  it('cancel() during processing → cancelled, runner cancelled, late result ignored', async () => {
    const { controller, runner, type, s } = setup({ auto: false });
    type('x');
    controller.process();
    controller.cancel();
    expect(s().status).toBe('cancelled');
    expect(runner.cancels).toBe(1);
    runner.succeed(0, 'late');
    await flush();
    expect(s()).toMatchObject({ status: 'cancelled', output: null });
    controller.cancel(); // not processing → no-op
    expect(runner.cancels).toBe(1);
  });

  it('runner failures surface as failed with code and message; output from older revisions stays stale', async () => {
    const { controller, runner, type, s } = setup({ auto: false });
    type('x');
    controller.process();
    runner.succeed(0, 'X');
    await flush();
    type('xy');
    controller.process();
    const r = runner.runs[1];
    r?.resolve({ kind: 'failed', runId: r.runId, code: 'WORKER_ERROR', message: 'crashed' });
    await flush();
    expect(s()).toMatchObject({
      status: 'failed',
      failure: { code: 'WORKER_ERROR', message: 'crashed' },
    });
    expect(canExport(s())).toBe(false);
  });

  it('refuses inputs above the hard limit without calling the runner', () => {
    const { controller, runner, type, s } = setup({ auto: false });
    type('é'.repeat(3000)); // 6000 bytes > hardBytes 5000
    controller.process();
    expect(runner.runs).toHaveLength(0);
    expect(s()).toMatchObject({ status: 'failed', failure: { code: 'INPUT_TOO_LARGE' } });
    expect(s().failure?.message).toContain('5,000 B');
  });

  it('suspends automatic processing above the soft limit (exact bytes decide near the bound)', () => {
    const { controller, runner, timers, type, s } = setup();
    type('a'.repeat(1001));
    timers.advance(1000);
    expect(s()).toMatchObject({ autoSuspended: true, status: 'dirty' });
    expect(runner.runs).toHaveLength(0);
    type('é'.repeat(400)); // 400 units but 800 bytes → under the 1000-byte soft limit
    expect(s().autoSuspended).toBe(false);
    type('é'.repeat(600)); // 1200 bytes > 1000, though length*3 > limit > length
    expect(s().autoSuspended).toBe(true);
    controller.process(); // manual still works
    expect(runner.runs).toHaveLength(1);
    expect(s().autoSuspended).toBe(false);
  });

  it('processes a large text once when it is opened or pasted, or when a setting changes', () => {
    const { controller, runner, timers, type, s } = setup();
    type('a'.repeat(1001));
    controller.edit({ length: 1001, loaded: true });
    expect(s().autoSuspended).toBe(false);
    timers.advance(300);
    expect(runner.runs).toHaveLength(1);
    controller.setOptions({ escape: true });
    timers.advance(300);
    expect(runner.runs).toHaveLength(2);
    type('b'.repeat(1001));
    timers.advance(1000);
    expect(runner.runs).toHaveLength(2);
  });

  it('starts nothing for an opened text while updating by itself is off', () => {
    const { controller, runner, timers, type } = setup({ auto: false });
    type('a'.repeat(1001));
    controller.edit({ length: 1001, loaded: true });
    timers.advance(1000);
    expect(runner.runs).toHaveLength(0);
  });

  it('toggling auto on schedules a pending run; off cancels the timer', () => {
    const { controller, runner, timers, type } = setup({ auto: false });
    type('x');
    controller.setAuto(true);
    timers.advance(300);
    expect(runner.runs).toHaveLength(1);
    type('xy');
    controller.setAuto(false);
    timers.advance(1000);
    expect(runner.runs).toHaveLength(1);
  });

  it('option changes invalidate existing output and re-run with the new options', async () => {
    const { controller, runner, timers, type, s } = setup();
    type('x');
    timers.advance(300);
    runner.succeed(0, 'x');
    await flush();
    controller.setOptions({ escape: true });
    expect(isStale(s())).toBe(true);
    timers.advance(300);
    expect(runner.runs[1]).toMatchObject({ options: { escape: true } });
  });

  it('records progress only for the active run', () => {
    const { controller, runner, type, s } = setup({ auto: false });
    type('x');
    controller.process();
    runner.runs[0]?.progress?.(3, 10);
    expect(s().progress).toEqual({ done: 3, total: 10 });
    type('xx'); // supersedes
    runner.runs[0]?.progress?.(9, 10);
    expect(s().progress).toBeNull();
  });

  it('dispose() stops timers, disposes the runner and silences listeners', () => {
    const { controller, runner, timers, type } = setup();
    let notified = 0;
    controller.subscribe(() => notified++);
    type('x');
    const before = notified;
    controller.dispose();
    timers.advance(1000);
    type('y');
    expect(runner.disposed).toBe(true);
    expect(runner.runs).toHaveLength(0);
    expect(notified).toBe(before);
  });

  it('notifies subscribers on every state change and supports unsubscribe', () => {
    const { controller, type } = setup({ auto: false });
    let n = 0;
    const off = controller.subscribe(() => n++);
    type('a');
    type('ab');
    expect(n).toBe(2);
    off();
    type('abc');
    expect(n).toBe(2);
  });
});
