/**
 * Prompt 20 — security and privacy audit (SECURITY.md, TESTING.md §4.4): checks that apply to every
 * engine, the lint rules, the served headers, stored data and the privacy wording.
 */
import { NO_ANALYTICS_TOOL_IDS } from '../../src/analytics/config';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import {
  REGEX_MAX_CAPTURE_CHARS,
  replaceBounded,
  runRegexTest,
} from '../../src/engines/regex-test';
import { registry } from '../../src/registry';
import type { Engine } from '../../src/workspace/contracts';

const modules = import.meta.glob<{ engine?: Engine }>('../../src/engines/*/index.ts', {
  eager: true,
});
const engines = Object.entries(modules).flatMap(([file, mod]) =>
  mod.engine ? [[file.split('/').at(-2) ?? '', mod.engine] as const] : [],
);
const engine = (id: string): Engine => {
  const found = engines.find(([name]) => name === id);
  if (!found) throw new Error(`no engine ${id}`);
  return found[1];
};
const ctx = { progress: () => undefined };

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => ext.test(f) && !f.includes('.test.'))
    .map((f) => join(dir, f));
}

describe('Prompt 20 — hostile input', () => {
  const PROTO_JSON =
    '{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"toString":1}';
  const PROTO_INPUTS = [
    PROTO_JSON,
    `[${PROTO_JSON},${PROTO_JSON}]`,
    "{__proto__:{polluted:1},'constructor':{prototype:{polluted:1}},}",
    '__proto__:\n  polluted: 1\nconstructor:\n  prototype:\n    polluted: 1\n',
    '<__proto__ polluted="1"><constructor><prototype polluted="1"/></constructor></__proto__>',
    '__proto__{polluted:1}',
    'pattern=(?<__proto__>a) flags=g text=a __proto__=polluted',
    `${btoa('{"alg":"none","__proto__":{"polluted":1}}')}.${btoa(PROTO_JSON)}.`.replaceAll('=', ''),
    JSON.stringify({ left: PROTO_JSON, right: '{}' }),
  ];

  it.each(engines)('%s leaves Object.prototype unchanged and does not throw', (_, run) => {
    const before = Object.getOwnPropertyNames(Object.prototype).sort();
    for (const input of PROTO_INPUTS) {
      expect(() => run(input, undefined, ctx)).not.toThrow();
      expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    }
    expect(Object.getOwnPropertyNames(Object.prototype).sort()).toEqual(before);
  });

  it.each(['json-format', 'json-minify', 'json-repair', 'json-to-yaml', 'json-to-typescript'])(
    '%s keeps a "__proto__" key as ordinary data',
    (id) => {
      const res = engine(id)('{"__proto__":{"kept":1}}', undefined, ctx);
      expect(res.ok).toBe(true);
      expect(res.output).toContain('__proto__');
      expect(res.output).toContain('kept');
    },
  );

  // Each input took between 1 and 10 seconds before the Prompt 20 fixes and now takes milliseconds.
  // All are at or below the size that runs on the main thread, where a slow run freezes the page.
  it.each([
    ['yaml-format', 'unclosed flow over many lines', `[${'\n'.repeat(60_000)}`],
    ['yaml-to-json', 'unclosed flow over many lines', `{${'\n'.repeat(60_000)}`],
    ['yaml-format', 'one value per line', `[\n${'1,\n'.repeat(20_000)}1\n]`],
    ['json-repair', 'many comments', `["${'a'.repeat(90_000)}",${'//\n'.repeat(12_000)}1]`],
    ['json-repair', 'many single-quoted strings', `[${"'a',".repeat(26_000)}'a']`],
    ['css-format', 'one long declaration', `{${'"a":1,'.repeat(21_000)}"a":1}`],
  ])('%s stays fast on %s', (id, _, input) => {
    const start = performance.now();
    engine(id)(input, undefined, ctx);
    expect(performance.now() - start).toBeLessThan(1_000);
  });

  it('json-repair reports exact locations for every change', () => {
    const res = engine('json-repair')("[ // é😀\r\n '😀', 'b',\n  None,]", undefined, ctx);
    const at = res.diagnostics
      .filter((d) => d.code === 'REPAIR_CHANGE')
      .map((d) => [d.message, d.line, d.column]);
    expect(at).toEqual([
      ['Removed a // comment.', 1, 3],
      ['Changed the single quotes around a string to double quotes.', 2, 2],
      ['Changed the single quotes around a string to double quotes.', 2, 7],
      ['Changed None (Python) to null.', 3, 3],
      ["Removed the comma before ']'.", 3, 7],
    ]);
  });

  it('regex-test bounds the captured text it returns', () => {
    const text = 'a'.repeat(200_000);
    const res = runRegexTest(text, { pattern: '(?=([^]*))', flags: 'g' });
    const data = res.data as { matches: { groups: { value: string | null }[] }[] };
    const captured = data.matches.reduce((n, m) => n + (m.groups[0]?.value?.length ?? 0), 0);
    expect(res.diagnostics.map((d) => d.code)).toEqual(['REGEX_CAPTURE_LIMIT']);
    expect(captured).toBeGreaterThan(0);
    expect(captured).toBeLessThanOrEqual(REGEX_MAX_CAPTURE_CHARS);

    const single = runRegexTest(text, { pattern: '(?=([^]*))'.repeat(20) });
    expect(single.ok).toBe(false);
    expect(single.diagnostics[0]?.code).toBe('REGEX_CAPTURE_LIMIT');
  });

  it('regex-test stops a replacement that would grow without limit', () => {
    for (const replacement of ["$`$'", '$&'.repeat(1000)]) {
      const res = runRegexTest('a'.repeat(200_000), {
        pattern: 'a',
        flags: 'g',
        enableReplace: true,
        replacement,
      });
      expect(res.ok).toBe(true);
      expect(res.diagnostics.map((d) => d.code)).toContain('REGEX_OUTPUT_TOO_LARGE');
    }
  });

  it('bounded replacement matches String.prototype.replace', () => {
    const patterns = [
      /a/,
      /a/g,
      /(a)(b)?/g,
      /(?<n>a)|(?<m>b)/g,
      /(?:)/g,
      /(?:)/gu,
      /b*/y,
      /(a)(b)(a)?(.)(.)(.)(.)(.)(.)(.)(.)/g,
    ];
    const templates = [
      '$',
      '$$x',
      '[$&]',
      "$`|$'",
      '$1$2',
      '$0$00$01',
      '$10-$11-$12-$99',
      '$<n>$<m>$<none>',
      '$<n',
    ];
    for (const re of patterns)
      for (const template of templates)
        for (const text of ['', 'aba', 'x😀ab', 'abacdefghijk', '😀😀'])
          expect(replaceBounded(text, new RegExp(re), template), `${re} ${template} ${text}`).toBe(
            text.replace(new RegExp(re), template),
          );
  });
});

describe('Prompt 20 — unsafe HTML lint rules', () => {
  it.each(['src/islands/probe.tsx', 'src/client/probe.ts'])(
    'are active in %s',
    async (filePath) => {
      const eslint = new ESLint();
      const lines = [
        "el.innerHTML = 'x';",
        "el.outerHTML = 'x';",
        "el.insertAdjacentHTML('beforeend', 'x');",
        "range.createContextualFragment('x');",
        "el.setHTMLUnsafe('x');",
        "document.write('x');",
        "export const p = { dangerouslySetInnerHTML: { __html: 'x' } };",
        "eval('x');",
        "new Function('x');",
      ];
      const [result] = await eslint.lintText(
        `declare const el: any, range: any;\n${lines.join('\n')}\n`,
        { filePath },
      );
      const security = /^no-(restricted-(syntax|properties)|eval|new-func)$/;
      const hit = new Set(
        result?.messages.filter((m) => security.test(m.ruleId ?? '')).map((m) => m.line - 2),
      );
      expect(lines.filter((_, i) => !hit.has(i))).toEqual([]);
    },
    30_000,
  );
});

describe('Prompt 20 — privacy', () => {
  const source = files('src', /\.(ts|tsx|astro)$/);

  it('writes browser storage only from the reviewed modules', () => {
    const writers = source
      .filter((f) =>
        /\.setItem\(|document\.cookie|indexedDB|\bcaches\.|cookieStore/.test(
          readFileSync(f, 'utf8'),
        ),
      )
      .map((f) => f.replaceAll('\\', '/'))
      .sort();
    expect(writers).toEqual([
      'src/client/analytics.ts', // deletes the analytics cookies (ADR-066)
      'src/client/offline.ts', // reads and deletes the kept pages; public/sw.js writes them (ADR-104)
      'src/islands/workspace/JsonDiff.tsx',
      'src/islands/workspace/JsonSchemaValidator.tsx',
      'src/islands/workspace/JwtDecoder.tsx',
      'src/islands/workspace/RegexWorkspace.tsx',
      'src/islands/workspace/StatsWorkspace.tsx',
      'src/islands/workspace/TextDiff.tsx',
      'src/islands/workspace/ToolWorkspace.tsx',
      'src/islands/workspace/TreeWorkspace.tsx',
      'src/lib/consent.ts',
      'src/lib/prefs.ts',
      'src/lib/theme.ts',
      'src/workspace/remembered-options.ts', // choices only, never text (ADR-071)
    ]);
  });

  it('adds scripts to the page in one module only, after consent (ADR-066)', () => {
    const loaders = source.filter((f) =>
      /googletagmanager|createElement\('script'\)|\bel\('script'/.test(readFileSync(f, 'utf8')),
    );
    expect(loaders).toEqual(['src/client/analytics.ts']);
  });

  it('has five network calls, all to our own host: the search index, the country (ADR-066), the page of the next tool (ADR-073), a sample photo (ADR-122) and a sample file (ADR-124)', () => {
    const callers = source
      .filter((f) =>
        /\bfetch\(|XMLHttpRequest\(|sendBeacon|new WebSocket|new EventSource|importScripts/.test(
          readFileSync(f, 'utf8'),
        ),
      )
      .map((f) => f.replaceAll('\\', '/'));
    expect(callers.sort()).toEqual([
      'src/client/analytics.ts',
      'src/client/index-loader.ts',
      'src/client/tool-page.ts',
      // Only writes the word into the code for the user. The next check covers what it runs.
      'src/engines/curl-convert/generate.ts',
      'src/islands/workspace/imageCanvas.ts',
      'src/islands/workspace/sampleFiles.ts',
    ]);
    const photos = readFileSync('src/islands/workspace/imageCanvas.ts', 'utf8');
    expect(photos.match(/\bfetch\([^)]*\)/g)).toEqual(['fetch(`/examples/photos/${name}.jpg`)']);
    const files = readFileSync('src/islands/workspace/sampleFiles.ts', 'utf8');
    expect(files.match(/\bfetch\([^)]*\)/g)).toEqual(['fetch(`/examples/files/${name}`)']);
    const generator = readFileSync('src/engines/curl-convert/generate.ts', 'utf8');
    const calls = generator.match(/.*\bfetch\(.*/g) ?? [];
    for (const line of calls) expect(line).toMatch(/^\s*\??\s*`const response = await fetch\(\$\{/);
    const toolPage = readFileSync('src/client/tool-page.ts', 'utf8');
    expect(toolPage.match(/\bfetch\([^)]*\)/g)).toEqual([
      "fetch(path, { credentials: 'same-origin' })",
    ]);
    const analytics = readFileSync('src/client/analytics.ts', 'utf8');
    expect(analytics.match(/\bfetch\([^,)]*/g)).toEqual(["fetch('/cdn-cgi/trace'"]);
  });

  it('names every stored preference in the privacy policy', () => {
    const policy = readFileSync('src/content/pages/privacy.md', 'utf8');
    const keys = new Set(
      source.flatMap((f) =>
        [...readFileSync(f, 'utf8').matchAll(/'(cdt:(?:ws:|[a-z-]+))/g)].map((m) => m[1] ?? ''),
      ),
    );
    expect(keys).toContain('cdt:theme');
    expect(
      [...keys].filter((k) => !k.endsWith('-changed') && !policy.includes(`\`${k}\``)),
    ).toEqual([]);
  });

  it('makes no privacy claim that SECURITY.md §6 rules out', () => {
    const banned =
      /\b(leaves?|leaving) (your|the) (device|browser|computer|machine)|100 ?% (private|secure|safe)|completely (private|secure|anonymous)/i;
    const copy = [...source, ...files('src/content', /\.md$/)];
    const found = copy.flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .flatMap((line, i) => (banned.test(line) ? [`${f}:${i + 1}`] : [])),
    );
    expect(found).toEqual([]);
  });
});

describe('Prompt 20 — headers and supply chain', () => {
  const headers = readFileSync('public/_headers', 'utf8');

  it('serves exactly the CSP documented in SECURITY.md §7', () => {
    const csp = (s: string) => /^\s*Content-Security-Policy: (.+)$/m.exec(s)?.[1]?.trim();
    expect(csp(headers)).toBeTruthy();
    expect(csp(headers)).toBe(csp(readFileSync('docs/SECURITY.md', 'utf8')));
    // Google Analytics is the only other host (ADR-066); nothing may loosen inline code.
    expect(csp(headers)).not.toMatch(/unsafe-/);
    expect([...new Set(csp(headers)?.match(/https?:[^\s;]+/g))].sort()).toEqual([
      'https://*.google-analytics.com',
      'https://*.google.com',
      'https://www.googletagmanager.com',
    ]);
  });

  it('keeps other hosts out of five tools; HTML Viewer: inline styles in, own-host images out (ADR-050)', () => {
    const policies = [...headers.matchAll(/^\s*Content-Security-Policy: (.+)$/gm)];
    const [site0 = [], viewer = [], ...rest] = policies.map((m) => m[1]?.trim().split('; ') ?? []);
    // ADR-091: the last block is Mermaid Editor, which adds inline styles and nothing else.
    const mermaid = rest.pop() ?? [];
    expect(mermaid).toEqual(
      site0.map((d) => (d === "style-src 'self'" ? "style-src 'self' 'unsafe-inline'" : d)),
    );
    expect(headers).toMatch(/^\/mermaid-editor\n {2}! Content-Security-Policy\n/m);
    const strict = rest;
    const site = strict[0] ?? [];
    // ADR-066: the other tools without analytics share one policy that names no other host.
    expect(strict).toHaveLength(NO_ANALYTICS_TOOL_IDS.length - 1);
    for (const policy of strict) expect(policy).toEqual(site);
    expect([...site, ...viewer].join(' ')).not.toMatch(/https?:|\*/);
    for (const id of NO_ANALYTICS_TOOL_IDS)
      expect(headers).toMatch(
        new RegExp(
          `^/${id}\\n {2}! Content-Security-Policy\\n {2}Content-Security-Policy: .+$`,
          'm',
        ),
      );
    expect(headers).toMatch(
      /^\/html-viewer\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: .+$/m,
    );
    expect(viewer.filter((d) => !site.includes(d))).toEqual([
      "style-src 'self' 'unsafe-inline'",
      // No 'self': Firefox can start image loads before the preview's own policy applies.
      'img-src data: blob:',
      "frame-src 'none'",
    ]);
    expect(site.filter((d) => !viewer.includes(d))).toEqual([
      "style-src 'self'",
      "img-src 'self' data: blob:",
    ]);
  });

  it('gives user HTML to a frame in one file, with an empty sandbox (ADR-050)', () => {
    const users = files('src', /\.(tsx|astro)$/).filter((f) =>
      /srcdoc=|\bsandbox=/i.test(readFileSync(f, 'utf8')),
    );
    expect(users).toEqual(['src/islands/workspace/HtmlPreviewFrame.tsx']);
    const frame = readFileSync('src/islands/workspace/HtmlPreviewFrame.tsx', 'utf8');
    expect(frame.match(/sandbox=\S+/g)).toEqual(['sandbox=""']);
  });

  it('pins every GitHub Action to a commit and grants read-only permissions', () => {
    for (const f of files('.github/workflows', /\.ya?ml$/)) {
      const yml = readFileSync(f, 'utf8');
      const uses = [...yml.matchAll(/uses: (\S+)/g)].map((m) => m[1] ?? '');
      expect(uses.length).toBeGreaterThan(0);
      for (const u of uses) expect(u, f).toMatch(/@[0-9a-f]{40}$/);
      expect(yml, f).toMatch(/^permissions:\n {2}contents: read$/m);
    }
  });

  it('covers every implemented tool with an engine', () => {
    const names = new Set(engines.map(([name]) => name));
    const missing = registry.tools
      .flatMap((t) => (t.engine ? [t.engine.module] : []))
      .filter((m) => !names.has(m));
    expect(missing).toEqual([]);
  });
});
