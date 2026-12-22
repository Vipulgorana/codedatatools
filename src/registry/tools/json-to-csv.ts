import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-to-csv',
  slug: 'json-to-csv',
  name: 'JSON to CSV',
  icon: 'table_chart',
  shortDescription: 'Convert JSON arrays of objects (or a single object) to RFC 4180 CSV locally.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['convert json to csv', 'json csv converter'],
  template: 'transform',
  io: { input: ['json'], output: ['csv'] },
  relatedToolIds: ['csv-to-json', 'json-to-xml', 'json-to-yaml', 'json-formatter'],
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
  engine: { module: 'json-to-csv', worker: 'threshold' },
  seo: {
    title: 'JSON to CSV Converter – RFC 4180 CSV Online',
    description:
      'Convert JSON arrays or objects to RFC 4180 CSV in your browser. Flattens nested keys, preserves large numbers, quotes delimiters and flags formulas.',
  },
  references: [
    {
      title: 'RFC 4180 — Common Format and MIME Type for Comma-Separated Values (CSV) Files',
      url: 'https://datatracker.ietf.org/doc/html/rfc4180',
    },
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
