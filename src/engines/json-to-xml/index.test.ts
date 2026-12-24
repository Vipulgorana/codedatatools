import { readFileSync } from 'node:fs';
import sax from 'sax';
import { describe, expect, it } from 'vitest';
import { engine, JSON_TO_XML_ERROR_CODES, JSON_TO_XML_WARNING_CODES, XML_MAX_DEPTH } from './index';

const ctx = { progress: () => undefined };

/** Independent strict XML 1.0 parser check (`sax` strict mode) validating well-formedness, attributes and text nodes. */
function parseStrictXml(xml: string): {
  elements: string[];
  attrs: Record<string, string>[];
  texts: string[];
} {
  const parser = sax.parser(true);
  const errors: string[] = [];
  const elements: string[] = [];
  const attrs: Record<string, string>[] = [];
  const texts: string[] = [];
  parser.onerror = (err) => errors.push(err.message);
  parser.onopentag = (tag) => {
    elements.push(tag.name);
    if (Object.keys(tag.attributes).length > 0) attrs.push(tag.attributes);
  };
  parser.ontext = (t) => {
    const trimmed = t.trim();
    if (trimmed.length > 0) texts.push(trimmed);
  };
  parser.write(xml).close();
  expect(errors, xml).toEqual([]);
  return { elements, attrs, texts };
}

describe('json-to-xml', () => {
  it('converts objects, arrays, numbers, booleans and nulls to well-formed XML with escaping', () => {
    const input =
      '{"title":"Tom & Jerry <1>","big":90071992547409931234,"ok":true,"nil":null,"list":[1,"a"]}';
    const res = engine(input, undefined, ctx);
    expect(res.ok).toBe(true);
    expect(res.diagnostics).toEqual([]);
    const out = res.output ?? '';
    const parsed = parseStrictXml(out);
    expect(parsed.elements).toContain('root');
    expect(parsed.texts).toContain('Tom & Jerry <1>');
    expect(parsed.texts).toContain('90071992547409931234');
    expect(out).toContain('<title>Tom &amp; Jerry &lt;1&gt;</title>');
    expect(out).toContain('<big>90071992547409931234</big>');
    expect(out).toContain('<nil />');
    expect(out).toContain('<list>\n    <item>1</item>\n    <item>a</item>\n  </list>');
  });

  it('supports attribute mapping (@attr and #text), preserves duplicates, and reports key sanitization', () => {
    const input = '{"@id":"42","#text":"hello","123bad":"v","dup":1,"dup":2}';
    const res = engine(input, { useAttributePrefix: true, includeDeclaration: false }, ctx);
    expect(res.ok).toBe(true);
    const parsed = parseStrictXml(res.output ?? '');
    expect(parsed.attrs).toContainEqual({ id: '42' });
    expect(res.output).toContain('<root id="42">');
    expect(res.output).toContain('<text>hello</text>');
    expect(res.output).toContain('<_123bad>v</_123bad>');
    expect(res.output).toContain('<dup>1</dup>\n  <dup>2</dup>');
    expect(res.diagnostics.map((d) => d.code)).toContain('JSON_DUPLICATE_KEY');
    expect(res.diagnostics.map((d) => d.code)).toContain('XML_KEY_SANITIZED');
  });

  it('rejects XML 1.0 forbidden control characters explicitly rather than emitting invalid XML', () => {
    const res = engine('{"bad":"ctrl\\u0007bell"}', undefined, ctx);
    expect(res.ok).toBe(false);
    expect(res.diagnostics[0]?.code).toBe('XML_UNSUPPORTED_CHARACTER');

    const tooDeep = '['.repeat(XML_MAX_DEPTH + 1) + ']'.repeat(XML_MAX_DEPTH + 1);
    expect(engine(tooDeep, undefined, ctx).diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');
  });

  it('preserves sanitized-name collisions and rejects XML non-characters (U+FFFE/U+FFFF) strictly', () => {
    const collision = engine('{"foo bar":1,"foo_bar":2,"<weird>&":"x & y"}', undefined, ctx);
    expect(collision.ok).toBe(true);
    const parsed = parseStrictXml(collision.output ?? '');
    expect(parsed.elements.filter((e) => e === 'foo_bar')).toHaveLength(2);
    expect(parsed.texts).toContain('1');
    expect(parsed.texts).toContain('2');
    expect(parsed.texts).toContain('x & y');
    expect(collision.diagnostics.map((d) => d.code)).toContain('XML_KEY_SANITIZED');

    expect(engine('{"bad":"\\uFFFF"}', undefined, ctx).diagnostics[0]?.code).toBe(
      'XML_UNSUPPORTED_CHARACTER',
    );
  });

  it('matches documented error and warning codes', () => {
    const md = readFileSync('src/content/tools/json-to-xml.md', 'utf8');
    for (const code of [...JSON_TO_XML_ERROR_CODES, ...JSON_TO_XML_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});

describe('chosen element names', () => {
  const convert = (rootName: string, itemName: string) =>
    engine(
      '{"a":[1,[2]]}',
      { rootName, itemName, indent: 'compact', includeDeclaration: false },
      ctx,
    );

  it('uses them for the document and for every list', () => {
    expect(convert('order', 'line').output).toBe(
      '<order><a><line>1</line><line><line>2</line></line></a></order>',
    );
    expect(convert(' ', '').output).toMatch(/^<root><a><item>1/);
  });
  it('changes a name that XML does not allow, and says so', () => {
    const result = convert('my order', '1st');
    expect(result.output).toMatch(/^<my_order><a><_1st>1/);
    expect(result.diagnostics).toMatchObject([
      {
        code: 'XML_NAME_CHANGED',
        message:
          'A name you chose is not a valid XML name: "my order" is written as <my_order>, and "1st" is written as <_1st>.',
      },
    ]);
  });
});
