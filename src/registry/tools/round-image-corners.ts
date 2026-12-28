import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'round-image-corners',
  slug: 'round-image-corners',
  name: 'Round Image Corners',
  icon: 'rounded_corner',
  shortDescription: 'Give images rounded corners, or cut them to a circle or an oval.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'circle crop',
    'crop image to circle',
    'round image',
    'rounded corners png',
    'circle image cropper',
    'make image round',
    'oval crop',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'png-to-ico',
    'image-resizer',
    'watermark-image',
    'image-converter',
    'add-border-to-image',
    'make-background-transparent',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-shape', worker: 'never' },
  seo: {
    title: 'Round Image Corners – or Crop to a Circle',
    description:
      'Round the corners of a screenshot or cut a photo to a circle or an oval. The outside becomes transparent, white or black. Up to 30 images.',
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
