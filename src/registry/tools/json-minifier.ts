import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'json-minifier',
  slug: 'json-minifier',
  name: 'JSON Minifier',
  icon: 'compress',
  shortDescription: 'Remove whitespace from JSON locally without changing values, keys or escapes.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['compress json', 'compact json', 'minify json'],
  template: 'transform',
  io: { input: ['json'], output: ['json'] },
  relatedToolIds: [
    'json-formatter',
    'json-validator',
    'json-diff',
    'json-repair',
    'json-to-csv',
    'json-to-xml',
  ],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-16',
  privacy: 'local',
  limits: {
    hardBytes: 20 * 1024 * 1024,
    softBytes: 1024 * 1024,
    workerThresholdBytes: 256 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-minify', worker: 'threshold' },
  seo: {
    title: 'JSON Minifier — Compress & Validate JSON Locally',
    description:
      'Minify and validate JSON locally in your browser. Removes insignificant whitespace while preserving number precision, duplicate keys, member order and string escapes.',
  },
  references: [
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://www.rfc-editor.org/rfc/rfc8259',
    },
    {
      title: 'ECMA-404 — The JSON Data Interchange Syntax',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-404/',
    },
    {
      title: 'RFC 3629 — UTF-8, a transformation format of ISO 10646',
      url: 'https://www.rfc-editor.org/rfc/rfc3629',
    },
  ],
} satisfies ToolDefinition;
