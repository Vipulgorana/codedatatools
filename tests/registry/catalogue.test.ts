/**
 * The REAL registry (also run by `pnpm check:registry`). Expected catalogue is copied from
 * docs/TOOLS.md §3 (provisional 40-tool catalogue) as an independent oracle.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getCategoryCounts, getTotalCount, registry, toSearchRecords } from '../../src/registry';
import { buildSlugRoutes } from '../../src/registry/routes';
import { validateRegistry } from '../../src/registry/validate';
import { projectEnv } from '../../src/registry/project-env';

const EXPECTED: Record<string, string[]> = {
  'json-tools': [
    'JSON Formatter',
    'JSON Minifier',
    'JSON Validator',
    'JSON Viewer',
    'JSON Repair',
    'JSON Diff',
    'JSON to CSV',
    'JSON to XML',
    'JSON to YAML',
    'JSON to TypeScript',
    'JSON Escape',
    'JSON Unescape',
  ],
  'xml-tools': ['XML Formatter', 'XML Minifier', 'XML Validator', 'XML to JSON'],
  'sql-tools': ['SQL Formatter', 'SQL Minifier'],
  'encoding-tools': [
    'Base64 Encoder',
    'Base64 Decoder',
    'URL Encoder',
    'URL Decoder',
    'JWT Decoder',
  ],
  'html-tools': ['HTML Formatter', 'HTML Minifier', 'HTML Entity Encoder', 'HTML Entity Decoder'],
  'css-tools': ['CSS Formatter', 'CSS Minifier'],
  'generator-tools': ['UUID Generator', 'Password Generator', 'Random String Generator'],
  'text-tools': ['Case Converter', 'Word Counter', 'Text Diff'],
  'yaml-tools': ['YAML Formatter', 'YAML to JSON'],
  'developer-tools': ['Regex Tester', 'Unix Timestamp Converter', 'Cron Expression Parser'],
};

describe('real catalogue', () => {
  it('contains exactly the 40 tools of docs/TOOLS.md with the right primary categories', () => {
    expect(registry.tools).toHaveLength(40);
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
    expect(registry.tools.filter((t) => t.status === 'published').map((t) => t.id)).toEqual([
      'json-diff',
      'json-escape',
      'json-formatter',
      'json-minifier',
      'json-repair',
      'json-to-csv',
      'json-to-typescript',
      'json-to-xml',
      'json-to-yaml',
      'json-unescape',
      'json-validator',
      'json-viewer',
    ]);
    expect(registry.tools.filter((t) => t.status === 'draft')).toHaveLength(28);
    expect(
      registry.tools.filter((t) => t.engine || t.seo || t.references.length).map((t) => t.id),
    ).toEqual([
      'base64-decoder',
      'base64-encoder',
      'case-converter',
      'cron-expression-parser',
      'css-formatter',
      'css-minifier',
      'html-entity-decoder',
      'html-entity-encoder',
      'html-formatter',
      'json-diff',
      'json-escape',
      'json-formatter',
      'json-minifier',
      'json-repair',
      'json-to-csv',
      'json-to-typescript',
      'json-to-xml',
      'json-to-yaml',
      'json-unescape',
      'json-validator',
      'json-viewer',
      'jwt-decoder',
      'password-generator',
      'random-string-generator',
      'regex-tester',
      'sql-formatter',
      'sql-minifier',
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
      'yaml-formatter',
      'yaml-to-json',
    ]);
  });

  it('drafts stay invisible: routes, counts and search exclude all 28 draft tools', () => {
    expect(buildSlugRoutes(registry).map((r) => r.params.slug)).toEqual([
      'json-diff',
      'json-escape',
      'json-formatter',
      'json-minifier',
      'json-repair',
      'json-to-csv',
      'json-to-typescript',
      'json-to-xml',
      'json-to-yaml',
      'json-unescape',
      'json-validator',
      'json-viewer',
      'json-tools',
      'xml-tools',
      'yaml-tools',
    ]);
    expect(getTotalCount(registry)).toBe(12);
    expect(getCategoryCounts(registry).get('json-tools')).toBe(12);
    expect(getCategoryCounts(registry).get('xml-tools')).toBe(1);
    expect(getCategoryCounts(registry).get('yaml-tools')).toBe(1);
    expect(
      [...getCategoryCounts(registry).entries()]
        .filter(([k]) => !['json-tools', 'xml-tools', 'yaml-tools'].includes(k))
        .every(([, n]) => n === 0),
    ).toBe(true);
    expect(toSearchRecords(registry)).toHaveLength(12);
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
