import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'make-background-transparent',
  slug: 'make-background-transparent',
  name: 'Transparent Background Maker',
  icon: 'ink_eraser',
  shortDescription: 'Make a white or other plain background see-through.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'white background eraser',
    'transparent png',
    'make white transparent',
    'green screen to transparent',
    'logo transparent background',
    'signature transparent',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['round-image-corners', 'crop-image', 'signature-maker', 'png-to-ico'],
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
  engine: { module: 'image-key', worker: 'never' },
  seo: {
    title: 'Transparent Background Maker for Images',
    description:
      'Turn a white or other one-color background see-through and save a PNG. For logos, signatures, icons and green screen shots. Nothing is uploaded.',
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
