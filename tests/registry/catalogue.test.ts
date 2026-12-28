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
    'JSON to Rust',
    'Mock Data Generator',
    'JSONL Viewer',
    'JSON to Excel',
    'JSON to C#',
    'JSON to Java',
    'JSON to Python',
    'JSON to Go',
    'JSON to Kotlin',
    'JSON to Dart',
    'JSON to TOML',
    'TOML to JSON',
    'JSON Schema Generator',
    'JSON Formatter',
    'JSON Minifier',
    'JSON Validator',
    'JSON Viewer',
    'JSON Visualizer',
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
    'JSONPath Tester',
  ],
  'csv-tools': [
    'Excel to XML',
    'CSV Splitter',
    'Excel Splitter',
    'CSV Viewer',
    'CSV to SQL Converter',
    'CSV to Markdown Table',
    'CSV to Excel',
    'Excel to CSV',
  ],
  'chart-tools': [
    'Chart Maker',
    'Pie Chart Maker',
    'Bar Graph Maker',
    'Line Graph Maker',
    'Venn Diagram Maker',
    'Word Cloud Generator',
  ],
  'xml-tools': [
    'XML to CSV',
    'XML to Excel',
    'XML Formatter',
    'XML Minifier',
    'XML Validator',
    'XML to JSON',
    'XML Viewer',
  ],
  'sql-tools': ['SQL Formatter', 'SQL Minifier'],
  'encoding-tools': [
    'Base64 to PDF',
    'Caesar Cipher and ROT13',

    'JWT Encoder',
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
    'HTML to Markdown Converter',
    'SVG to PNG',
    'SVG Viewer',
    'HTML Formatter',
    'HTML Viewer',
    'Markdown Viewer',
    'HTML Minifier',
    'HTML Entity Encoder',
    'HTML Entity Decoder',
  ],
  'css-tools': [
    'Color Palette Generator',

    'Color Contrast Checker',
    'CSS Gradient Generator',
    'PX to REM Converter',
    'Color Converter',
    'CSS Formatter',
    'CSS Minifier',
  ],
  'image-tools': [
    'Lottie Viewer',
    'Video to GIF',
    'GIF Compressor',
    'HEIC to JPG',
    'Signature Maker',
    'Passport Photo Maker',
    'Collage Maker',
    'Image Converter',
    'Image Compressor',
    'Image Resizer',
    'Image Color Picker',
    'Image Metadata Remover',
    'Merge Images',
    'Split Image',
    'GIF Maker',
    'Crop Image',
    'Blur Image',
    'Rotate Image',
    'Black and White Image',
    'Watermark Image',
    'Round Image Corners',
    'PNG to ICO',
    'Change Image DPI',
    'Images to PDF',
    'Add Border to Image',
    'Transparent Background Maker',
    'Meme Maker',
  ],
  'pdf-tools': [
    'Text to PDF',
    'Markdown to PDF',
    'Merge PDF',
    'Split PDF',
    'Organize PDF',
    'Compress PDF',
    'PDF to JPG',
    'Protect PDF',
    'Unlock PDF',
    'Add Page Numbers to PDF',
    'Watermark PDF',
    'Rotate PDF',
    'Flatten PDF',
    'PDF Pages per Sheet',
    'Edit PDF Metadata',
    'Extract Images from PDF',
    'PDF to Text',
    'Crop PDF',
    'Sign PDF',
    'Redact PDF',
  ],
  'video-tools': [
    'Compress Video',
    'Trim Video',
    'Resize Video',
    'Mute Video',
    'Extract Audio from Video',
    'Audio Cutter',
  ],
  'generator-tools': [
    'Barcode Generator',
    'Random Number Generator',
    'Discord Timestamp Generator',
    'Bcrypt Generator',
    'UUID Generator',
    'Password Generator',
    'Random String Generator',
    'Lorem Ipsum Generator',
    'QR Code Generator',
    'ZIP File Maker',
  ],
  'text-tools': [
    'Fancy Text Generator',
    'Text Repeater',

    'Morse Code Translator',
    'Invisible Character',
    'Invisible Character Detector',
    'Remove Duplicate Lines',
    'Case Converter',
    'Word Counter',
    'Text Diff',
  ],
  'yaml-tools': ['YAML Validator', 'YAML Formatter', 'YAML to JSON'],
  'developer-tools': [
    'Mermaid Editor',
    'UUID and ULID Decoder',
    'QR Code Scanner',
    'Password Strength Checker',
    'Keyboard Tester',

    'Age Calculator',
    'Date Calculator',
    'Aspect Ratio Calculator',
    'Hex and Binary Calculator',
    'Time Zone Converter',
    'Roman Numeral Converter',
    'Data Size Converter',
    'ASCII Table',
    'HTTP Status Codes',
    'Regex Tester',
    'Subnet Calculator',
    'Unix Timestamp Converter',
    'Cron Expression Parser',
    'Hash Generator',
    'Number Base Converter',
    'cURL Converter',
    'Chmod Calculator',
  ],
};

/** html-minifier is deferred (ADR-042). */
const DRAFTS = ['html-minifier'];

describe('real catalogue', () => {
  it('contains exactly the tools of docs/TOOLS.md with the right primary categories', () => {
    expect(registry.tools).toHaveLength(Object.values(EXPECTED).flat().length);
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
  });

  it('drafts stay invisible in routes, counts and search', () => {
    const published = registry.tools.filter((t) => !DRAFTS.includes(t.id));
    const slugs = buildSlugRoutes(registry).map((r) => r.params.slug);
    expect(slugs).toHaveLength(published.length + Object.keys(EXPECTED).length);
    for (const id of DRAFTS) expect(slugs).not.toContain(id);
    expect(slugs).toEqual(expect.arrayContaining(Object.keys(EXPECTED)));
    expect(getTotalCount(registry)).toBe(published.length);
    // Counted by hand from the definitions: primary and secondary members, published only.
    for (const [category, count] of getCategoryCounts(registry))
      expect(count, category).toBe(
        published.filter((t) => t.primaryCategory === category).length +
          published.filter((t) => t.secondaryCategories.includes(category)).length,
      );
    expect(toSearchRecords(registry)).toHaveLength(published.length);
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
