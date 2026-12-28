import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'csv-to-excel',
  slug: 'csv-to-excel',
  name: 'CSV to Excel',
  icon: 'table_chart',
  shortDescription: 'Turn a CSV file into an .xlsx workbook that keeps ZIP codes and long IDs.',
  primaryCategory: 'csv-tools',
  secondaryCategories: [],
  aliases: ['csv to xlsx', 'convert csv to excel', 'tsv to excel', 'csv to excel converter'],
  template: 'transform',
  io: { input: ['csv'], output: ['xlsx'] },
  relatedToolIds: ['excel-to-csv', 'csv-to-json', 'json-to-csv', 'csv-splitter', 'json-to-excel'],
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
  engine: { module: 'csv-to-xlsx', worker: 'threshold' },
  seo: {
    title: 'CSV to Excel Converter – Keep Zeros and IDs',
    description:
      'Convert CSV or TSV to .xlsx without losing leading zeros or the last digits of long IDs. Real dates and numbers, a bold header row and filter buttons.',
  },
  references: [
    {
      title: 'ECMA-376, Office Open XML file formats',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-376/',
    },
    {
      title: 'Microsoft, Excel specifications and limits',
      url: 'https://support.microsoft.com/en-us/office/excel-specifications-and-limits-1672b34d-7043-467e-8e27-269d656771c3',
    },
    {
      title: 'RFC 4180, Common Format and MIME Type for Comma-Separated Values (CSV) Files',
      url: 'https://datatracker.ietf.org/doc/html/rfc4180',
    },
  ],
} satisfies ToolDefinition;
