import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'extract-audio-from-video',
  slug: 'extract-audio-from-video',
  name: 'Extract Audio from Video',
  icon: 'volume_up',
  shortDescription: 'Save the sound of a video as a WAV file.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['video to wav', 'video to audio', 'mp4 to wav', 'get sound from video', 'rip audio'],
  template: 'form-convert',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['audio-cutter', 'mute-video', 'trim-video', 'video-to-gif'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 300_000_000,
    softBytes: 300_000_000,
    workerThresholdBytes: 300_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'audio-extract', worker: 'never' },
  seo: {
    title: 'Extract Audio from Video to WAV',
    description:
      'Get the sound out of an MP4, MOV or WebM video and save it as a WAV file. Read on your own device, so the video is not uploaded.',
  },
  references: [
    {
      title: 'W3C Web Audio API',
      url: 'https://www.w3.org/TR/webaudio/',
    },
  ],
} satisfies ToolDefinition;
