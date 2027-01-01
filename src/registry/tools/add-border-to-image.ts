import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'add-border-to-image',
  slug: 'add-border-to-image',
  name: 'Add Border to Image',
  icon: 'fit_screen',
  shortDescription: 'Put a white or colored frame around one image or many.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: ['photo frame', 'white border', 'picture border', 'polaroid frame', 'frame a photo'],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['round-image-corners', 'image-resizer', 'watermark-image', 'collage-maker'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-border', worker: 'never' },
  seo: {
    title: 'Add Border to Image: Photo Frames',
    description:
      'Put a white, black or colored frame around photos and screenshots, or make a photo card with a wide bottom edge. Up to 30 images, not uploaded.',
  },
  references: [
    {
      title: 'HTML Standard, Drawing images to the canvas',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-images',
    },
    {
      title: 'W3C, Portable Network Graphics (PNG) Specification',
      url: 'https://www.w3.org/TR/png-3/',
    },
  ],
} satisfies ToolDefinition;
