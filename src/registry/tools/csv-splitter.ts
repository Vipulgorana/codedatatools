import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'csv-splitter',
  slug: 'csv-splitter',
  name: 'CSV Splitter',
  icon: 'splitscreen',
  shortDescription: 'Cut a large CSV file into smaller ones with a set number of rows.',
  primaryCategory: 'csv-tools',
  secondaryCategories: [],
  aliases: ['split csv', 'split csv file', 'csv file splitter', 'cut csv into parts'],
  template: 'transform',
  io: { input: ['csv'], output: ['zip'] },
  relatedToolIds: ['excel-splitter', 'csv-viewer', 'csv-to-excel', 'csv-to-json'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 20 * 1024 * 1024,
    softBytes: 524288,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 60000,
  },
  engine: { module: 'csv-split', worker: 'threshold' },
  seo: {
    title: 'CSV Splitter – Split Large CSV Files',
    description:
      'Split a CSV into files with the number of rows you choose, each with the header row, as a ZIP. Quoted line breaks stay whole. No upload.',
  },
  references: [
    {
      title: 'RFC 4180, Common Format and MIME Type for Comma-Separated Values (CSV) Files',
      url: 'https://datatracker.ietf.org/doc/html/rfc4180',
    },
  ],
} satisfies ToolDefinition;
