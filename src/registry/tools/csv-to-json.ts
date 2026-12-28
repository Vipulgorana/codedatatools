import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until the founder reviews content and approves publication.
export default {
  id: 'csv-to-json',
  slug: 'csv-to-json',
  name: 'CSV to JSON',
  icon: 'data_object',
  shortDescription: 'Turn CSV or TSV rows into JSON without damaging IDs or ZIP codes.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['csv-tools'],
  aliases: ['convert csv to json', 'csv json converter', 'tsv to json'],
  template: 'transform',
  io: { input: ['csv'], output: ['json'] },
  relatedToolIds: ['json-to-csv', 'json-formatter', 'json-validator', 'csv-viewer'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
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
      'Convert CSV, TSV or semicolon files to a JSON array. ZIP codes, long IDs and trailing zeros survive, and uneven rows are reported instead of dropped.',
  },
  references: [
    {
      title: 'RFC 4180, Common Format and MIME Type for Comma-Separated Values (CSV) Files',
      url: 'https://datatracker.ietf.org/doc/html/rfc4180',
    },
    {
      title: 'RFC 8259, The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
