import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'split-image',
  slug: 'split-image',
  name: 'Split Image',
  icon: 'grid_on',
  shortDescription: 'Cut one picture into columns and rows, for carousels, grids or large prints.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'image splitter',
    'cut image into pieces',
    'instagram grid maker',
    'split photo into 3',
    'tile image',
    'divide image',
    'image slicer',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['merge-images', 'image-resizer', 'image-compressor', 'round-image-corners'],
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
  engine: { module: 'image-split', worker: 'never' },
  seo: {
    title: 'Split Image – Cut a Picture Into a Grid',
    description:
      'Cut a photo into 3 parts for a carousel, 9 squares for a grid or tiles for a large print. Download all pieces in one ZIP file.',
  },
  references: [
    {
      title: 'HTML Standard — Drawing images to the canvas',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-images',
    },
    {
      title: 'MDN — Image file type and format guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types',
    },
  ],
} satisfies ToolDefinition;
