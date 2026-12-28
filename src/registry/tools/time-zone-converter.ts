import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'time-zone-converter',
  slug: 'time-zone-converter',
  name: 'Time Zone Converter',
  icon: 'schedule',
  shortDescription: 'Show a date and time from one city in other time zones, with daylight saving.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'time converter',
    'timezone converter',
    'ist to est',
    'utc converter',
    'meeting time planner',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'unix-timestamp-converter',
    'discord-timestamp',
    'date-calculator',
    'age-calculator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 65536,
    softBytes: 65536,
    workerThresholdBytes: 65536,
    timeoutMs: 5000,
  },
  engine: { module: 'time-zone', worker: 'never' },
  seo: {
    title: 'Time Zone Converter – With Daylight Saving',
    description:
      'Pick a date, time and time zone and see the same moment in other cities and in UTC, with each offset shown.',
  },
  references: [
    { title: 'IANA Time Zone Database', url: 'https://www.iana.org/time-zones' },
    {
      title: 'MDN: Intl.DateTimeFormat',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat',
    },
  ],
} satisfies ToolDefinition;
