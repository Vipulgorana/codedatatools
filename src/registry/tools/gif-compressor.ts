import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'gif-compressor',
  slug: 'gif-compressor',
  name: 'GIF Compressor',
  icon: 'compress',
  shortDescription: 'Make an animated GIF smaller with fewer colors, frames or pixels.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: ['compress gif', 'reduce gif size', 'gif optimizer', 'make gif smaller'],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['video-to-gif', 'gif-maker', 'image-compressor'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 30000000,
    softBytes: 30000000,
    workerThresholdBytes: 30000000,
    timeoutMs: 5000,
  },
  engine: { module: 'gif-shrink', worker: 'never' },
  seo: {
    title: 'GIF Compressor – Make a GIF File Smaller',
    description:
      'Shrink an animated GIF by reducing colors, size or frames, see the new size and download it. Nothing is uploaded.',
  },
  references: [
    { title: 'GIF89a specification', url: 'https://www.w3.org/Graphics/GIF/spec-gif89a.txt' },
  ],
} satisfies ToolDefinition;
