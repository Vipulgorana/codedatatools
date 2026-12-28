import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'collage-maker',
  slug: 'collage-maker',
  name: 'Collage Maker',
  icon: 'splitscreen',
  shortDescription: 'Arrange photos in a square, portrait, story or wide collage.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: ['photo collage maker', 'make a collage', 'photo grid', 'combine photos collage'],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['merge-images', 'crop-image', 'image-compressor', 'add-border-to-image'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50000000,
    softBytes: 50000000,
    workerThresholdBytes: 50000000,
    timeoutMs: 5000,
  },
  engine: { module: 'collage', worker: 'never' },
  seo: {
    title: 'Collage Maker – Free Photo Collage With No Upload',
    description:
      'Put 2 to 30 photos in a collage with your choice of shape, columns and border, and save it as JPG or PNG without a watermark.',
  },
  references: [
    { title: 'HTML Standard: Canvas', url: 'https://html.spec.whatwg.org/multipage/canvas.html' },
  ],
} satisfies ToolDefinition;
