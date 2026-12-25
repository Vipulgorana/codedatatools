import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'age-calculator',
  slug: 'age-calculator',
  name: 'Age Calculator',
  icon: 'calendar_today',
  shortDescription:
    'Find an exact age in years, months and days, and the date of the next birthday.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'how old am i',
    'date of birth calculator',
    'birthday calculator',
    'age in days',
    'chronological age',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['date-calculator', 'unix-timestamp-converter', 'time-zone-converter'],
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
  engine: { module: 'age-calculator', worker: 'never' },
  seo: {
    title: 'Age Calculator – Years, Months and Days',
    description:
      'Enter a date of birth to get the age in years, months and days, the total number of weeks and days, and the next birthday.',
  },
  references: [
    {
      title: 'RFC 3339: Date and Time on the Internet',
      url: 'https://www.rfc-editor.org/rfc/rfc3339',
    },
  ],
} satisfies ToolDefinition;
