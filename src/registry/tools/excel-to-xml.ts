import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'excel-to-xml',
  slug: 'excel-to-xml',
  name: 'Excel to XML',
  icon: 'code',
  shortDescription: 'Turn a sheet of an .xlsx workbook into XML, one element per row.',
  primaryCategory: 'csv-tools',
  secondaryCategories: ['xml-tools'],
  aliases: ['xlsx to xml', 'convert excel to xml', 'excel to xml converter', 'spreadsheet to xml'],
  template: 'transform',
  io: { input: ['xlsx'], output: ['xml'] },
  relatedToolIds: ['excel-to-csv', 'xml-to-excel', 'xml-formatter', 'csv-to-json'],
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
  engine: { module: 'xlsx-to-xml', worker: 'threshold' },
  seo: {
    title: 'Excel to XML Converter – One Element per Row',
    description:
      'Convert .xlsx to XML without Excel. The header row names the elements, you choose the outer and row names, and the workbook stays on your device.',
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
