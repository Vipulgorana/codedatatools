import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'audio-cutter',
  slug: 'audio-cutter',
  name: 'Audio Cutter',
  icon: 'content_cut',
  shortDescription: 'Cut a part out of an audio file and save it as WAV.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['audio trimmer', 'mp3 cutter', 'cut audio online', 'ringtone cutter', 'trim audio'],
  template: 'form-convert',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['video-to-gif', 'gif-maker', 'gif-compressor'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 60000000,
    softBytes: 60000000,
    workerThresholdBytes: 60000000,
    timeoutMs: 5000,
  },
  engine: { module: 'audio-cut', worker: 'never' },
  seo: {
    title: 'Audio Cutter – Trim MP3, WAV and M4A Files',
    description:
      'Open an audio file, set the start and end, listen to the part and download it as a WAV file. The audio stays on your device.',
  },
  references: [{ title: 'W3C Web Audio API', url: 'https://www.w3.org/TR/webaudio/' }],
} satisfies ToolDefinition;
