import { describe, expect, it } from 'vitest';
import {
  highlightRanges,
  normalize,
  prepare,
  search,
  terms,
  type SearchRecord,
} from '../../src/lib/search';
import { buildSearchIndex } from '../../src/search/index-data';
import { COMMON_JOBS, TASKS } from '../../src/search/tasks';
import { fixtureRegistry } from '../../src/dev/fixture-registry';
import { registry } from '../../src/registry';
import { PUBLISHED_COUNT, TOOL_COUNT } from '../support/catalogue';

const rec = (name: string, o: Partial<SearchRecord> = {}): SearchRecord => ({
  id: name.toLowerCase().replace(/\W+/g, '-'),
  name,
  path: '/x',
  description: '',
  aliases: [],
  categories: [],
  ...o,
});

const catalogue = prepare([
  rec('JSON Minifier', {
    aliases: ['compress json', 'minify json'],
    categories: ['JSON Tools'],
    description: 'Remove whitespace from JSON data.',
  }),
  rec('JSON Formatter', {
    aliases: ['pretty print json'],
    categories: ['JSON Tools'],
    description: 'Pretty-print JSON.',
  }),
  rec('JSON to CSV', { categories: ['JSON Tools'], description: 'Convert JSON arrays to CSV.' }),
  rec('CSS Minifier', {
    aliases: ['compress css'],
    categories: ['CSS Tools'],
    description: 'Reduce the size of CSS.',
  }),
  rec('Base64 Decoder', {
    aliases: ['decode base64'],
    categories: ['Encoding Tools'],
    description: 'Decode Base64 to text.',
  }),
  rec('Unix Timestamp Converter', {
    aliases: ['epoch converter'],
    categories: ['Developer Utilities'],
    description: 'Convert epoch time.',
  }),
]);
const names = (q: string) => search(catalogue, q).map((h) => h.record.name);

describe('normalisation', () => {
  it('lower-cases, strips diacritics and punctuation, collapses whitespace', () => {
    expect(normalize('  JSON—Minifier!! ')).toBe('json minifier');
    expect(normalize('Résumé  café')).toBe('resume cafe');
    expect(terms('  base64   DECODER ')).toEqual(['base64', 'decoder']);
    expect(terms('  ...  ')).toEqual([]);
  });
});

describe('ranking', () => {
  it('empty or punctuation-only queries return nothing', () => {
    expect(search(catalogue, '')).toEqual([]);
    expect(search(catalogue, ' -- ')).toEqual([]);
  });

  it('exact name beats name prefix beats alias beats word matches', () => {
    expect(search(catalogue, 'json minifier')[0]).toMatchObject({ score: 100 });
    expect(names('json mini')[0]).toBe('JSON Minifier'); // name prefix (90)
    const alias = search(catalogue, 'compress json')[0];
    expect(alias).toMatchObject({ score: 80, alias: 'compress json' });
    expect(alias?.record.name).toBe('JSON Minifier');
  });

  it('multi-term queries are AND, order-independent, prefix per term', () => {
    expect(names('minifier css')).toEqual(['CSS Minifier']);
    expect(names('min json')).toEqual(['JSON Minifier']);
    expect(names('json zzz')).toEqual([]);
  });

  it('matches aliases, categories and descriptions with lower scores', () => {
    expect(search(catalogue, 'epoch')[0]).toMatchObject({ score: 75, alias: 'epoch converter' });
    expect(search(catalogue, 'encoding')[0]?.score).toBe(40);
    expect(search(catalogue, 'arrays')[0]).toMatchObject({ score: 30 });
  });

  it('is deterministic: ties break by shorter name, then alphabetically', () => {
    expect(names('json')).toEqual(['JSON to CSV', 'JSON Minifier', 'JSON Formatter']);
    expect(names('json')).toEqual(names('JSON'));
  });

  it('lists featured tools first when the score is the same', () => {
    const real = search(prepare(buildSearchIndex(registry).tools), 'json', 8).map((h) => h.record);
    expect(real[0]?.featured).toBe(true);
    expect(real.map((t) => t.id)).toEqual(
      expect.arrayContaining(['json-minifier', 'json-formatter']),
    );
  });

  it('respects the limit', () => {
    expect(search(catalogue, 'json', 2)).toHaveLength(2);
  });
});

describe('wider steps when nothing matches (ADR-101)', () => {
  const real = prepare(buildSearchIndex(registry).tools);
  const first = (q: string) => search(real, q)[0];

  it.each([
    ['format json online', 'json-formatter'],
    ['compare two json files', 'json-diff'],
    ['image compressor 50kb', 'image-compressor'],
  ])('ignores filler words: %s', (query, id) => {
    expect(first(query)?.record.id).toBe(id);
    expect(first(query)?.loose).toBeUndefined();
  });

  it.each([
    ['jason formatter', 'json-formatter'],
    ['json formater', 'json-formatter'],
    ['josn formatter', 'json-formatter'], // two letters swapped
    ['pasword generator', 'password-generator'],
    ['base 64 decode', 'base64-decoder'],
    ['urlencode', 'url-encoder'],
    ['colour picker', 'image-color-picker'],
  ])('forgives misspellings and misplaced spaces: %s', (query, id) => {
    expect(first(query)).toMatchObject({ loose: true, record: { id } });
  });

  it('does not guess for words of three letters or for something the site has no tool for', () => {
    expect(search(real, 'bmi')).toEqual([]);
    expect(search(real, 'remove background')).toEqual([]);
    expect(search(real, 'percentage calculator')).toEqual([]);
  });

  it('never mixes guesses into real matches', () => {
    for (const q of ['json', 'json formatter', 'merge pdf', 'qr code'])
      expect(search(real, q).some((h) => h.loose)).toBe(false);
  });
});

describe('highlighting', () => {
  it('returns ranges of word prefixes in the ORIGINAL text', () => {
    expect(highlightRanges('JSON Minifier', 'json min')).toEqual([
      [0, 4],
      [5, 8],
    ]);
    expect(highlightRanges('Café Tools', 'cafe')).toEqual([[0, 4]]);
    expect(highlightRanges('JSON', '')).toEqual([]);
  });
});

describe('search index payload', () => {
  it('production index includes only published tools and categories with published members', () => {
    const idx = buildSearchIndex(registry);
    expect(idx.tools).toHaveLength(PUBLISHED_COUNT);
    expect(idx.tools.some((t) => t.id === 'html-minifier')).toBe(false);
    expect(idx.categories.map((c) => c.id)).toEqual([
      'json-tools',
      'csv-tools',
      'chart-tools',
      'xml-tools',
      'sql-tools',
      'encoding-tools',
      'html-tools',
      'css-tools',
      'image-tools',
      'pdf-tools',
      'video-tools',
      'generator-tools',
      'text-tools',
      'yaml-tools',
      'developer-tools',
    ]);
  });

  it('fixture index has only metadata fields (no drafts, engines or docs)', () => {
    const idx = buildSearchIndex(fixtureRegistry());
    expect(idx.tools).toHaveLength(TOOL_COUNT);
    expect(Object.keys(idx.tools[0] ?? {}).sort()).toEqual(
      [
        'aliases',
        'categories',
        'categoryLabel',
        'description',
        'icon',
        'id',
        'name',
        'path',
      ].sort(),
    );
    expect(idx.categories.find((c) => c.id === 'json-tools')?.count).toBe(
      registry.tools.filter(
        (t) =>
          t.primaryCategory === 'json-tools' ||
          (t.secondaryCategories as readonly string[]).includes('json-tools'),
      ).length,
    );
    const json = JSON.stringify(idx);
    expect(json).not.toMatch(/"status"|"engine"|"seo"|"references"/);
  });

  it('palette alias example from Stitch: "compress json" → JSON Minifier first', () => {
    const idx = buildSearchIndex(fixtureRegistry());
    const hits = search(prepare(idx.tools), 'compress json');
    expect(hits[0]?.record.id).toBe('json-minifier');
  });
});

describe('everyday words for a job (ADR-127)', () => {
  const index = buildSearchIndex(registry);
  const prepared = prepare(index.tools);
  const first = (query: string) => search(prepared, query).map((h) => h.record.id);

  it.each([
    ['fix broken json', 'json-repair'],
    ['broken json', 'json-repair'],
    ['my json has an error', 'json-repair'],
    ['photo under 50kb', 'image-compressor'],
    ['sign a document', 'sign-pdf'],
  ])('“%s” finds %s first', (query, id) => {
    expect(first(query)[0]).toBe(id);
  });

  it('does not put the other direction of a conversion first', () => {
    expect(first('excel to json')[0]).not.toBe('json-to-excel');
    expect(first('json to excel')[0]).toBe('json-to-excel');
  });

  it('names only published tools in tasks and common jobs', () => {
    const ids = new Set(index.tools.map((t) => t.id));
    for (const id of [...TASKS.flatMap((t) => t.tools), ...COMMON_JOBS.map((j) => j.tool)])
      expect(ids, id).toContain(id);
  });
});
