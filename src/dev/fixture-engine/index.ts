/**
 * DEV-ONLY deterministic engine that exercises every workspace state (Prompt 10). Not an
 * `src/engines/*` tool engine, never registered, and never part of a production build
 * (check:build fails if this marker string appears in dist/): cdt-fixture-engine
 *
 * Behaviour: output = input with whitespace runs collapsed to one space (trimmed). Directives
 * anywhere in the input select deterministic behaviours:
 *   @@delay:<ms>  busy-wait (worker only!) with progress events → "processing", cancel, timeout, races
 *   @@invalid     not ok: error diagnostic at the directive, with an undoable "remove" fix
 *   @@warn        ok, plus a warning diagnostic at the directive
 *   @@throw       the engine throws → ENGINE_THREW
 *   @@crash       handled by worker.ts: an uncaught worker error → WORKER_ERROR
 * Option `escapeNonAscii` rewrites every UTF-16 unit above U+007F as \uXXXX.
 */
import type { Diagnostic, Engine, EngineContext } from '../../workspace/contracts';

export interface FixtureOptions {
  escapeNonAscii?: boolean;
}

function positionOf(input: string, offset: number): { line: number; column: number } {
  const before = input.slice(0, offset);
  const lineStart = before.lastIndexOf('\n') + 1;
  return {
    line: before.split('\n').length,
    column: Array.from(before.slice(lineStart)).length + 1,
  };
}

function busyWait(ms: number, ctx: EngineContext): void {
  const start = Date.now();
  let lastReport = start;
  while (Date.now() - start < ms) {
    if (Date.now() - lastReport >= 100) {
      lastReport = Date.now();
      ctx.progress(lastReport - start, ms);
    }
  }
}

export const fixtureEngine: Engine<FixtureOptions> = (input, options, ctx) => {
  const delay = /@@delay:(\d+)/.exec(input);
  if (delay) busyWait(Number(delay[1]), ctx);
  if (input.includes('@@throw')) throw new Error('The fixture engine threw on purpose.');

  const invalidAt = input.indexOf('@@invalid');
  if (invalidAt >= 0) {
    const diagnostic: Diagnostic = {
      severity: 'error',
      code: 'FIXTURE_INVALID',
      message: 'The directive @@invalid marks this input as invalid. Remove it to continue.',
      ...positionOf(input, invalidAt),
      offset: invalidAt,
      fix: {
        label: 'Remove @@invalid',
        edits: [{ from: invalidAt, to: invalidAt + '@@invalid'.length, insert: '' }],
      },
    };
    return { ok: false, diagnostics: [diagnostic] };
  }

  let output = input.replace(/\s+/g, ' ').trim();
  if (options.escapeNonAscii)
    output = output.replace(
      /[^\p{ASCII}]/gu,
      (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
    );

  const diagnostics: Diagnostic[] = [];
  const warnAt = input.indexOf('@@warn');
  if (warnAt >= 0)
    diagnostics.push({
      severity: 'warning',
      code: 'FIXTURE_WARNING',
      message: 'The directive @@warn produces a warning but the output is still valid.',
      ...positionOf(input, warnAt),
      offset: warnAt,
    });
  return { ok: true, output, diagnostics };
};
