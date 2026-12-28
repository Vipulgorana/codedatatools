import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'trim-video',
  slug: 'trim-video',
  name: 'Trim Video',
  icon: 'content_cut',
  shortDescription: 'Keep one part of a video, from a start time to an end time.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['cut video', 'video trimmer', 'video cutter', 'shorten video'],
  template: 'form-convert',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'resize-video',
    'compress-video',
    'audio-cutter',
    'video-to-gif',
    'extract-audio-from-video',
  ],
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
    title: 'Trim Video: Cut a Part Out Online',
    description:
      'Set a start and an end time and save only that part of your video, with its sound. Made in your browser, without upload or watermark.',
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
