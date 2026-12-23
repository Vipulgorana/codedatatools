import type { ToolDefinition } from '../types';

// ADR-056.
export default {
  id: 'json-schema-validator',
  slug: 'json-schema-validator',
  name: 'JSON Schema Validator',
  icon: 'check_circle',
  shortDescription: 'Check JSON against a JSON Schema and find each value that breaks a rule.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json schema checker', 'validate json against schema', 'json schema tester'],
  template: 'compare',
  inputNames: { left: 'Schema', right: 'JSON' },
  io: { input: ['json'], output: ['report'] },
  relatedToolIds: [
    'json-schema-generator',
    'json-validator',
    'json-formatter',
    'json-to-typescript',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 1024 * 1024,
    // A pattern or a branching schema can take very long, so every run can be stopped.
    workerThresholdBytes: 0,
    timeoutMs: 15_000,
  },
  engine: { module: 'json-schema-validate', worker: 'always' },
  seo: {
    title: 'JSON Schema Validator – Check JSON Online',
    description:
      'Validate JSON against a JSON Schema, draft 4 to 2020-12. See every error with its path, line and the rule behind it. Nothing you paste is uploaded.',
  },
  references: [
    {
      title: 'JSON Schema 2020-12 — Core',
      url: 'https://json-schema.org/draft/2020-12/json-schema-core',
    },
    {
      title: 'JSON Schema 2020-12 — Validation',
      url: 'https://json-schema.org/draft/2020-12/json-schema-validation',
    },
    {
      title: 'JSON Schema — Specification and earlier drafts',
      url: 'https://json-schema.org/specification',
    },
  ],
} satisfies ToolDefinition;
