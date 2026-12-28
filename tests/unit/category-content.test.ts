/** Statements in the advice on category pages, checked against the engines they describe. */
import { getCollection } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { engine as toImage } from '../../src/engines/base64-image';
import { engine as formatCss } from '../../src/engines/css-format';
import { engine as minifyCss } from '../../src/engines/css-minify';
import { engine as jsonDiff } from '../../src/engines/json-diff';
import { engine as formatSql } from '../../src/engines/sql-format';
import { engine as minifySql } from '../../src/engines/sql-minify';
import { registry } from '../../src/registry';

const ctx = { progress: () => undefined };
const advice = await getCollection('categories');
const body = (id: string) => advice.find((a) => a.id === id)?.body ?? '';

describe('category advice', () => {
  it('belongs to existing categories', () => {
    const ids: string[] = registry.categories.map((c) => c.id);
    for (const a of advice) expect(ids).toContain(a.id);
  });

  it('is right about how SQL dialects differ', () => {
    expect(body('sql-tools')).toContain('`#` starts a comment in MySQL');
    const hash = 'select 1 # note\nfrom t';
    expect(minifySql(hash, { dialect: 'mysql' }, ctx).output).toBe('select 1 from t');
    const temp = formatSql('select * from #orders', { dialect: 'tsql' }, ctx);
    expect(temp.output).toContain('FROM #orders');
    const dollar = 'select $$a  b$$, c';
    expect(minifySql(dollar, { dialect: 'postgresql' }, ctx).output).toContain('$$a  b$$');
    const bracket = 'select [Order  Date] from t';
    expect(minifySql(bracket, { dialect: 'tsql' }, ctx).output).toContain('[Order  Date]');
  });

  it('is right about which SQL mistakes are reported', () => {
    for (const engine of [formatSql, minifySql]) {
      expect(engine("select 'a", undefined, ctx).ok).toBe(false);
      expect(engine('select (1', undefined, ctx).ok).toBe(false);
      expect(engine('selec nope from t', undefined, ctx).ok).toBe(true);
    }
  });

  it('is right about what the CSS tools keep and miss', () => {
    expect(body('css-tools')).toContain('`colr: red`');
    const css = '/* note */ .b { colr: red; color: blue } .a { color: red } .b { color: blue }';
    const small = minifyCss(css, undefined, ctx).output ?? '';
    expect(small).not.toContain('note');
    for (const out of [small, formatCss(css, undefined, ctx).output ?? '']) {
      expect(out).toMatch(/colr:\s*red/);
      expect(out.match(/\.[ab]/g)).toEqual(['.b', '.a', '.b']);
    }
  });

  it('is right that JSON Diff ignores key order', () => {
    expect(body('text-tools')).toContain('does not know that two JSON files');
    const pair = JSON.stringify({ left: '{"a":1,"b":2}', right: '{"b":2,"a":1}' });
    expect(jsonDiff(pair, undefined, ctx).output).toContain('No structural differences.');
  });

  it('is right that a Base64 picture copied from JSON opens with its quotes', () => {
    for (const [start, label] of [
      ['iVBORw0KGgo=', 'PNG image'],
      ['/9j/4AAQSkZJRg==', 'JPEG image'],
    ])
      expect(toImage(`"${start}"`, undefined, ctx).output).toContain(label);
  });

  it('names the bytes and text in the encoding table correctly', () => {
    const text = body('encoding-tools');
    const shown = [
      Buffer.from('Hello').toString('base64'),
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).toString('base64').slice(0, 11),
      Buffer.from('%PDF-').toString('base64').slice(0, 7),
      encodeURIComponent('fish & chips'),
      [...Buffer.from('Hello')].map((b) => b.toString(16).toUpperCase()).join(' '),
      [...Buffer.from('Hi')].map((b) => b.toString(2).padStart(8, '0')).join(' '),
    ];
    for (const value of shown) expect(text).toContain(`\`${value}\``);
  });

  it('gives an ID that JavaScript does round', () => {
    const id = '7205759403792793601';
    expect(body('json-tools')).toContain(id);
    expect(String(JSON.parse(id))).not.toBe(id);
  });
});
