import type { ToolDefinition } from '../types';

export default {
  id: 'line-graph-maker',
  slug: 'line-graph-maker',
  name: 'Line Graph Maker',
  icon: 'show_chart',
  shortDescription: 'Show how numbers change over time, with real gaps between dates.',
  primaryCategory: 'chart-tools',
  secondaryCategories: [],
  aliases: [
    'line chart maker',
    'line graph generator',
    'time series chart',
    'area chart maker',
    'trend graph',
    'line plot',
  ],
  template: 'transform',
  io: { input: ['csv', 'json', 'xlsx'], output: ['svg'] },
  relatedToolIds: ['chart-maker', 'bar-graph-maker', 'csv-to-json'],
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
  engine: { module: 'line-chart', worker: 'threshold' },
  seo: {
    title: 'Line Graph Maker – Dates, Several Lines, Log Scale',
    description:
      'Make a line graph from CSV, Excel or JSON. Dates get their true distance, missing values stay gaps, and long series keep their peaks. PNG and SVG.',
  },
  references: [
    {
      title: 'Scalable Vector Graphics (SVG) 2, W3C',
      url: 'https://www.w3.org/TR/SVG2/',
    },
    {
      title: 'ISO 8601: Date and time format',
      url: 'https://www.iso.org/iso-8601-date-and-time-format.html',
    },
  ],
} satisfies ToolDefinition;
