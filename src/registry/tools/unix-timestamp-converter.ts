import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'unix-timestamp-converter',
  slug: 'unix-timestamp-converter',
  name: 'Unix Timestamp Converter',
  icon: 'schedule',
  shortDescription:
    'Epoch converter for turning Unix timestamps into dates, and dates into timestamps, in any listed time zone.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['epoch converter', 'unix time converter', 'epoch to iso 8601'],
  template: 'form-convert',
  io: { input: ['timestamp'], output: ['text'] },
  relatedToolIds: [
    'cron-expression-parser',
    'uuid-generator',
    'time-zone-converter',
    'discord-timestamp',
  ],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'unix-timestamp', worker: 'never' },
  seo: {
    title: 'Epoch Converter – Unix Timestamp Converter',
    description:
      'Epoch converter for Unix timestamps in seconds or milliseconds. Turn one or many into dates, or dates into epoch time, in UTC or a chosen time zone.',
  },
  references: [
    {
      title: 'MDN, Date & JavaScript Epoch Time Range (±8.64e15 ms)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date',
    },
    {
      title: 'POSIX.1-2024, Seconds Since the Epoch',
      url: 'https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap04.html',
    },
  ],
} satisfies ToolDefinition;
