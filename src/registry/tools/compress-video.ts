import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'compress-video',
  slug: 'compress-video',
  name: 'Compress Video',
  icon: 'compress',
  shortDescription: 'Get a video under a size you choose.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['video compressor', 'reduce video size', 'make video smaller', 'shrink video'],
  template: 'form-convert',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['resize-video', 'trim-video', 'mute-video', 'gif-compressor', 'zip-maker'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 500_000_000,
    softBytes: 500_000_000,
    workerThresholdBytes: 500_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'video-edit', worker: 'never' },
  seo: {
    title: 'Compress Video to a Smaller Size',
    description:
      'Type the size you want in MB and get a smaller copy of your video, for email or an upload form. The video stays on your device.',
  },
  references: [
    {
      title: 'W3C, MediaStream Recording',
      url: 'https://www.w3.org/TR/mediastream-recording/',
    },
    {
      title: 'W3C, Media Capture from DOM Elements',
      url: 'https://www.w3.org/TR/mediacapture-fromelement/',
    },
  ],
} satisfies ToolDefinition;
