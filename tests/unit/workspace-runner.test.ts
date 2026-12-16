import { describe, expect, it } from 'vitest';
import type { Engine } from '../../src/workspace/contracts';
import {
  exposeEngine,
  isWorkerRequest,
  type WorkerScopeLike,
} from '../../src/workspace/expose-engine';
import { createRunner } from '../../src/workspace/runner';
import { FakeWorker, ManualTimers, flush, okResult, resultMsg } from './workspace-helpers';

function setup(over: { inline?: Engine<unknown>; threshold?: number; timeoutMs?: number } = {}) {
  const workers: FakeWorker[] = [];
  const timers = new ManualTimers();
  const runner = createRunner({
    createWorker: () => {
      const w = new FakeWorker();
      workers.push(w);
      return w;
    },
    inline: over.inline,
    workerThresholdBytes: over.threshold ?? 100,
    timeoutMs: over.timeoutMs ?? 1000,
    timers,
    now: () => 0,
  });
  return { runner, workers, timers };
}
const big = { inputBytes: 1_000 };
const small = { inputBytes: 10 };

describe('runner — worker path', () => {
  it('assigns increasing run IDs and resolves with the matching worker response', async () => {
    const { runner, workers } = setup();
    const a = runner.run('x', { o: 1 }, big);
    expect(workers).toHaveLength(1);
    expect(workers[0]?.sent[0]).toEqual({
      type: 'run',
      runId: a.runId,
      input: 'x',
      options: { o: 1 },
    });
    workers[0]?.emit(resultMsg(a.runId, 'X'));
    expect(await a.promise).toMatchObject({
      kind: 'result',
      runId: a.runId,
      via: 'worker',
      result: { output: 'X' },
    });
    const b = runner.run('y', {}, big);
    expect(b.runId).toBeGreaterThan(a.runId);
    expect(workers).toHaveLength(1); // worker reused between runs
  });

  it('DELAYED-RESPONSE REGRESSION: a late reply from a superseded run is never applied', async () => {
    const { runner, workers } = setup();
    const first = runner.run('first', {}, big);
    const second = runner.run('second', {}, big); // supersedes: first worker terminated, new worker created
    expect(await first.promise).toEqual({ kind: 'cancelled', runId: first.runId });
    expect(workers[0]?.terminated).toBe(true);
    expect(workers).toHaveLength(2);

    workers[0]?.emit(resultMsg(first.runId, 'STALE FIRST')); // arrives late from the dead worker
    workers[1]?.emit(resultMsg(first.runId, 'STALE FIRST')); // even if mis-routed to the live worker
    workers[1]?.emit(resultMsg(second.runId, 'SECOND'));
    expect(await second.promise).toMatchObject({ kind: 'result', result: { output: 'SECOND' } });
  });

  it('cancel() terminates the worker and resolves cancelled; the next run uses a fresh worker', async () => {
    const { runner, workers } = setup();
    const a = runner.run('x', {}, big);
    runner.cancel();
    expect(await a.promise).toEqual({ kind: 'cancelled', runId: a.runId });
    expect(workers[0]?.terminated).toBe(true);
    runner.run('y', {}, big);
    expect(workers).toHaveLength(2);
    runner.cancel();
    runner.cancel(); // idle → no-op
  });

  it('timeout terminates the worker and reports TIMEOUT', async () => {
    const { runner, workers, timers } = setup({ timeoutMs: 500 });
    const a = runner.run('x', {}, big);
    timers.advance(499);
    workers[0]?.emit({ type: 'progress', runId: a.runId, done: 1, total: 2 }); // progress doesn't extend it
    timers.advance(1);
    expect(await a.promise).toMatchObject({
      kind: 'failed',
      code: 'TIMEOUT',
      message: expect.stringContaining('500 ms'),
    });
    expect(workers[0]?.terminated).toBe(true);
    expect(timers.pending).toBe(0);
  });

  it('a worker crash fails the run, drops the worker and recovers on the next run', async () => {
    const { runner, workers } = setup();
    const a = runner.run('x', {}, big);
    workers[0]?.crash('Uncaught Error: boom');
    expect(await a.promise).toMatchObject({
      kind: 'failed',
      code: 'WORKER_ERROR',
      message: 'Uncaught Error: boom',
    });
    expect(workers[0]?.terminated).toBe(true);
    const b = runner.run('y', {}, big);
    expect(workers).toHaveLength(2);
    workers[1]?.emit(resultMsg(b.runId, 'ok'));
    expect(await b.promise).toMatchObject({ kind: 'result' });
  });

  it('an engine error response fails only that run and keeps the worker', async () => {
    const { runner, workers } = setup();
    const a = runner.run('x', {}, big);
    workers[0]?.emit({ type: 'error', runId: a.runId, message: 'engine exploded' });
    expect(await a.promise).toMatchObject({
      kind: 'failed',
      code: 'ENGINE_THREW',
      message: 'engine exploded',
    });
    expect(workers[0]?.terminated).toBe(false);
  });

  it('malformed responses fail the run; responses with other run IDs are ignored', async () => {
    const { runner, workers } = setup();
    const a = runner.run('x', {}, big);
    workers[0]?.emit(resultMsg(a.runId + 99, 'someone else')); // ignored
    workers[0]?.emit({ type: 'result', runId: a.runId, result: { ok: 'yes' } }); // malformed → fail
    expect(await a.promise).toMatchObject({ kind: 'failed', code: 'INVALID_RESPONSE' });
    const b = runner.run('y', {}, big);
    workers[1]?.emit(undefined); // messageerror path
    expect(await b.promise).toMatchObject({ kind: 'failed', code: 'INVALID_RESPONSE' });
  });

  it('forwards progress for the active run only', async () => {
    const { runner, workers } = setup();
    const seen: number[] = [];
    const a = runner.run('x', {}, { ...big, onProgress: (d) => seen.push(d) });
    workers[0]?.emit({ type: 'progress', runId: a.runId, done: 1, total: 4 });
    workers[0]?.emit({ type: 'progress', runId: a.runId + 1, done: 2, total: 4 });
    workers[0]?.emit(resultMsg(a.runId, ''));
    await a.promise;
    workers[0]?.emit({ type: 'progress', runId: a.runId, done: 3, total: 4 });
    expect(seen).toEqual([1]);
  });

  it('createWorker failure → WORKER_UNAVAILABLE; postMessage failure → WORKER_ERROR', async () => {
    const r1 = createRunner({
      createWorker: () => {
        throw new Error('CSP blocked worker');
      },
      workerThresholdBytes: 0,
      timeoutMs: 1000,
    });
    expect(await r1.run('x', {}, big).promise).toMatchObject({
      kind: 'failed',
      code: 'WORKER_UNAVAILABLE',
      message: 'CSP blocked worker',
    });
    const bad = new FakeWorker();
    bad.postMessage = () => {
      throw new Error('DataCloneError');
    };
    const r2 = createRunner({ createWorker: () => bad, workerThresholdBytes: 0, timeoutMs: 1000 });
    expect(await r2.run('x', {}, big).promise).toMatchObject({
      kind: 'failed',
      code: 'WORKER_ERROR',
    });
    expect(bad.terminated).toBe(true);
  });

  it('dispose() terminates the worker, cancels the active run and rejects further runs', async () => {
    const { runner, workers, timers } = setup();
    const a = runner.run('x', {}, big);
    runner.dispose();
    expect(await a.promise).toMatchObject({ kind: 'cancelled' });
    expect(workers[0]?.terminated).toBe(true);
    expect(timers.pending).toBe(0);
    expect(await runner.run('y', {}, big).promise).toMatchObject({
      kind: 'failed',
      code: 'DISPOSED',
    });
    expect(workers).toHaveLength(1);
  });
});

describe('runner — inline path', () => {
  const upper: Engine<unknown> = (input) => okResult(input.toUpperCase());

  it('runs small inputs inline (no worker) and large inputs in the worker', async () => {
    const { runner, workers } = setup({ inline: upper, threshold: 100 });
    expect(await runner.run('abc', {}, small).promise).toMatchObject({
      kind: 'result',
      via: 'inline',
      result: { output: 'ABC' },
    });
    expect(workers).toHaveLength(0);
    runner.run('abc', {}, { inputBytes: 101 });
    expect(workers).toHaveLength(1);
  });

  it('a superseded or cancelled inline run never executes', async () => {
    let executed = 0;
    const { runner } = setup({ inline: (i) => (executed++, okResult(i)) });
    const a = runner.run('a', {}, small);
    const b = runner.run('b', {}, small);
    expect(await a.promise).toMatchObject({ kind: 'cancelled' });
    expect(await b.promise).toMatchObject({ kind: 'result' });
    const c = runner.run('c', {}, small);
    runner.cancel();
    expect(await c.promise).toMatchObject({ kind: 'cancelled' });
    await flush();
    expect(executed).toBe(1);
  });

  it('an inline engine that throws becomes ENGINE_THREW', async () => {
    const { runner } = setup({
      inline: () => {
        throw new Error('bad');
      },
    });
    expect(await runner.run('a', {}, small).promise).toMatchObject({
      kind: 'failed',
      code: 'ENGINE_THREW',
      message: 'bad',
    });
  });
});

describe('exposeEngine (worker host)', () => {
  function scope() {
    const posted: unknown[] = [];
    let listener: ((e: { data: unknown }) => void) | undefined;
    const s: WorkerScopeLike = {
      addEventListener: (_t, l) => (listener = l),
      postMessage: (m) => void posted.push(m),
    };
    return { s, posted, send: (data: unknown) => listener?.({ data }) };
  }

  it('answers each valid request with the same runId and a measured duration', () => {
    const { s, posted, send } = scope();
    let t = 0;
    exposeEngine(
      (input, opts, ctx) => (ctx.progress(1, 2), okResult(`${input}|${JSON.stringify(opts)}`)),
      s,
      () => (t += 5),
    );
    send({ type: 'run', runId: 7, input: 'hi', options: { a: 1 } });
    expect(posted).toEqual([
      { type: 'progress', runId: 7, done: 1, total: 2 },
      { type: 'result', runId: 7, durationMs: 5, result: okResult('hi|{"a":1}') },
    ]);
  });

  it('turns an engine exception into an error response and keeps serving', () => {
    const { s, posted, send } = scope();
    exposeEngine((input) => {
      if (input === 'boom') throw new Error('kaboom');
      return okResult(input);
    }, s);
    send({ type: 'run', runId: 1, input: 'boom', options: {} });
    send({ type: 'run', runId: 2, input: 'fine', options: {} });
    expect(posted[0]).toEqual({ type: 'error', runId: 1, message: 'kaboom' });
    expect(posted[1]).toMatchObject({ type: 'result', runId: 2 });
  });

  it('ignores messages that are not valid run requests', () => {
    const { s, posted, send } = scope();
    exposeEngine(() => okResult(''), s);
    for (const bad of [
      null,
      'run',
      { type: 'run' },
      { type: 'run', runId: 1.5, input: '' },
      { type: 'other', runId: 1, input: '' },
      { type: 'run', runId: 1, input: 5 },
    ])
      send(bad);
    expect(posted).toEqual([]);
    expect(isWorkerRequest({ type: 'run', runId: 1, input: '', options: undefined })).toBe(true);
  });
});
