import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'resize-video',
  slug: 'resize-video',
  name: 'Resize Video',
  icon: 'photo_size_select_large',
  shortDescription: 'Make the picture of a video smaller, keeping its shape.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['change video resolution', 'downscale video', '1080p to 720p', 'video resizer'],
  template: 'form-convert',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['compress-video', 'trim-video', 'mute-video', 'image-resizer'],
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
    title: 'Resize Video to 720p, 480p or Smaller',
    description:
      'Change the width of a video to 1280, 854, 640 or 426 pixels and keep its shape and sound. Done on your device, with no watermark.',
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
