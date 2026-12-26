import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'excel-splitter',
  slug: 'excel-splitter',
  name: 'Excel Splitter',
  icon: 'splitscreen',
  shortDescription: 'Split an .xlsx workbook by sheet, or a sheet into files of equal rows.',
  primaryCategory: 'csv-tools',
  secondaryCategories: [],
  aliases: ['split excel', 'split excel file', 'split xlsx', 'separate excel sheets into files'],
  template: 'transform',
  io: { input: ['xlsx'], output: ['zip'] },
  relatedToolIds: ['csv-splitter', 'excel-to-csv', 'csv-to-excel', 'excel-to-xml'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 524288,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 60000,
  },
  engine: { module: 'xlsx-split', worker: 'threshold' },
  seo: {
    title: 'Excel Splitter – Split Sheets or Rows',
    description:
      'Split an .xlsx file into one workbook per sheet, or every set number of rows, and download a ZIP. The workbook is not uploaded.',
  },
  references: [
    {
      title: 'ECMA-376, Office Open XML file formats',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-376/',
    },
  ],
} satisfies ToolDefinition;
