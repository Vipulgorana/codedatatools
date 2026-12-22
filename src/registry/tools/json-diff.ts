import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-diff',
  slug: 'json-diff',
  name: 'JSON Diff',
  icon: 'difference',
  shortDescription:
    'Compare two JSON documents structurally with added, removed and changed paths.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['compare json', 'json compare', 'structural json diff'],
  template: 'compare',
  io: { input: ['json'], output: ['report'] },
  relatedToolIds: ['text-diff', 'json-formatter', 'json-viewer'],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-diff', worker: 'threshold' },
  seo: {
    title: 'JSON Diff – Structural JSON Compare Online',
    description:
      'Compare two JSON documents structurally in your browser. Highlight added, removed, and changed paths with configurable key-order and exact numeric rules.',
  },
  references: [
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
    {
      title: 'RFC 9535 — JSONPath: Query Expressions for JSON',
      url: 'https://datatracker.ietf.org/doc/html/rfc9535',
    },
  ],
} satisfies ToolDefinition;
