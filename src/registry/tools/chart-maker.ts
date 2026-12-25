import type { ToolDefinition } from '../types';

export default {
  id: 'chart-maker',
  slug: 'chart-maker',
  name: 'Chart Maker',
  icon: 'bar_chart',
  shortDescription: 'Turn CSV, Excel or JSON into a bar, line, area, pie or scatter chart.',
  primaryCategory: 'chart-tools',
  secondaryCategories: [],
  aliases: [
    'graph maker',
    'chart generator',
    'graph generator',
    'csv to chart',
    'excel to chart',
    'json to chart',
    'scatter plot maker',
    'plot data online',
  ],
  template: 'transform',
  io: { input: ['csv', 'json', 'xlsx'], output: ['svg'] },
  relatedToolIds: ['bar-graph-maker', 'line-graph-maker', 'pie-chart-maker', 'csv-to-json'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 20 * 1024 * 1024,
    softBytes: 1 * 1024 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 60000,
  },
  engine: { module: 'chart-maker', worker: 'threshold' },
  seo: {
    title: 'Chart Maker – Make a Graph From CSV, Excel or JSON',
    description:
      'Paste cells, CSV or JSON, or drop an Excel file, and get a bar, line, area, pie or scatter chart. Save it as PNG or SVG. Your data is not uploaded.',
  },
  references: [
    {
      title: 'Scalable Vector Graphics (SVG) 2, W3C',
      url: 'https://www.w3.org/TR/SVG2/',
    },
    {
      title: 'RFC 4180 — Common Format and MIME Type for Comma-Separated Values (CSV) Files',
      url: 'https://datatracker.ietf.org/doc/html/rfc4180',
    },
  ],
} satisfies ToolDefinition;
