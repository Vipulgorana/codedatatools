import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-validator',
  slug: 'json-validator',
  name: 'JSON Validator',
  icon: 'check_circle',
  shortDescription:
    'Validate JSON syntax locally against RFC 8259 with line, column and duplicate-key warnings.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json lint', 'json checker', 'validate json', 'json validator online'],
  template: 'transform',
  io: { input: ['json'], output: ['report'] },
  relatedToolIds: ['json-formatter', 'json-repair', 'json-minifier'],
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
  engine: { module: 'json-validate', worker: 'threshold' },
  seo: {
    title: 'JSON Validator Online – Validate JSON Syntax',
    description:
      'Validate JSON locally against RFC 8259 with exact line and column errors, duplicate-key warnings, and structural summaries. No JSON Schema or server upload.',
  },
  references: [
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
    {
      title: 'ECMA-404 — The JSON Data Interchange Syntax',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-404/',
    },
    {
      title: 'RFC 3629 — UTF-8, a transformation format of ISO 10646',
      url: 'https://datatracker.ietf.org/doc/html/rfc3629',
    },
  ],
} satisfies ToolDefinition;
