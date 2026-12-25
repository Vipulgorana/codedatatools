import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'csv-to-markdown',
  slug: 'csv-to-markdown',
  name: 'CSV to Markdown Table',
  icon: 'table_chart',
  shortDescription: 'Paste cells from Excel or CSV and copy a Markdown table.',
  primaryCategory: 'csv-tools',
  secondaryCategories: [],
  aliases: [
    'markdown table',
    'csv to markdown table',
    'excel to markdown',
    'markdown table generator',
    'tsv to markdown',
  ],
  template: 'transform',
  io: { input: ['csv'], output: ['markdown'] },
  relatedToolIds: ['markdown-viewer', 'html-to-markdown', 'excel-to-csv', 'csv-to-json'],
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
  engine: { module: 'csv-to-markdown', worker: 'threshold' },
  seo: {
    title: 'CSV to Markdown Table Converter',
    description:
      'Paste CSV or cells from Excel and get a Markdown table for GitHub, with lined up columns and numbers on the right.',
  },
  references: [
    {
      title: 'GitHub Flavored Markdown: Tables',
      url: 'https://github.github.com/gfm/#tables-extension-',
    },
  ],
} satisfies ToolDefinition;
