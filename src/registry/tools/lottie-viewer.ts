import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'lottie-viewer',
  slug: 'lottie-viewer',
  name: 'Lottie Viewer',
  icon: 'animation',
  shortDescription: 'Play a Lottie JSON animation, step through it and save a frame as PNG.',
  primaryCategory: 'image-tools',
  secondaryCategories: ['json-tools'],
  aliases: [
    'lottie player',
    'lottie preview',
    'play json file',
    'json animation viewer',
    'json animation player',
    'lottie to png',
    'bodymovin player',
  ],
  template: 'form-convert',
  io: { input: ['json'], output: ['binary'] },
  relatedToolIds: ['json-viewer', 'json-formatter', 'svg-viewer', 'gif-maker'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-26',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 10 * 1024 * 1024,
    workerThresholdBytes: 10 * 1024 * 1024,
    timeoutMs: 5000,
  },
  engine: { module: 'lottie-read', worker: 'never' },
  seo: {
    title: 'Lottie Viewer – Play Lottie JSON Files Online',
    description:
      'Open a Lottie JSON file and it plays at once. Change speed and background, step through frames and save one as PNG. Your file is not uploaded.',
  },
  references: [
    {
      title: 'Lottie Animation Format specification',
      url: 'https://lottie.github.io/lottie-spec/',
    },
    { title: 'lottie-web, the player used here', url: 'https://github.com/airbnb/lottie-web' },
  ],
} satisfies ToolDefinition;
