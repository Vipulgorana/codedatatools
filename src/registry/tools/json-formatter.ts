import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews the content and approves publication.
export default {
  id: 'json-formatter',
  slug: 'json-formatter',
  name: 'JSON Formatter',
  icon: 'data_object',
  shortDescription:
    'Turn one-line JSON into indented text you can read, without changing its values.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json beautifier', 'beautify json', 'pretty print json', 'format json'],
  template: 'transform',
  io: { input: ['json'], output: ['json'] },
  relatedToolIds: ['json-minifier', 'json-validator', 'json-viewer', 'json-visualizer'],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-format', worker: 'threshold' },
  seo: {
    title: 'JSON Formatter Online – Beautify JSON',
    description:
      'Format JSON with 2 spaces, 4 spaces or tabs to read an API response or log entry. Long numbers, key order and escapes stay as they are in the input.',
  },
  references: [
    {
      title: 'RFC 8259, The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
    {
      title: 'ECMA-404, The JSON Data Interchange Syntax',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-404/',
    },
    {
      title: 'RFC 3629, UTF-8, a transformation format of ISO 10646',
      url: 'https://datatracker.ietf.org/doc/html/rfc3629',
    },
  ],
} satisfies ToolDefinition;
