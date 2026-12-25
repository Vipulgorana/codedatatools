/**
 * Editorial checks for every tool page (docs/content-editorial-guidelines.md). What a page says about
 * an input is compared with the engine, and stated limits with the registry. Repetition checks only
 * point a reviewer to pages that need another look.
 */
import { getCollection, getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { registry } from '../../src/registry';
import { loadEngine } from '../../src/registry/engines';
import type { Engine } from '../../src/workspace/contracts';
import { claims } from '../fixtures/tool-content-claims';

const tools = registry.tools.filter((t) => t.engine);
const unescapeHtml = (s: string) =>
  s
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&');

async function page(id: string) {
  const entry = await getEntry('tools', id);
  if (!entry) throw new Error(`missing content for ${id}`);
  const { definition, steps, examples, options, errorReference, faq } = entry.data;
  const prose = [
    definition,
    ...steps,
    ...examples.flatMap((e) => [e.title, e.note ?? '']),
    ...options.flatMap((o) => [o.name, o.description]),
    ...faq.flatMap((f) => [f.question, f.answer]),
  ];
  return {
    entry,
    prose: [...prose, entry.body ?? ''].join('\n'),
    text: unescapeHtml(
      [...prose, ...errorReference.map((e) => e.description), entry.body ?? ''].join('\n'),
    ),
  };
}

describe('statements about tool behaviour', () => {
  it.each(claims.map((c, i) => [`${i} ${c.tool}: ${c.input.slice(0, 50)}`, c] as const))(
    '%s',
    async (_name, c) => {
      const tool = tools.find((t) => t.id === c.tool);
      if (!tool?.engine) throw new Error(`unknown tool ${c.tool}`);
      const { engine } = (await loadEngine(tool.engine.module)) as { engine: Engine };
      const result = engine(c.input, c.options, { progress: () => undefined });
      const { text } = await page(c.tool);

      if (c.quoted !== false) expect(text).toContain(c.input);
      if (c.output !== undefined) {
        expect(result.output).toBe(c.output);
        if (c.quoted !== false) expect(text).toContain(c.output);
      }
      for (const part of c.contains ?? []) expect(result.output).toContain(part);
      if (c.code) {
        const found = result.diagnostics.find((d) => d.code === c.code);
        expect(found?.code, JSON.stringify(result.diagnostics)).toBe(c.code);
        if (c.line) expect(found?.line).toBe(c.line);
        if (c.message) {
          expect(found?.message).toContain(c.message);
          expect(text).toContain(c.message);
        }
      } else {
        expect(result.ok, JSON.stringify(result.diagnostics)).toBe(true);
      }
    },
  );
});

describe('limits tables', () => {
  it.each(tools.map((t) => t.id))('%s matches the registry', async (id) => {
    const limits = tools.find((t) => t.id === id)?.limits;
    const body = (await page(id)).entry.body ?? '';
    const row = (label: string) =>
      new RegExp(`^\\| ${label} \\|.*?\`([^\`]+)\``, 'm').exec(body)?.[1];
    const bytes = (n = 0) => (n % 2 ** 20 ? `${n / 1024} KiB` : `${n / 2 ** 20} MiB`);
    const size = row('Input size');
    if (size) expect(size).toBe(bytes(limits?.hardBytes));
    for (const label of ['Updates as you type', 'Output preview']) {
      const value = row(label);
      if (value) expect(value, label).toBe(bytes(limits?.softBytes));
    }
  });
});

describe('writing and repetition', () => {
  const BANNED =
    /effortless|seamless|powerful|robust|game.changer|look no further|let's dive|unlock the|say goodbye|in conclusion|important to note|fast-paced|few clicks|streamline|go-to solution|100% (?:secure|private|safe)|completely (?:secure|private|anonymous)/i;

  it.each(tools.map((t) => t.id))('%s has no stock phrases', async (id) => {
    expect((await page(id)).prose.match(BANNED)?.[0]).toBeUndefined();
  });

  it('shows examples as a visitor would enter them, not as key=value settings', async () => {
    const SETTINGS = /^[a-z]\w*=\S+( [a-z]\w*=\S+)*$/i;
    const digits = (s: string) => s.match(/\d+/g) ?? [];
    for (const e of await getCollection('tools')) {
      const tool = tools.find((t) => t.id === e.id);
      for (const x of e.data.examples) {
        // Encoded query strings are what a visitor pastes into the URL tools.
        if (SETTINGS.test(x.input) && !tool?.slug.startsWith('url-'))
          expect(x.shown, `${e.id}: ${x.title}`).toBeDefined();
        // Each number of the real input that the reader sees must be a real one.
        if (x.shown && /\d{3}/.test(x.input))
          expect(digits(x.input), `${e.id}: ${x.title}`).toEqual(
            expect.arrayContaining(digits(x.shown).filter((n) => n.length > 2)),
          );
      }
    }
  });

  it('shows no Markdown marks in fields that are plain text', async () => {
    for (const e of await getCollection('tools')) {
      const plain = [
        e.data.definition,
        ...e.data.steps,
        ...e.data.options.map((o) => o.description),
        ...e.data.errorReference.map((r) => r.description),
        ...e.data.faq.map((f) => f.answer),
      ];
      // Markdown Viewer writes about these marks.
      if (e.id !== 'markdown-viewer')
        expect(
          plain.filter((p) => /`[^`]+`|\*\*[^*]+\*\*|\]\(\/[a-z0-9/-]*\)/.test(p)),
          e.id,
        ).toEqual([]);
    }
  });

  it('repeats no FAQ question, opening or example input across pages', async () => {
    const seen = new Map<string, string>();
    const repeated: string[] = [];
    const note = (kind: string, value: string, id: string) => {
      const key = `${kind}: ${value.trim().toLowerCase()}`;
      const owner = seen.get(key);
      if (owner && owner !== id) repeated.push(`${owner} / ${id} ${key}`);
      seen.set(key, id);
    };
    for (const e of await getCollection('tools')) {
      for (const f of e.data.faq) note('question', f.question, e.id);
      for (const x of e.data.examples) note('example', x.input, e.id);
      note('opening', e.data.definition.split(/\s+/).slice(0, 6).join(' '), e.id);
    }
    expect(repeated).toEqual([]);
  });
});
