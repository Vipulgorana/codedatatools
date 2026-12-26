import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'xml-to-excel',
  slug: 'xml-to-excel',
  name: 'XML to Excel',
  icon: 'table_chart',
  shortDescription: 'Save the records of an XML file as an .xlsx workbook.',
  primaryCategory: 'xml-tools',
  secondaryCategories: ['csv-tools'],
  aliases: ['xml to xlsx', 'convert xml to excel', 'xml to excel converter', 'open xml in excel'],
  template: 'transform',
  io: { input: ['xml'], output: ['xlsx'] },
  relatedToolIds: ['xml-to-csv', 'excel-to-xml', 'csv-to-excel', 'xml-formatter'],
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
  engine: { module: 'xml-to-xlsx', worker: 'threshold' },
  seo: {
    title: 'XML to Excel Converter – Download .xlsx',
    description:
      'Turn XML records into an Excel sheet in your browser. Numbers and dates are typed, ZIP codes keep their zeros, and the file is not uploaded.',
  },
  references: [
    {
      title: 'W3C Extensible Markup Language (XML) 1.0',
      url: 'https://www.w3.org/TR/xml/',
    },
    {
      title: 'ECMA-376, Office Open XML file formats',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-376/',
    },
  ],
} satisfies ToolDefinition;
