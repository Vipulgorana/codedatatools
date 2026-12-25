import type { ToolDefinition } from '../types';

export default {
  id: 'pie-chart-maker',
  slug: 'pie-chart-maker',
  name: 'Pie Chart Maker',
  icon: 'pie_chart',
  shortDescription: 'Make a pie or donut chart with percentages from a list of names and numbers.',
  primaryCategory: 'chart-tools',
  secondaryCategories: [],
  aliases: [
    'pie graph maker',
    'donut chart maker',
    'doughnut chart',
    'pie chart generator',
    'percentage chart',
    'circle graph maker',
  ],
  template: 'transform',
  io: { input: ['csv', 'json', 'xlsx'], output: ['svg'] },
  relatedToolIds: ['bar-graph-maker', 'chart-maker', 'line-graph-maker'],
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
  engine: { module: 'pie-chart', worker: 'threshold' },
  seo: {
    title: 'Pie Chart Maker – Pie and Donut Charts With Percent',
    description:
      'Paste names and numbers and get a pie or donut chart. Percentages are calculated for you and add up to 100. Choose colors and save as PNG or SVG.',
  },
  references: [
    {
      title: 'Scalable Vector Graphics (SVG) 2, W3C',
      url: 'https://www.w3.org/TR/SVG2/',
    },
    {
      title: 'Data tables and pie charts, UK Government Analysis Function',
      url: 'https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/',
    },
  ],
} satisfies ToolDefinition;
