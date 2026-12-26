import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'mute-video',
  slug: 'mute-video',
  name: 'Mute Video',
  icon: 'stop_circle',
  shortDescription: 'Make a copy of a video without its sound.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['remove audio from video', 'silent video', 'remove sound from video', 'video mute'],
  template: 'form-convert',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['trim-video', 'compress-video', 'extract-audio-from-video', 'video-to-gif'],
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
    title: 'Mute Video: Remove Sound From a Video',
    description:
      'Open a video and save a silent copy of it, as MP4 or WebM. It is recorded again in your browser and never uploaded. Up to 500 MB.',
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
