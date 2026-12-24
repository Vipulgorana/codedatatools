/**
 * The REAL registry (also run by `pnpm check:registry`). Expected catalogue is copied from
 * docs/TOOLS.md §3 (catalogue table) as an independent oracle.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getCategoryCounts, getTotalCount, registry, toSearchRecords } from '../../src/registry';
import { buildSlugRoutes } from '../../src/registry/routes';
import { validateRegistry } from '../../src/registry/validate';
import { projectEnv } from '../../src/registry/project-env';

const EXPECTED: Record<string, string[]> = {
  'json-tools': [
    'JSON Schema Generator',
    'JSON Formatter',
    'JSON Minifier',
    'JSON Validator',
    'JSON Viewer',
    'JSON Repair',
    'JSON Schema Validator',
    'JSON Diff',
    'JSON to CSV',
    'CSV to JSON',
    'JSON to XML',
    'JSON to YAML',
    'JSON to TypeScript',
    'JSON Escape',
    'JSON Unescape',
  ],
  'xml-tools': ['XML Formatter', 'XML Minifier', 'XML Validator', 'XML to JSON', 'XML Viewer'],
  'sql-tools': ['SQL Formatter', 'SQL Minifier'],
  'encoding-tools': [
    'Base64 Encoder',
    'Base64 Decoder',
    'URL Encoder',
    'URL Decoder',
    'JWT Decoder',
    'Image to Base64',
    'Base64 to Image',
    'Binary Translator',
    'Hex to Text',
  ],
  'html-tools': [
    'SVG to PNG',
    'SVG Viewer',
    'HTML Formatter',
    'HTML Viewer',
    'Markdown Viewer',
    'HTML Minifier',
    'HTML Entity Encoder',
    'HTML Entity Decoder',
  ],
  'css-tools': ['Color Converter', 'CSS Formatter', 'CSS Minifier'],
  'image-tools': [
    'Image Converter',
    'Image Compressor',
    'Image Resizer',
    'Image Color Picker',
    'Images to PDF',
  ],
  'generator-tools': [
    'UUID Generator',
    'Password Generator',
    'Random String Generator',
    'Lorem Ipsum Generator',
  ],
  'text-tools': ['Remove Duplicate Lines', 'Case Converter', 'Word Counter', 'Text Diff'],
  'yaml-tools': ['YAML Validator', 'YAML Formatter', 'YAML to JSON'],
  'developer-tools': [
    'Regex Tester',
    'Subnet Calculator',
    'Unix Timestamp Converter',
    'Cron Expression Parser',
    'Hash Generator',
    'Number Base Converter',
  ],
};

/** html-minifier is deferred (ADR-042). */
const DRAFTS = ['html-minifier'];

describe('real catalogue', () => {
  it('contains exactly the 64 tools of docs/TOOLS.md with the right primary categories', () => {
    expect(registry.tools).toHaveLength(64);
    for (const [category, names] of Object.entries(EXPECTED)) {
      const actual = registry.tools
        .filter((t) => t.primaryCategory === category)
        .map((t) => t.name);
      expect(actual.sort(), category).toEqual([...names].sort());
    }
    expect(registry.categories.map((c) => c.id)).toEqual(Object.keys(EXPECTED));
  });

  it('passes validation against the real filesystem (fails CI on any error)', () => {
    const { errors, warnings } = validateRegistry(registry, projectEnv());
    if (warnings.length) console.warn(`registry warnings:\n- ${warnings.join('\n- ')}`);
    expect(errors).toEqual([]);
  });

  it('publishes only approved tools while keeping unapproved tools as drafts', () => {
    expect(registry.tools.filter((t) => t.status === 'draft').map((t) => t.id)).toEqual(DRAFTS);
    expect(registry.tools.filter((t) => t.status === 'published').map((t) => t.id)).toEqual([
      'base64-decoder',
      'base64-encoder',
      'base64-to-image',
      'binary-translator',
      'case-converter',
      'color-converter',
      'cron-expression-parser',
      'css-formatter',
      'css-minifier',
      'csv-to-json',
      'hash-generator',
      'hex-to-text',
      'html-entity-decoder',
      'html-entity-encoder',
      'html-formatter',
      'html-viewer',
      'image-color-picker',
      'image-compressor',
      'image-converter',
      'image-resizer',
      'image-to-base64',
      'images-to-pdf',
      'json-diff',
      'json-escape',
      'json-formatter',
      'json-minifier',
      'json-repair',
      'json-schema-generator',
      'json-schema-validator',
      'json-to-csv',
      'json-to-typescript',
      'json-to-xml',
      'json-to-yaml',
      'json-unescape',
      'json-validator',
      'json-viewer',
      'jwt-decoder',
      'lorem-ipsum-generator',
      'markdown-viewer',
      'number-base-converter',
      'password-generator',
      'random-string-generator',
      'regex-tester',
      'remove-duplicate-lines',
      'sql-formatter',
      'sql-minifier',
      'subnet-calculator',
      'svg-to-png',
      'svg-viewer',
      'text-diff',
      'unix-timestamp-converter',
      'url-decoder',
      'url-encoder',
      'uuid-generator',
      'word-counter',
      'xml-formatter',
      'xml-minifier',
      'xml-to-json',
      'xml-validator',
      'xml-viewer',
      'yaml-formatter',
      'yaml-to-json',
      'yaml-validator',
    ]);
  });

  it('drafts stay invisible in routes, counts and search', () => {
    const slugs = buildSlugRoutes(registry).map((r) => r.params.slug);
    expect(slugs).toHaveLength(63 + 11);
    for (const id of DRAFTS) expect(slugs).not.toContain(id);
    expect(slugs).toEqual(expect.arrayContaining(Object.keys(EXPECTED)));
    expect(getTotalCount(registry)).toBe(63);
    // Published primary members, plus xml-to-json, yaml-to-json, json-to-xml and json-to-yaml.
    expect(Object.fromEntries(getCategoryCounts(registry))).toEqual({
      'json-tools': 17,
      'xml-tools': 6,
      'sql-tools': 2,
      'encoding-tools': 9,
      'html-tools': 7,
      'css-tools': 4,
      'image-tools': 9,
      'generator-tools': 4,
      'text-tools': 6,
      'yaml-tools': 4,
      'developer-tools': 6,
    });
    expect(toSearchRecords(registry)).toHaveLength(63);
  });

  it('registry modules stay metadata-only (no engine, component or library imports)', () => {
    const dir = 'src/registry';
    const files = [
      ...readdirSync(`${dir}/tools`).map((f) => `${dir}/tools/${f}`),
      `${dir}/index.ts`,
      `${dir}/queries.ts`,
      `${dir}/types.ts`,
      `${dir}/categories.ts`,
      `${dir}/routes.ts`,
      `${dir}/validate.ts`,
    ];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      const imports = [...src.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
      for (const spec of imports)
        expect(spec, `${f} imports ${spec}`).toMatch(
          /^\.\.?\/(types|categories|queries|validate)$|^\.\/types$|^\.\.\/types$|^\.\.\/icons\/material-symbols$/,
        );
      // The icon module may only be imported for its TYPE (no path data in registry bundles).
      expect(src, f).not.toMatch(/^import \{[^}]*\} from '\.\.\/icons\/material-symbols'/m);
    }
  });
});
