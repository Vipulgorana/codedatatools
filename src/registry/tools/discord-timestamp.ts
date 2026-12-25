import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'discord-timestamp',
  slug: 'discord-timestamp',
  name: 'Discord Timestamp Generator',
  icon: 'schedule',
  shortDescription: 'Make a time code for Discord that everybody sees in their own time zone.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: [
    'discord time',
    'discord timestamp',
    'discord timezone',
    'discord countdown',
    'unix time discord',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'unix-timestamp-converter',
    'cron-expression-parser',
    'invisible-character',
    'qr-code-generator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 64 * 1024,
    softBytes: 64 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 5000,
  },
  engine: { module: 'discord-timestamp', worker: 'never' },
  seo: {
    title: 'Discord Timestamp Generator',
    description:
      'Pick a date, a time and a zone and copy the Discord code. All nine styles with a preview, from the short date to the countdown.',
  },
  references: [
    {
      title: 'Discord Developer Documentation: Message Formatting',
      url: 'https://discord.com/developers/docs/reference#message-formatting',
    },
  ],
} satisfies ToolDefinition;
