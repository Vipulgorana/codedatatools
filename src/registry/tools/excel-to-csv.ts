import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'excel-to-csv',
  slug: 'excel-to-csv',
  name: 'Excel to CSV',
  icon: 'csv',
  shortDescription: 'Save a sheet of an .xlsx workbook as CSV, with dates written as 2025-03-01.',
  primaryCategory: 'csv-tools',
  secondaryCategories: [],
  aliases: ['xlsx to csv', 'convert excel to csv', 'xlsx to tsv', 'excel to csv converter'],
  template: 'transform',
  io: { input: ['xlsx'], output: ['csv'] },
  relatedToolIds: ['csv-to-excel', 'csv-to-json', 'json-to-csv', 'excel-splitter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 60000,
  },
  engine: { module: 'xlsx-to-csv', worker: 'threshold' },
  seo: {
    title: 'Excel to CSV Converter – Any Sheet to UTF-8 CSV',
    description:
      'Convert .xlsx to CSV without Excel. Choose the sheet and the separator, get dates as 2025-03-01 and UTF-8 text. The workbook is not uploaded.',
  },
  references: [
    {
      title: 'ECMA-376, Office Open XML file formats',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-376/',
    },
    {
      title: 'RFC 4180, Common Format and MIME Type for Comma-Separated Values (CSV) Files',
      url: 'https://datatracker.ietf.org/doc/html/rfc4180',
    },
  ],
} satisfies ToolDefinition;
