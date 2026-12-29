import { describe, expect, it } from 'vitest';
import {
  buildXmlTree,
  engine,
  getXmlKind,
  getXmlRowText,
  getXmlSource,
  getXPath,
  matchesXmlRow,
  XML_VIEWER_MAX_ROWS,
  XML_VIEWER_ROW_TEXT,
  type PackedXmlTree,
} from './index';

function treeOf(xml: string): PackedXmlTree {
  const res = buildXmlTree(xml);
  if (!res.ok) throw new Error(JSON.stringify(res.diagnostics));
  return res.tree;
}
const ids = (t: PackedXmlTree) => Array.from({ length: t.nodeCount }, (_, i) => i);
/** Rows in document order as `[kind, name, value]`. */
const rows = (t: PackedXmlTree) =>
  ids(t)
    .sort((a, b) => (t.start[a] ?? 0) - (t.start[b] ?? 0))
    .map((id) => [getXmlKind(t, id), t.names[id], t.values[id]]);
const find = (t: PackedXmlTree, name: string, nth = 0): number => {
  const found = ids(t)
    .filter((id) => t.names[id] === name)
    .sort((a, b) => (t.start[a] ?? 0) - (t.start[b] ?? 0))[nth];
  if (found === undefined) throw new Error(`no row ${name}`);
  return found;
};

describe('xml-viewer rows', () => {
  it('has a row for every kind of node and leaves out layout white space', () => {
    const xml = `<?xml version="1.0"?>
<!-- before -->
<?xml-stylesheet href="a.xsl"?>
<a xmlns:m="urn:m" m:id="1">
  <b>x &amp; y</b>
  <![CDATA[1 < 2]]>
  <!-- in -->
  <c/>
</a>
<!-- after -->`;
    const t = treeOf(xml);
    expect(rows(t)).toEqual([
      ['declaration', '?xml', 'version="1.0"'],
      ['comment', '#comment', ' before '],
      ['instruction', '?xml-stylesheet', 'href="a.xsl"'],
      ['element', 'a', null],
      ['namespace', '@xmlns:m', 'urn:m'],
      ['attribute', '@m:id', '1'],
      ['element', 'b', 'x & y'],
      ['cdata', '#cdata', '1 < 2'],
      ['comment', '#comment', ' in '],
      ['element', 'c', ''],
      ['comment', '#comment', ' after '],
    ]);
    expect(t.names[t.rootId]).toBe('a');
    expect(t.maxDepthSeen).toBe(2);
  });

  it('keeps white space that is content', () => {
    expect(rows(treeOf('<a><b>  </b></a>'))[1]).toEqual(['element', 'b', '  ']);
    expect(rows(treeOf('<a xml:space="preserve"> <b/></a>'))).toContainEqual([
      'text',
      '#text',
      ' ',
    ]);
    expect(rows(treeOf('<p>one <b>two</b> three</p>'))).toEqual([
      ['element', 'p', null],
      ['text', '#text', 'one '],
      ['element', 'b', 'two'],
      ['text', '#text', ' three'],
    ]);
  });

  it('describes an element by its text, or by its attributes and child count', () => {
    const t = treeOf(
      '<r><a k="1" xmlns:z="u" l="2"><b/><b/></a><c k="3"/><d k="4">t</d><e> </e><f><![CDATA[x]]><!--y--></f></r>',
    );
    const text = (name: string) => getXmlRowText(t, find(t, name));
    expect(text('r')).toBe('(5 elements)');
    expect(text('a')).toBe('k="1" l="2" (2 elements)');
    expect(text('b')).toBe('(empty)');
    expect(text('c')).toBe('k="3" (empty)');
    expect(text('d')).toBe('t');
    expect(text('e')).toBe('(white space)');
    expect(text('f')).toBe('(2 nodes)');
  });

  it('shortens long values in a row without splitting a character, but not in the data', () => {
    const value = 'a'.repeat(XML_VIEWER_ROW_TEXT - 1) + '😀'.repeat(20);
    const t = treeOf(`<a>${value}</a>`);
    expect(getXmlRowText(t, 0)).toBe('a'.repeat(XML_VIEWER_ROW_TEXT - 1) + '…');
    expect(t.values[0]).toBe(value);
  });

  it('normalizes line breaks in attribute values but keeps referenced ones (XML 1.0 §3.3.3)', () => {
    const t = treeOf('<a s="one\n\ttwo&#10;three &amp;"/>');
    expect(t.values[find(t, '@s')]).toBe('one  two\nthree &');
  });
});

describe('xml-viewer XPath', () => {
  const paths = (xml: string) => {
    const t = treeOf(xml);
    return ids(t)
      .sort((a, b) => (t.start[a] ?? 0) - (t.start[b] ?? 0))
      .map((id) => getXPath(t, id));
  };

  it('adds a position only where siblings share the step', () => {
    expect(paths('<o><i s="A">1</i><n/><i s="B"/></o>')).toEqual([
      '/o',
      '/o/i[1]',
      '/o/i[1]/@s',
      '/o/n',
      '/o/i[2]',
      '/o/i[2]/@s',
    ]);
  });

  it('matches elements in a default namespace by local name, also next to a prefixed one', () => {
    expect(paths('<f xmlns="u" xmlns:m="v"><t/><m:t/><t/><g xmlns=""/></f>')).toEqual([
      "/*[local-name()='f']",
      null,
      null,
      "/*[local-name()='f']/*[local-name()='t'][1]",
      "/*[local-name()='f']/m:t",
      "/*[local-name()='f']/*[local-name()='t'][3]",
      "/*[local-name()='f']/g",
      null,
    ]);
  });

  it('counts prefixes of one namespace together', () => {
    expect(paths('<r xmlns:a="u" xmlns:b="u"><a:x/><b:x/></r>').slice(-2)).toEqual([
      '/r/a:x[1]',
      '/r/b:x[2]',
    ]);
  });

  it('addresses text, comments and instructions, and counts white space text', () => {
    expect(paths('<!--p--><r>\n<b/>x<![CDATA[y]]><b/><!--1--><!--2--><?go now?></r>')).toEqual([
      '/comment()',
      '/r',
      '/r/b[1]',
      '/r/text()[2]',
      '/r/text()[2]',
      '/r/b[2]',
      '/r/comment()[1]',
      '/r/comment()[2]',
      "/r/processing-instruction('go')",
    ]);
  });

  it('gives no path to the XML declaration', () => {
    expect(paths('<?xml version="1.0"?><a/>')).toEqual([null, '/a']);
  });
});

describe('xml-viewer source and filter', () => {
  it('returns each row exactly as written, also after a BOM', () => {
    const t = treeOf('\uFEFF<?xml version="1.0"?><a  k = \'1\' ><b>&lt;</b ><c /></a >');
    const src = (name: string) => getXmlSource(t, find(t, name));
    expect(src('?xml')).toBe('<?xml version="1.0"?>');
    expect(src('a')).toBe("<a  k = '1' ><b>&lt;</b ><c /></a >");
    expect(src('@k')).toBe("k = '1'");
    expect(src('b')).toBe('<b>&lt;</b >');
    expect(src('c')).toBe('<c />');
  });

  it('matches names, values and slash paths without regard to case', () => {
    const t = treeOf('<Order><Item sku="AB-1">Pen</Item></Order>');
    const hits = (q: string) =>
      ids(t)
        .filter((id) => matchesXmlRow(t, id, q))
        .map((id) => t.names[id]);
    expect(hits('ab-1')).toEqual(['@sku']);
    expect(hits('pen')).toEqual(['Item']);
    expect(hits('order/item')).toEqual(['Item', '@sku']);
    expect(hits('none')).toEqual([]);
  });
});

describe('xml-viewer engine', () => {
  it('returns the tree, or an outline in document order', () => {
    expect(
      engine('<a><b k="1">x</b><c/></a>', undefined, { progress: () => undefined }).output,
    ).toBe(
      [
        'a: (2 elements)  [/a]',
        '  b: x  [/a/b]',
        '    @k: 1  [/a/b/@k]',
        '  c: (empty)  [/a/c]',
      ].join('\n'),
    );
    const packed = engine('<a/>', { format: 'packed-tree' }, { progress: () => undefined });
    expect((packed as { data?: PackedXmlTree }).data?.names).toEqual(['a']);
    const long = engine(`<a>${'<b/>'.repeat(100)}</a>`, undefined, { progress: () => undefined });
    expect(long.output?.split('\n').at(-1)).toBe('… (41 more rows)');
  });

  it('reports the position of malformed XML and refuses a DOCTYPE', () => {
    expect(buildXmlTree('<a>\n  <b></a>').diagnostics[0]).toMatchObject({
      code: 'XML_TAG_MISMATCH',
      line: 2,
      column: 6,
    });
    expect(
      buildXmlTree('<!DOCTYPE a [<!ENTITY x SYSTEM "file:///etc/passwd">]><a>&x;</a>'),
    ).toMatchObject({ ok: false, diagnostics: [{ code: 'XML_DTD_UNSUPPORTED' }] });
    expect(buildXmlTree('  ').diagnostics[0]?.code).toBe('XML_EMPTY_INPUT');
  });

  it('handles 2,500 levels and refuses more rows than the limit', () => {
    const t = treeOf('<a>'.repeat(2_500) + '</a>'.repeat(2_500));
    expect(t.nodeCount).toBe(2_500);
    expect(getXPath(t, find(t, 'a', 2_499))).toBe('/a'.repeat(2_500));

    const perElement = 1_000;
    const attrs = Array.from({ length: perElement }, (_, i) => ` a${i}=""`).join('');
    const body = (elements: number) => `<r>${`<e${attrs}/>`.repeat(elements)}</r>`;
    expect(treeOf(body(499)).nodeCount).toBe(499 * (perElement + 1) + 1);
    // Two rows for each element: itself and its attribute.
    const elements = XML_VIEWER_MAX_ROWS / 2;
    const refused = buildXmlTree(`<r>${'<b c=""/>'.repeat(elements)}</r>`);
    expect(refused.ok).toBe(false);
    expect(refused.diagnostics[0]).toMatchObject({ code: 'INPUT_TOO_COMPLEX' });
    expect(refused.diagnostics[0]?.message).toContain('rows');
  }, 30_000);
});
