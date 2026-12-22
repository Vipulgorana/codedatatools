import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until the founder reviews content and approves publication.
export default {
  id: 'csv-to-json',
  slug: 'csv-to-json',
  name: 'CSV to JSON',
  icon: 'data_object',
  shortDescription:
    'Convert CSV or TSV rows to a JSON array without damaging IDs or large numbers.',
  primaryCategory: 'json-tools',
  secondaryCategories: [],
  aliases: ['convert csv to json', 'csv json converter', 'tsv to json'],
  template: 'transform',
  io: { input: ['csv'], output: ['json'] },
  relatedToolIds: ['json-to-csv', 'json-formatter', 'json-validator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'csv-to-json', worker: 'threshold' },
  seo: {
    title: 'CSV to JSON Converter – Convert CSV Online',
    description:
      'Convert CSV or TSV to a JSON array in your browser. Detects the delimiter, reads quoted fields, and keeps leading zeros and long IDs exactly as written.',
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
