import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-repair',
  slug: 'json-repair',
  name: 'JSON Repair',
  icon: 'tune',
  shortDescription:
    'Fix common JSON mistakes such as trailing commas and single quotes, and see each change.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['fix json', 'repair malformed json'],
  template: 'transform',
  io: { input: ['json', 'text'], output: ['json'] },
  relatedToolIds: ['json-validator', 'json-formatter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-repair', worker: 'threshold' },
  seo: {
    title: 'JSON Repair – Fix Broken JSON Online',
    description:
      'Fix JSON with trailing commas, comments, single quotes, unquoted keys or Python True and None. See each change, and get valid JSON or a clear refusal.',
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
  ],
} satisfies ToolDefinition;
