import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'cron-expression-parser',
  slug: 'cron-expression-parser',
  name: 'Cron Expression Parser',
  icon: 'schedule',
  shortDescription: 'Read a cron expression in words and see when it runs next.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['cron explainer', 'crontab parser', 'cron schedule calculator'],
  template: 'form-convert',
  io: { input: ['cron'], output: ['report'] },
  relatedToolIds: ['unix-timestamp-converter', 'regex-tester'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'cron-parse', worker: 'never' },
  seo: {
    title: 'Cron Expression Parser – Explain Crontab',
    description:
      'Turn a five-field cron expression into words and list its next run times in the time zone you choose, including daylight saving changes.',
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
