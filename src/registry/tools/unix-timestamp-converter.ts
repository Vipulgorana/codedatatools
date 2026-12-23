import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'unix-timestamp-converter',
  slug: 'unix-timestamp-converter',
  name: 'Unix Timestamp Converter',
  icon: 'schedule',
  shortDescription: 'Convert between Unix timestamps and dates in any listed time zone.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['epoch converter', 'unix time converter', 'epoch to iso 8601'],
  template: 'form-convert',
  io: { input: ['timestamp'], output: ['text'] },
  relatedToolIds: ['cron-expression-parser', 'uuid-generator'],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'unix-timestamp', worker: 'never' },
  seo: {
    title: 'Unix Timestamp Converter – Epoch to Date',
    description:
      'Convert Unix timestamps in seconds, milliseconds or microseconds to dates, or dates to timestamps, one or many at a time, in UTC or a chosen time zone.',
  },
  references: [
    {
      title: 'MDN — Date & JavaScript Epoch Time Range (±8.64e15 ms)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date',
    },
    {
      title: 'POSIX.1-2024 — Seconds Since the Epoch',
      url: 'https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap04.html',
    },
  ],
} satisfies ToolDefinition;
