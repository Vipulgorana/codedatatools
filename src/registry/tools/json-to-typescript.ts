import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-to-typescript',
  slug: 'json-to-typescript',
  name: 'JSON to TypeScript',
  icon: 'code',
  shortDescription: 'Generate TypeScript interfaces or type aliases from sample JSON locally.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['json to ts', 'json to interface', 'json to typescript types'],
  template: 'transform',
  io: { input: ['json'], output: ['typescript'] },
  relatedToolIds: ['json-formatter', 'json-validator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-16',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-to-typescript', worker: 'threshold' },
  seo: {
    title: 'JSON to TypeScript – Interfaces & Type Alias',
    description:
      'Generate TypeScript interfaces and type aliases from JSON locally. Infers nested shapes, unions, optional fields, quoted keys and readonly modifiers.',
  },
  references: [
    {
      title: 'TypeScript Handbook — Everyday Types and Interfaces',
      url: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html',
    },
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
