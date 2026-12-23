import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'cron-expression-parser',
  slug: 'cron-expression-parser',
  name: 'Cron Expression Parser',
  icon: 'schedule',
  shortDescription:
    'Read a cron expression in words, build a new schedule and see when it runs next.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'cron explainer',
    'crontab parser',
    'cron schedule calculator',
    'cron builder',
    'crontab generator',
  ],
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
    title: 'Cron Expression Parser and Schedule Builder',
    description:
      'Build a cron schedule from a form or paste an expression, read it in words and list the next run times in the time zone you choose.',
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
