import type { ToolDefinition } from '../types';

export default {
  id: 'venn-diagram-maker',
  slug: 'venn-diagram-maker',
  name: 'Venn Diagram Maker',
  icon: 'join_inner',
  shortDescription: 'Compare two or three lists and see what they share in overlapping circles.',
  primaryCategory: 'chart-tools',
  secondaryCategories: [],
  aliases: [
    'venn diagram generator',
    'venn chart maker',
    '2 circle venn diagram',
    '3 circle venn diagram',
    'compare two lists',
    'overlapping circles',
  ],
  template: 'generate',
  io: { input: ['text'], output: ['svg'] },
  relatedToolIds: ['word-cloud-generator', 'chart-maker', 'remove-duplicate-lines', 'text-diff'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 1024 * 1024,
    softBytes: 1024 * 1024,
    workerThresholdBytes: 1024 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'venn-diagram', worker: 'never' },
  seo: {
    title: 'Venn Diagram Maker – 2 or 3 Circles From Lists',
    description:
      'Type or paste two or three lists and the shared items move into the overlap. Copy each part as a list, or save the diagram as PNG or SVG.',
  },
  references: [
    {
      title: 'Venn Diagram, Wolfram MathWorld',
      url: 'https://mathworld.wolfram.com/VennDiagram.html',
    },
    {
      title: 'Scalable Vector Graphics (SVG) 2, W3C',
      url: 'https://www.w3.org/TR/SVG2/',
    },
  ],
} satisfies ToolDefinition;
