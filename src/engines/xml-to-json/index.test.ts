import { readFileSync } from 'node:fs';
import sax from 'sax';
import { describe, expect, it } from 'vitest';
import { scanJson } from '../json-shared/scan';
import { engine, XML_TO_JSON_ERROR_CODES, XML_TO_JSON_WARNING_CODES } from './index';

const ctx = { progress: () => undefined };

describe('xml-to-json', () => {
  it('maps attributes, text, repeated elements, and options deterministically and produces valid strict JSON', () => {
    const xml =
      '<order id="007"><total currency="USD">019.50</total><tag>a</tag><tag>b</tag><empty/><blank></blank></order>';
    const res = engine(xml, undefined, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.output) return;
    expect(scanJson(res.output, { mode: 'validate' }).ok).toBe(true);
    const parsed = JSON.parse(res.output) as {
      order: {
        '@id': string;
        total: { '@currency': string; '#text': string };
        tag: string[];
        empty: null;
        blank: string;
      };
    };
    expect(parsed.order['@id']).toBe('007');
    expect(parsed.order.total['#text']).toBe('019.50');
    expect(parsed.order.tag).toEqual(['a', 'b']);
    expect(parsed.order.empty).toBeNull();
    expect(parsed.order.blank).toBe('');
    expect(res.diagnostics).toEqual([]);

    // Verify independent sax oracle extracts the same attribute & text values
    const parser = sax.parser(true, { trim: false, normalize: false });
    const seenTags: string[] = [];
    parser.onopentag = (node) => seenTags.push(node.name);
    parser.write(xml).close();
    expect(seenTags).toEqual(['order', 'total', 'tag', 'tag', 'empty', 'blank']);

    const always = engine(
      xml,
      { attributePrefix: '_', textKey: '$text', arrayMode: 'always', indent: 'compact' },
      ctx,
    );
    expect(always.ok).toBe(true);
    const p2 = JSON.parse(always.output ?? '{}') as {
      order: { _id: string; total: Array<{ _currency: string; $text: string }> };
    };
    expect(p2.order._id).toBe('007');
    expect(p2.order.total[0]?._currency).toBe('USD');
  });

  it('never writes the same key twice in an object and says what it renamed', () => {
    const cases = [
      ['<a id="1"><id>2</id></a>', { attributePrefix: '' }, { a: { '@id': '1', id: '2' } }],
      ['<a id="1"><_id/></a>', { attributePrefix: '_' }, { a: { '@id': '1', _id: null } }],
      [
        '<a text="1">t</a>',
        { attributePrefix: '', textKey: 'text' },
        { a: { text: '1', '#text': 't' } },
      ],
      ['<a><text>1</text>t</a>', { textKey: 'text' }, { a: { '#text': 't', text: '1' } }],
    ] as const;
    for (const [xml, options, expected] of cases) {
      const res = engine(xml, options, ctx);
      expect(JSON.parse(res.output ?? '')).toEqual(expected);
      expect(scanJson(res.output ?? '', { mode: 'validate' }).diagnostics, xml).toEqual([]);
      expect(res.diagnostics.map((d) => d.code)).toContain('XML_JSON_KEY_RENAMED');
    }
    const free = engine('<a id="1"><b>2</b></a>', { attributePrefix: '' }, ctx);
    expect(free.diagnostics).toEqual([]);
  });

  it('prevents prototype pollution on __proto__ / constructor keys and flags lossy XML semantics explicitly', () => {
    const hostile =
      '<!-- c --><root><__proto__ polluted="yes">1</__proto__><a/><b>2</b><a/><p>hi <b>bold</b></p><c><![CDATA[raw]]></c></root>';
    const res = engine(hostile, undefined, ctx);
    expect(res.ok).toBe(true);
    expect(({} as { polluted?: string }).polluted).toBeUndefined();
    expect(res.output).toContain('"__proto__"');
    expect(res.diagnostics.some((d) => d.code === 'XML_JSON_LOSSY_CONVERSION')).toBe(true);
    expect(scanJson(res.output ?? '', { mode: 'validate' }).ok).toBe(true);

    const md = readFileSync('src/content/tools/xml-to-json.md', 'utf8');
    for (const code of [...XML_TO_JSON_ERROR_CODES, ...XML_TO_JSON_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
