import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'json-to-excel',
  slug: 'json-to-excel',
  name: 'JSON to Excel',
  icon: 'table_chart',
  shortDescription: 'Turn a JSON list into an .xlsx file with one row for each entry.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['csv-tools'],
  aliases: ['json to xlsx', 'json to excel', 'convert json to spreadsheet', 'json to xls'],
  template: 'transform',
  io: { input: ['json'], output: ['binary'] },
  relatedToolIds: ['json-to-csv', 'csv-to-excel', 'excel-to-csv', 'json-formatter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'json-to-xlsx', worker: 'threshold' },
  seo: {
    title: 'JSON to Excel Converter – JSON to XLSX',
    description:
      'Convert a JSON list to an Excel file in your browser. Nested objects become columns, dates can be sorted and IDs keep their zeros.',
  },
  references: [
    { title: 'RFC 8259: JSON', url: 'https://www.rfc-editor.org/rfc/rfc8259' },
    {
      title: 'ECMA-376: Office Open XML',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-376/',
    },
  ],
} satisfies ToolDefinition;
