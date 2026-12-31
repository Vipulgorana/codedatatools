import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'merge-images',
  slug: 'merge-images',
  name: 'Merge Images',
  icon: 'splitscreen',
  shortDescription: 'Join several pictures into one, below each other, side by side or in a grid.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'combine images',
    'join photos',
    'put two pictures together',
    'image joiner',
    'stitch screenshots',
    'photo grid maker',
    'combine pictures side by side',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['split-image', 'images-to-pdf', 'image-resizer', 'gif-maker', 'collage-maker'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-31',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-join', worker: 'never' },
  seo: {
    title: 'Merge Images – Join Photos Into One Picture',
    description:
      'Stack screenshots, put two photos side by side or make a grid. Line up the edges, add a gap and save one PNG, JPEG or WebP.',
  },
  references: [
    {
      title: 'HTML Standard, Drawing images to the canvas',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-images',
    },
    {
      title: 'MDN, Image file type and format guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types',
    },
  ],
} satisfies ToolDefinition;
