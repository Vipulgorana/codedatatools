import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'date-calculator',
  slug: 'date-calculator',
  name: 'Date Calculator',
  icon: 'calendar_today',
  shortDescription: 'Count the days between two dates, or add and subtract days, weeks and months.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'days between dates',
    'date difference',
    'add days to date',
    'days until',
    'working days calculator',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['age-calculator', 'unix-timestamp-converter', 'time-zone-converter'],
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
  engine: { module: 'date-calculator', worker: 'never' },
  seo: {
    title: 'Date Calculator – Days Between Two Dates',
    description:
      'Count days, weeks and weekdays between two dates, or add and subtract days, weeks, months and years from a date.',
  },
  references: [
    {
      title: 'RFC 3339: Date and Time on the Internet',
      url: 'https://www.rfc-editor.org/rfc/rfc3339',
    },
  ],
} satisfies ToolDefinition;
