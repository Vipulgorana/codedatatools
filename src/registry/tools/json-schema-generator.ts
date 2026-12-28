import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Decision: ADR-060.
export default {
  id: 'json-schema-generator',
  slug: 'json-schema-generator',
  name: 'JSON Schema Generator',
  icon: 'schema',
  shortDescription: 'Turn a sample of your JSON into a first draft of its JSON Schema.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json to json schema', 'json to schema', 'generate json schema from json'],
  template: 'transform',
  io: { input: ['json'], output: ['json'] },
  relatedToolIds: [
    'json-schema-validator',
    'json-to-typescript',
    'json-formatter',
    'json-validator',
    'json-to-python',
  ],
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
  engine: { module: 'json-schema-generate', worker: 'threshold' },
  seo: {
    title: 'JSON Schema Generator – Create a Schema from JSON',
    description:
      'Generate a JSON Schema (2020-12 or draft 7) from sample JSON. Merges several samples, finds required names and formats, and marks what needs a check.',
  },
  references: [
    {
      title: 'Understanding JSON Schema, reference by keyword',
      url: 'https://json-schema.org/understanding-json-schema/reference',
    },
    {
      title: 'JSON Schema 2020-12, Validation keywords and formats',
      url: 'https://json-schema.org/draft/2020-12/json-schema-validation',
    },
  ],
} satisfies ToolDefinition;
