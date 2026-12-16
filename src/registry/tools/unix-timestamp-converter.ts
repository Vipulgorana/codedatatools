import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'unix-timestamp-converter',
  slug: 'unix-timestamp-converter',
  name: 'Unix Timestamp Converter',
  icon: 'schedule',
  shortDescription: 'Convert Unix timestamps to ISO 8601 dates and back.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['epoch converter', 'unix time converter'],
  template: 'form-convert',
  io: { input: ['timestamp'], output: ['text'] },
  relatedToolIds: ['cron-expression-parser', 'uuid-generator'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
