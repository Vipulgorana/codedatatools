import { describe, expect, it } from 'vitest';
import { detectFile, detectText, detectTextFile, KINDS, type Kind } from '../../src/lib/detect';
import { FITTING, fittingTools } from '../../src/registry/fitting';
import { registry } from '../../src/registry';
import { isSearch, toolsFor } from '../../src/client/fit';

const TEXTS: [Kind, string][] = [
  ['json', '{"a": 1}'],
  ['json', '[1, 2]'],
  ['lottie', '{"fr":30,"ip":0,"op":60,"w":10,"h":10,"layers":[]}'],
  ['broken-json', "{'a': 1,}"],
  ['broken-json', '{"a": 1, "b": [1, 2'],
  ['json-lines', '{"a":1}\n{"a":2}'],
  ['xml', '<?xml version="1.0"?><note><to>Ana</to></note>'],
  ['xml', '<note><to>Ana</to></note>'],
  ['yaml', 'name: api\nports:\n  - 80\n  - 443'],
  ['yaml', '---\nversion: 3\nservices:\n  web:\n    image: nginx'],
  ['toml', '[package]\nname = "x"\nversion = "1.0"'],
  ['toml', 'title = "x"\n\n[owner]\nname = "Ana"'],
  ['csv', 'id,name,city\n1,Ana,Lisbon\n2,Ben,Oslo'],
  ['csv', 'id\tname\n1\tAna'],
  ['csv', 'name,note\nAna,"one, two"'],
  ['sql', 'SELECT id FROM users WHERE id = 1'],
  ['sql', '-- all\ninsert into a values (1)'],
  ['html', '<!DOCTYPE html><html></html>'],
  ['html', '<div class="a">x</div>'],
  ['css', '.a { color: red; }'],
  ['css', 'body{margin:0}\n@media print{a{color:#000}}'],
  ['svg', '<svg xmlns="http://www.w3.org/2000/svg"></svg>'],
  ['markdown', '# Title\n\nSome [text](https://example.com).'],
  ['jwt', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln'],
  ['jwt', 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln'],
  ['base64', 'SGVsbG8sIHdvcmxkIQ=='],
  ['base64-image', 'data:image/png;base64,iVBORw0KGgo='],
  ['base64-pdf', 'JVBERi0xLjQKJcfsj6I='],
  ['url', 'https://example.com/?q=a%20b'],
  ['url', 'a%20b%26c'],
  ['timestamp', '1735689600'],
  ['timestamp', '1735689600000'],
  ['uuid', '019b2d7e-8a4c-7c3e-9f21-3c5b7a1d2e4f'],
  ['uuid', '01ARZ3NDEKTSV4RRFFQ69G5FAV'],
  ['cron', '*/15 9-17 * * 1-5'],
  ['cron', '@daily'],
  ['curl', "curl -X POST https://example.com -d 'a=1'"],
  ['color', '#0f766e'],
  ['color', 'rgb(15 118 110 / 50%)'],
  ['text', 'Hello, how are you?'],
  ['text', 'Please send the file, thanks.\nI need it today, please.'],
  ['text', 'Dear Ana,\nnote: the meeting moved.\nSee you there.'],
  ['text', 'internationalization'],
  ['text', '1 2 3 4 5'],
  ['text', '42'],
  ['text', 'You can select a file from the list.\nThen press Open.'],
];

describe('detectText', () => {
  it.each(TEXTS)('%s: %s', (kind, text) => {
    expect(detectText(text)).toBe(kind);
    expect(detectText(`\n${text}\n`)).toBe(kind);
  });
  it('has nothing to say about white space', () => expect(detectText(' \n')).toBeNull());
  it('stays fast on a long text without a match', () => {
    const start = performance.now();
    for (const part of ['a', '{', '<!--', 'select ', '- ', '# ', 'a, ', '[', 'a: ', '--\n', 'a '])
      detectText(part.repeat(1_000_000 / part.length));
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

describe('detectTextFile', () => {
  it('follows the name where the content leaves room', () => {
    expect(detectTextFile('a.csv', 'one column\nvalue')).toBe('csv');
    expect(detectTextFile('a.md', 'plain')).toBe('markdown');
    expect(detectTextFile('a.json', 'oops')).toBe('broken-json');
    expect(detectTextFile('a.json', '{"a":1}\n{"a":2}')).toBe('json-lines');
    expect(detectTextFile('a.txt', '{"a":1}')).toBe('json');
    expect(detectTextFile('a.xml', '<svg></svg>')).toBe('svg');
    expect(detectTextFile('a.csv', ' ')).toBeNull();
  });
});

describe('detectFile', () => {
  const bytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));
  it.each([
    ['a.pdf', '%PDF-1.7', 'pdf'],
    ['a.gif', 'GIF89a', 'gif'],
    ['a.png', '\x89PNG\r\n\x1a\n', 'image'],
    ['a.jpg', '\xff\xd8\xff\xe0', 'image'],
    ['a.webp', 'RIFF\0\0\0\0WEBPVP8 ', 'image'],
    ['a.wav', 'RIFF\0\0\0\0WAVEfmt ', 'audio'],
    ['a.heic', '\0\0\0\x18ftypheic', 'heic'],
    ['a.avif', '\0\0\0\x18ftypavif', 'image'],
    ['a.mp4', '\0\0\0\x18ftypisom', 'video'],
    ['a.m4a', '\0\0\0\x18ftypM4A ', 'audio'],
    ['a.webm', '\x1a\x45\xdf\xa3', 'video'],
    ['a.mp3', 'ID3\x03', 'audio'],
    ['a.xlsx', 'PK\x03\x04', 'xlsx'],
    ['a.docx', 'PK\x03\x04', null],
    ['a.exe', 'MZ\0\0', null],
    ['a.txt', 'hello', 'read'],
  ])('%s', (name, head, kind) => expect(detectFile(name, bytes(head))).toBe(kind));
});

describe('fitting tools', () => {
  const fitting = fittingTools(registry);
  it('offers at least one published tool for every kind, and only real ones', () => {
    for (const kind of KINDS) {
      expect(fitting[kind].length, kind).toBeGreaterThan(0);
      expect(fitting[kind].length, kind).toBe(FITTING[kind].length);
    }
  });
  it('offers tools that take several files for several files', () => {
    const files = [new File(['a'], 'a.pdf'), new File(['b'], 'b.pdf')];
    const slugs = toolsFor({ kind: 'pdf', given: { texts: [], files } }, fitting).map(
      (t) => t.slug,
    );
    expect(slugs[0]).toBe('merge-pdf');
    expect(slugs).not.toContain('sign-pdf');
  });
  it('offers the comparing tools for two texts', () => {
    const given = { texts: ['1', '2'] };
    expect(toolsFor({ kind: 'json', given }, fitting).map((t) => t.slug)).toEqual([
      'json-diff',
      'text-diff',
    ]);
    expect(toolsFor({ kind: 'text', given }, fitting).map((t) => t.slug)).toEqual(['text-diff']);
  });
});

describe('a paste into the search field', () => {
  it.each(['json formatter', 'base64', 'UUID', 'compress pdf to 100 KB'])('%s is a search', (t) =>
    expect(isSearch(t)).toBe(true),
  );
  it.each(['{"a":1}', 'https://example.com/a', '1700000000', 'one\ntwo', 'word '.repeat(30)])(
    '%s is content',
    (t) => expect(isSearch(t)).toBe(false),
  );
});
