import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import {
  engine,
  JSON_TO_TYPESCRIPT_ERROR_CODES,
  JSON_TO_TYPESCRIPT_WARNING_CODES,
  TS_MAX_DEPTH,
} from './index';

const ctx = { progress: () => undefined };

/** Independent TypeScript compiler oracle (devDependency `typescript`) validating generated code compiles cleanly under strict mode. */
function assertCompilesStrictly(code: string): void {
  const fileName = 'generated.ts';
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  };
  const host = ts.createCompilerHost(options);
  const origGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (name, languageVersion) => {
    if (name === fileName) return ts.createSourceFile(name, code, languageVersion, true);
    return origGetSourceFile(name, languageVersion);
  };
  host.fileExists = (name) => name === fileName || ts.sys.fileExists(name);
  host.readFile = (name) => (name === fileName ? code : ts.sys.readFile(name));

  const program = ts.createProgram([fileName], options, host);
  const diags = ts.getPreEmitDiagnostics(program, program.getSourceFile(fileName));
  expect(
    diags.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')),
    code,
  ).toEqual([]);
}

describe('json-to-typescript', () => {
  it('generates compiling interfaces with optional properties, mixed unions, reserved words and quoted keys', () => {
    const input = JSON.stringify({
      class: 'reserved-key',
      'first-name': 'Ada',
      '123num': true,
      emptyList: [],
      mixed: [1, 'two', null],
      users: [
        { id: 1, name: 'Ada', profile: { role: 'admin' } },
        { id: 2, name: 'Grace', tags: ['eng'] },
      ],
    });
    const res = engine(
      input,
      { rootName: 'array', declarationKind: 'interface', useReadonly: true },
      ctx,
    );
    expect(res.ok).toBe(true);
    const out = res.output ?? '';
    assertCompilesStrictly(out);
    expect(out).toContain('export interface ArrayType');
    expect(out).toContain('readonly "first-name": string;');
    expect(out).toContain('readonly "123num": boolean;');
    expect(out).toContain('readonly emptyList: readonly unknown[];');
    expect(out).toContain('readonly mixed: readonly (number | string | null)[];');
    expect(out).toContain('readonly profile?: Profile;');
    expect(out).toContain('readonly tags?: readonly string[];');
  });

  it('disambiguates colliding nested interface names and warns on integers exceeding safe precision', () => {
    const input = JSON.stringify({
      id: 1,
      meta: { createdBy: { code: 1 } },
      audit: { createdBy: { email: 'a@b.c' } },
    }).replace('1', '90071992547409931234');
    const res = engine(input, { declarationKind: 'type' }, ctx);
    expect(res.ok).toBe(true);
    assertCompilesStrictly(res.output ?? '');
    expect(res.output).toContain('export type CreatedBy =');
    expect(res.output).toContain('export type CreatedBy2 =');
    expect(res.diagnostics.map((d) => d.code)).toContain('TS_PRECISION_LOSS_WARNING');
  });

  it('keeps deterministic output for identical inputs and handles duplicate keys cleanly', () => {
    const input = '{"x":1,"x":"one","item":{"v":true}}';
    const a = engine(input, undefined, ctx);
    const b = engine(input, undefined, ctx);
    expect(a.output).toBe(b.output);
    assertCompilesStrictly(a.output ?? '');
    expect(a.output).toContain('x: number | string;');
    expect(a.diagnostics.map((d) => d.code)).toContain('JSON_DUPLICATE_KEY');
  });

  it('rejects malformed JSON and enforces depth limits cleanly', () => {
    expect(engine('{bad}', undefined, ctx).ok).toBe(false);
    const tooDeep = '{"a":'.repeat(TS_MAX_DEPTH + 1) + '1' + '}'.repeat(TS_MAX_DEPTH + 1);
    expect(engine(tooDeep, undefined, ctx).diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');
  });

  it('matches documented error and warning codes', () => {
    const md = readFileSync('src/content/tools/json-to-typescript.md', 'utf8');
    for (const code of [...JSON_TO_TYPESCRIPT_ERROR_CODES, ...JSON_TO_TYPESCRIPT_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});

describe('unions for repeated words', () => {
  const types = (value: unknown, literalUnions = true): string => {
    const out = engine(JSON.stringify(value), { literalUnions }, ctx).output ?? '';
    assertCompilesStrictly(out);
    return out;
  };
  const states = ['open', 'closed', 'open', 'closed'];

  it('writes the words of a list, and stays off by default', () => {
    const list = states.map((state) => ({ state }));
    expect(types(list)).toContain('state: "open" | "closed";');
    expect(types(list, false)).toContain('state: string;');
  });
  it('counts the words of every object, also inside lists and next to null', () => {
    const list = [
      { tags: ['a', 'b'], s: null },
      { tags: ['b', 'c'], s: 'x' },
      { tags: ['a', 'c'], s: 'y' },
      { tags: [], s: 'x' },
      { tags: ['b'], s: 'y' },
    ];
    const out = types(list);
    expect(out).toContain('"a" | "b" | "c"');
    expect(out).toContain('s: null | "x" | "y";');
  });
  it('keeps string where the words hardly repeat or are too many', () => {
    expect(types(['Ada', 'Bob', 'Cleo', 'Ada'])).toContain('string[]');
    const many = Array.from({ length: 11 }, (_, i) => `w${i}`);
    expect(types([...many, ...many, ...many])).toContain('string[]');
    expect(types(['a', 'a', 'a', 'a'])).toContain('string[]');
  });
});
