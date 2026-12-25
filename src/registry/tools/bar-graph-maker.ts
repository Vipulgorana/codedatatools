import type { ToolDefinition } from '../types';

export default {
  id: 'bar-graph-maker',
  slug: 'bar-graph-maker',
  name: 'Bar Graph Maker',
  icon: 'bar_chart',
  shortDescription: 'Compare numbers with upright, sideways, grouped or stacked bars.',
  primaryCategory: 'chart-tools',
  secondaryCategories: [],
  aliases: [
    'bar chart maker',
    'bar graph generator',
    'column chart maker',
    'stacked bar chart',
    'horizontal bar chart',
    'grouped bar chart',
  ],
  template: 'transform',
  io: { input: ['csv', 'json', 'xlsx'], output: ['svg'] },
  relatedToolIds: ['chart-maker', 'pie-chart-maker', 'line-graph-maker'],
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
  engine: { module: 'bar-chart', worker: 'threshold' },
  seo: {
    title: 'Bar Graph Maker – Grouped, Stacked and Sideways Bars',
    description:
      'Make a bar graph from pasted cells, CSV, JSON or an Excel file. Group or stack the columns, sort the bars, show the values and save as PNG or SVG.',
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
