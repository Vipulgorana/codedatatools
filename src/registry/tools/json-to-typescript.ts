import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-to-typescript',
  slug: 'json-to-typescript',
  name: 'JSON to TypeScript',
  icon: 'code',
  shortDescription: 'Generate TypeScript interfaces from a sample of your JSON.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json to ts', 'json to interface', 'json to typescript types'],
  template: 'transform',
  io: { input: ['json'], output: ['typescript'] },
  relatedToolIds: [
    'json-schema-generator',
    'json-formatter',
    'json-validator',
    'json-to-rust',
    'json-to-python',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-to-typescript', worker: 'threshold' },
  seo: {
    title: 'JSON to TypeScript – Interfaces & Types',
    description:
      'Generate TypeScript interfaces or types from a JSON sample. See how optional fields, null, arrays and large IDs are typed, and what to check by hand.',
  },
  references: [
    {
      title: 'TypeScript Handbook, Everyday Types and Interfaces',
      url: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html',
    },
    {
      title: 'RFC 8259, The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
