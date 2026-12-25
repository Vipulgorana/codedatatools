import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'aspect-ratio-calculator',
  slug: 'aspect-ratio-calculator',
  name: 'Aspect Ratio Calculator',
  icon: 'photo_size_select_large',
  shortDescription:
    'Reduce a width and height to a ratio, and find the matching size at a new width.',
  primaryCategory: 'developer-tools',
  secondaryCategories: ['image-tools'],
  aliases: [
    'ratio calculator',
    '16:9 calculator',
    'image ratio',
    'resolution calculator',
    '4:3 calculator',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['image-resizer', 'px-to-rem', 'crop-image'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 65536,
    softBytes: 65536,
    workerThresholdBytes: 65536,
    timeoutMs: 5000,
  },
  engine: { module: 'aspect-ratio', worker: 'never' },
  seo: {
    title: 'Aspect Ratio Calculator – 16:9, 4:3 and More',
    description:
      'Enter a width and height to get the aspect ratio, then give a new width or height to get the other side.',
  },
  references: [
    {
      title: 'W3C: CSS Box Sizing, preferred aspect ratios',
      url: 'https://www.w3.org/TR/css-sizing-4/#aspect-ratio',
    },
  ],
} satisfies ToolDefinition;
