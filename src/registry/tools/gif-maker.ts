import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'gif-maker',
  slug: 'gif-maker',
  name: 'GIF Maker',
  icon: 'gif_box',
  shortDescription: 'Turn a series of pictures into an animated GIF with the speed you choose.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'make a gif',
    'gif creator',
    'images to gif',
    'animated gif maker',
    'photos to gif',
    'png to gif',
    'jpg to gif',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'merge-images',
    'image-resizer',
    'image-compressor',
    'image-converter',
    'meme-maker',
    'video-to-gif',
  ],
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
  engine: { module: 'gif-encode', worker: 'never' },
  seo: {
    title: 'GIF Maker – Turn Pictures Into an Animation',
    description:
      'Make an animated GIF from photos or screenshots. Put them in order, set the time per picture and the width, and download. No watermark.',
  },
  references: [
    {
      title: 'W3C, Graphics Interchange Format, version 89a',
      url: 'https://www.w3.org/Graphics/GIF/spec-gif89a.txt',
    },
    {
      title: 'HTML Standard, Drawing images to the canvas',
      url: 'https://html.spec.whatwg.org/multipage/canvas.html#drawing-images',
    },
  ],
} satisfies ToolDefinition;
