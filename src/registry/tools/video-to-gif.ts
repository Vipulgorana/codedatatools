import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'video-to-gif',
  slug: 'video-to-gif',
  name: 'Video to GIF',
  icon: 'gif_box',
  shortDescription: 'Turn part of a video into an animated GIF in your browser.',
  primaryCategory: 'image-tools',
  secondaryCategories: ['video-tools'],
  aliases: ['mp4 to gif', 'video to gif converter', 'mov to gif', 'webm to gif', 'gif from video'],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['gif-compressor', 'gif-maker', 'audio-cutter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 500000000,
    softBytes: 500000000,
    workerThresholdBytes: 500000000,
    timeoutMs: 5000,
  },
  engine: { module: 'video-gif', worker: 'never' },
  seo: {
    title: 'Video to GIF – Convert MP4, MOV or WebM Privately',
    description:
      'Choose a video, pick the start, end, size and frame rate, and download an animated GIF. The video stays on your device.',
  },
  references: [
    { title: 'GIF89a specification', url: 'https://www.w3.org/Graphics/GIF/spec-gif89a.txt' },
    {
      title: 'HTML Standard: the video element',
      url: 'https://html.spec.whatwg.org/multipage/media.html#the-video-element',
    },
  ],
} satisfies ToolDefinition;
