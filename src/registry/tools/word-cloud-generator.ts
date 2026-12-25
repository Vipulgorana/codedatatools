import type { ToolDefinition } from '../types';

export default {
  id: 'word-cloud-generator',
  slug: 'word-cloud-generator',
  name: 'Word Cloud Generator',
  icon: 'cloud',
  shortDescription: 'Turn a text into a picture where frequent words are the largest.',
  primaryCategory: 'chart-tools',
  secondaryCategories: [],
  aliases: [
    'word cloud maker',
    'tag cloud generator',
    'wordcloud',
    'word art from text',
    'text cloud',
  ],
  template: 'transform',
  io: { input: ['text'], output: ['svg'] },
  relatedToolIds: ['word-counter', 'venn-diagram-maker', 'chart-maker'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 1024 * 1024,
    workerThresholdBytes: 32 * 1024,
    timeoutMs: 60000,
  },
  engine: { module: 'word-cloud', worker: 'threshold' },
  seo: {
    title: 'Word Cloud Generator – From Text to PNG or SVG',
    description:
      'Paste a text and get a word cloud. Common words are skipped, single words can be taken out, and the picture is saved as PNG or SVG. No sign-up.',
  },
  references: [
    {
      title: 'Unicode Text Segmentation (UAX #29)',
      url: 'https://www.unicode.org/reports/tr29/',
    },
    {
      title: 'Scalable Vector Graphics (SVG) 2, W3C',
      url: 'https://www.w3.org/TR/SVG2/',
    },
  ],
} satisfies ToolDefinition;
