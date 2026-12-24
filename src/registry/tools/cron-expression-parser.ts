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
    'quartz cron',
  ],
  template: 'form-convert',
  io: { input: ['cron'], output: ['report'] },
  relatedToolIds: ['unix-timestamp-converter', 'regex-tester'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 10000,
  },
  engine: { module: 'cron', worker: 'never' },
  seo: {
    title: 'Cron Expression Parser and Generator',
    description:
      'Build a cron schedule from a form or paste a cron or Quartz expression, read it in words and list the next run times in your time zone.',
  },
  references: [
    {
      title: 'Quartz Scheduler — Cron Trigger Tutorial',
      url: 'https://www.quartz-scheduler.org/documentation/quartz-2.3.0/tutorials/crontrigger.html',
    },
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
