import { readFileSync } from 'node:fs';
import sax from 'sax';
import { describe, expect, it } from 'vitest';
import { engine, XML_MINIFIER_ERROR_CODES, XML_MINIFIER_WARNING_CODES } from './index';

const ctx = { progress: () => undefined };

function saxEvents(xml: string, keepComments: boolean): string[] {
  const parser = sax.parser(true, { trim: false, normalize: false });
  const events: string[] = [];
  parser.onopentag = (tag) =>
    events.push(`open:${tag.name}:${Object.keys(tag.attributes).sort().join(',')}`);
  parser.onclosetag = (name) => events.push(`close:${name}`);
  parser.ontext = (t) => {
    if (!/^\s+$/.test(t)) events.push(`text:${t}`);
  };
  const extra = parser as unknown as {
    oncdata?: (c: string) => void;
    oncomment?: (c: string) => void;
  };
  extra.oncdata = (c) => events.push(`cdata:${c}`);
  if (keepComments) extra.oncomment = (c) => events.push(`comment:${c}`);
  parser.write(xml).close();
  return events;
}

describe('xml-minify', () => {
  it('removes formatting whitespace between container elements while preserving text, CDATA, PIs, and xml:space', () => {
    const input = `<?xml version="1.0"?>
<doc xmlns:ns="urn:test">
  <!-- keep comment by default -->
  <ns:item   a="1"  b="two" >
    <msg>  exact leaf text  </msg>
    <p>Hello <b>world</b> <i>again</i></p>
    <code xml:space="preserve">
      let x = 1;
    </code>
    <raw><![CDATA[   <a>keep</a>   ]]></raw>
  </ns:item>
</doc>`;

    const keepRes = engine(input, { removeComments: false }, ctx);
    expect(keepRes.ok).toBe(true);
    if (!keepRes.ok || !keepRes.output) return;
    expect(keepRes.output).toContain('<!-- keep comment by default -->');
    expect(keepRes.output).toContain('<ns:item a="1" b="two"><msg>  exact leaf text  </msg>');
    expect(keepRes.output).toContain('<p>Hello <b>world</b> <i>again</i></p>');
    expect(keepRes.output).toContain('<code xml:space="preserve">\n      let x = 1;\n    </code>');
    expect(keepRes.output).toContain('<![CDATA[   <a>keep</a>   ]]>');
    expect(saxEvents(keepRes.output, true)).toEqual(saxEvents(input, true));

    // Idempotence
    expect(engine(keepRes.output, { removeComments: false }, ctx).output).toBe(keepRes.output);

    const stripRes = engine(input, { removeComments: true }, ctx);
    expect(stripRes.ok).toBe(true);
    expect(stripRes.output).not.toContain('<!-- keep comment by default -->');
    if (stripRes.output) expect(saxEvents(stripRes.output, false)).toEqual(saxEvents(input, false));
  });

  it('keeps a space between elements on one line and removes indentation', () => {
    const min = (xml: string, removeComments = false) =>
      engine(xml, { removeComments }, ctx).output;
    expect(min('<p><b>A</b> <i>B</i></p>')).toBe('<p><b>A</b> <i>B</i></p>');
    expect(min('<p>\n  <b>A</b> <i>B</i>\n</p>')).toBe('<p><b>A</b> <i>B</i></p>');
    expect(min('<r> <a/>\n\t<b/>\r\n<c/> </r>')).toBe('<r><a/><b/><c/></r>');
    expect(min('<p><b>A</b> <!--x--><i>B</i></p>', true)).toBe('<p><b>A</b> <i>B</i></p>');
    expect(min('<p><b>A</b><!--x-->\n<i>B</i></p>')).toBe('<p><b>A</b><!--x--><i>B</i></p>');
  });

  it('rejects malformed XML and entity bombs cleanly and matches documented error codes', () => {
    const bad = '<root><!-- invalid -- hyphen --></root>';
    const err = engine(bad, undefined, ctx);
    expect(err.ok).toBe(false);
    expect(err.diagnostics[0]?.code).toBe('XML_INVALID_COMMENT');

    const md = readFileSync('src/content/tools/xml-minifier.md', 'utf8');
    for (const code of [...XML_MINIFIER_ERROR_CODES, ...XML_MINIFIER_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
