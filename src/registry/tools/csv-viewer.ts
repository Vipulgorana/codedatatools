import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'csv-viewer',
  slug: 'csv-viewer',
  name: 'CSV Viewer',
  icon: 'table_chart',
  shortDescription: 'Open a CSV or TSV file as a table that you can sort and filter.',
  primaryCategory: 'csv-tools',
  secondaryCategories: [],
  aliases: ['csv reader', 'open csv file', 'tsv viewer', 'view csv online'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['csv-to-json', 'csv-to-excel', 'csv-to-markdown'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-31',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 5000,
  },
  engine: { module: 'csv-view', worker: 'never' },
  seo: {
    title: 'CSV Viewer – Open, Sort and Filter CSV Files',
    description:
      'Open a CSV or TSV file in your browser as a table, sort a column, filter rows and page through large files. Nothing is uploaded.',
  },
  references: [{ title: 'RFC 4180: CSV files', url: 'https://www.rfc-editor.org/rfc/rfc4180' }],
} satisfies ToolDefinition;
