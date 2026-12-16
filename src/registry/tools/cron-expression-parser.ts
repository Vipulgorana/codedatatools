import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'cron-expression-parser',
  slug: 'cron-expression-parser',
  name: 'Cron Expression Parser',
  icon: 'schedule',
  shortDescription: 'Explain cron expressions and list upcoming run times.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['cron explainer', 'crontab parser'],
  template: 'form-convert',
  io: { input: ['cron'], output: ['report'] },
  relatedToolIds: ['unix-timestamp-converter', 'regex-tester'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
