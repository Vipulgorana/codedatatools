import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'xml-to-csv',
  slug: 'xml-to-csv',
  name: 'XML to CSV',
  icon: 'csv',
  shortDescription: 'Turn the repeating elements of an XML file into CSV rows.',
  primaryCategory: 'xml-tools',
  secondaryCategories: ['csv-tools'],
  aliases: ['xml to csv converter', 'convert xml to csv', 'xml to table', 'xml2csv'],
  template: 'transform',
  io: { input: ['xml'], output: ['csv'] },
  relatedToolIds: ['xml-to-excel', 'xml-to-json', 'csv-to-json', 'xml-formatter'],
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
  engine: { module: 'xml-to-csv', worker: 'threshold' },
  seo: {
    title: 'XML to CSV Converter – Elements to Rows',
    description:
      'Convert XML to CSV in your browser. The repeating element becomes the rows, attributes and nested elements become columns. No upload.',
  },
  references: [
    {
      title: 'W3C Extensible Markup Language (XML) 1.0',
      url: 'https://www.w3.org/TR/xml/',
    },
    {
      title: 'RFC 4180, Common Format and MIME Type for Comma-Separated Values (CSV) Files',
      url: 'https://datatracker.ietf.org/doc/html/rfc4180',
    },
  ],
} satisfies ToolDefinition;
