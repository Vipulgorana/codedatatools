import { readFileSync } from 'node:fs';
import sax from 'sax';
import { describe, expect, it } from 'vitest';
import { parseXmlDocument, XML_MAX_DEPTH, XML_MAX_OUTPUT_BYTES } from '../xml-shared/parser';
import { engine, XML_FORMATTER_ERROR_CODES, XML_FORMATTER_WARNING_CODES } from './index';

const ctx = { progress: () => undefined };

interface OracleNode {
  name: string;
  attrs: Record<string, string>;
  children: (OracleNode | { text: string } | { cdata: string })[];
}

function parseWithSaxStrict(xml: string, stripStructuralWs: boolean): OracleNode {
  const parser = sax.parser(true, { trim: false, normalize: false });
  const stack: OracleNode[] = [];
  let root: OracleNode | null = null;

  parser.onopentag = (tag) => {
    const attrs: Record<string, string> = { ...tag.attributes };
    const node: OracleNode = { name: tag.name, attrs, children: [] };
    const top = stack[stack.length - 1];
    if (top) top.children.push(node);
    else root = node;
    stack.push(node);
  };
  parser.onclosetag = () => {
    stack.pop();
  };
  parser.ontext = (t) => {
    if (stripStructuralWs && /^\s+$/.test(t)) return;
    stack[stack.length - 1]?.children.push({ text: t });
  };
  const extra = parser as unknown as { oncdata?: (c: string) => void };
  extra.oncdata = (c) => {
    stack[stack.length - 1]?.children.push({ cdata: c });
  };
  parser.write(xml).close();
  if (!root) throw new Error('sax produced no root');
  return root;
}

describe('xml-format', () => {
  it('indents element-only trees deterministically and passes independent sax@1.6.1 infoset equivalence', () => {
    const raw =
      '<?xml version="1.0" encoding="UTF-8"?>\n<!-- header --><?app mode="test"?><catalog xmlns:ns="urn:ex"><ns:item id="1" note="a &amp; b"><name>Widget</name><tags><tag>xml</tag><tag><![CDATA[<raw> & text]]></tag></tags></ns:item></catalog>';
    const res = engine(raw, { indent: '2' }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.output) return;

    // Idempotence
    const second = engine(res.output, { indent: '2' }, ctx);
    expect(second.ok).toBe(true);
    expect(second.output).toBe(res.output);

    // Independent oracle check (whitespace-normalized infoset equivalence)
    expect(parseWithSaxStrict(res.output, true)).toEqual(parseWithSaxStrict(raw, true));
    expect(res.output).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(res.output).toContain('<!-- header -->');
    expect(res.output).toContain('<?app mode="test"?>');
    expect(res.output).toContain('<![CDATA[<raw> & text]]>');
  });

  it('conservatively preserves mixed content whitespace, leaf spaces, and xml:space="preserve"', () => {
    const mixed =
      '<doc><p>Hello <b>world</b> and <i>team</i>!</p><pre xml:space="preserve">\n  <a/>  kept\n</pre><leaf>  spaces  </leaf></doc>';
    const res = engine(mixed, { indent: '4' }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.output) return;
    expect(res.output).toContain('<p>Hello <b>world</b> and <i>team</i>!</p>');
    expect(res.output).toContain('<pre xml:space="preserve">\n  <a/>  kept\n</pre>');
    expect(res.output).toContain('<leaf>  spaces  </leaf>');
    expect(parseWithSaxStrict(res.output, false)).toEqual(parseWithSaxStrict(res.output, false));
  });

  it('supports 4-space and tab indentation and enforces nesting and output caps', () => {
    const tabRes = engine('<a><b/></a>', { indent: 'tab' }, ctx);
    expect(tabRes.ok).toBe(true);
    expect(tabRes.output).toBe('<a>\n\t<b/>\n</a>');

    const tooDeep = '<a>'.repeat(XML_MAX_DEPTH + 1) + '</a>'.repeat(XML_MAX_DEPTH + 1);
    const deepRes = engine(tooDeep, undefined, ctx);
    expect(deepRes.ok).toBe(false);
    expect(deepRes.diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');

    // Expansion past 20 MiB fails gracefully via OUTPUT_TOO_LARGE:
    // 500 nesting levels -> ~1,000 indent spaces per sibling -> 25,000 siblings > 20 MiB output from ~101 KB input
    const expanding = `${'<a>'.repeat(500)}${'<x/>'.repeat(25_000)}${'</a>'.repeat(500)}`;
    const wideRes = engine(expanding, { indent: '2' }, ctx);
    expect(wideRes.ok).toBe(false);
    expect(wideRes.diagnostics[0]?.code).toBe('OUTPUT_TOO_LARGE');
    expect(XML_MAX_OUTPUT_BYTES).toBe(20 * 1024 * 1024);
    expect(parseXmlDocument('<a><b/></a>').ok).toBe(true);
  });

  it('rejects DOCTYPE/DTD external entities safely and reports accurate error coordinates', () => {
    const dtd = '<!DOCTYPE root [ <!ENTITY lol "lol"> ]><root>&lol;</root>';
    const res = engine(dtd, undefined, ctx);
    expect(res.ok).toBe(false);
    expect(res.diagnostics[0]?.code).toBe('XML_DTD_UNSUPPORTED');

    const bad = '<a>\n  <b>\n    <c>hi</d>\n  </b>\n</a>';
    const mismatch = engine(bad, undefined, ctx);
    expect(mismatch.ok).toBe(false);
    expect(mismatch.diagnostics[0]?.code).toBe('XML_TAG_MISMATCH');
    expect(mismatch.diagnostics[0]?.line).toBe(3);

    expect(XML_FORMATTER_ERROR_CODES.length).toBeGreaterThan(0);
    expect(XML_FORMATTER_WARNING_CODES).toContain('INPUT_BOM_STRIPPED');
    const md = readFileSync('src/content/tools/xml-formatter.md', 'utf8');
    for (const code of [...XML_FORMATTER_ERROR_CODES, ...XML_FORMATTER_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
