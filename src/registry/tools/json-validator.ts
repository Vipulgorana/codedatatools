import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-validator',
  slug: 'json-validator',
  name: 'JSON Validator',
  icon: 'check_circle',
  shortDescription: 'Check JSON syntax and find the exact position of the first error.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json lint', 'json checker', 'validate json', 'json validator online'],
  template: 'transform',
  io: { input: ['json'], output: ['report'] },
  relatedToolIds: [
    'json-schema-validator',
    'json-formatter',
    'json-repair',
    'json-minifier',
    'jsonl-viewer',
  ],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 20 * 1024 * 1024,
    softBytes: 1024 * 1024,
    workerThresholdBytes: 256 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-validate', worker: 'threshold' },
  seo: {
    title: 'JSON Validator Online – Validate JSON Syntax',
    description:
      'Check whether JSON is valid and see the line and column of the first error. Also warns about duplicate keys. Checks syntax, not JSON Schema.',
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
