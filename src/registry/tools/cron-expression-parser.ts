import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'cron-expression-parser',
  slug: 'cron-expression-parser',
  name: 'Cron Expression Parser',
  icon: 'schedule',
  shortDescription:
    'Explain 5-field POSIX cron schedules in plain English and calculate DST-aware upcoming run times locally.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['cron explainer', 'crontab parser', 'cron schedule calculator'],
  template: 'form-convert',
  io: { input: ['cron'], output: ['report'] },
  relatedToolIds: ['unix-timestamp-converter', 'regex-tester'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'cron-parse', worker: 'never' },
  seo: {
    title: 'Cron Expression Parser – 5-Field POSIX Explainer & Runs',
    description:
      'Explain 5-field POSIX cron schedules in plain English, inspect every field, and compute DST-aware next execution times locally in any IANA timezone.',
  },
  references: [
    {
      title: 'POSIX.1-2024 — crontab File Format',
      url: 'https://pubs.opengroup.org/onlinepubs/9799919799/utilities/crontab.html',
    },
    {
      title: 'MDN — Intl.DateTimeFormat',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat',
    },
  ],
} satisfies ToolDefinition;
