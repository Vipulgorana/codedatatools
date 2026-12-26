import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'meme-maker',
  slug: 'meme-maker',
  name: 'Meme Maker',
  icon: 'text_fields',
  shortDescription: 'Put your own text on a picture, as a meme or a caption.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'add text to image',
    'text on photo',
    'caption maker',
    'meme generator',
    'write on a picture',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['watermark-image', 'crop-image', 'image-resizer', 'collage-maker'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-caption', worker: 'never' },
  seo: {
    title: 'Meme Maker: Add Text to an Image',
    description:
      'Write top and bottom text on your own picture, or place a caption anywhere. No watermark, no account, and the picture stays on your device.',
  },
  references: [
    {
      title: 'HTML Standard, Drawing text to the bitmap',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-text-to-the-bitmap',
    },
    {
      title: 'W3C, Portable Network Graphics (PNG) Specification',
      url: 'https://www.w3.org/TR/png-3/',
    },
  ],
} satisfies ToolDefinition;
