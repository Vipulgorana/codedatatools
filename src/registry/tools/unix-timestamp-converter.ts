import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'unix-timestamp-converter',
  slug: 'unix-timestamp-converter',
  name: 'Unix Timestamp Converter',
  icon: 'schedule',
  shortDescription:
    'Convert Unix epoch timestamps (seconds or ms) to ISO 8601 UTC, IANA timezones, and relative dates locally.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['epoch converter', 'unix time converter', 'epoch to iso 8601'],
  template: 'form-convert',
  io: { input: ['timestamp'], output: ['text'] },
  relatedToolIds: ['cron-expression-parser', 'uuid-generator'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'unix-timestamp', worker: 'never' },
  seo: {
    title: 'Unix Timestamp Converter – Epoch to ISO 8601 & UTC',
    description:
      'Convert Unix epoch seconds or milliseconds to ISO 8601 UTC, IANA timezones, and relative time locally, or convert dates back with DST-aware formatting.',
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
