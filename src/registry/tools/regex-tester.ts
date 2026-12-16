import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'regex-tester',
  slug: 'regex-tester',
  name: 'Regex Tester',
  icon: 'regular_expression',
  shortDescription: 'Test JavaScript regular expressions with live matches.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['regular expression tester', 'regexp tester'],
  template: 'regex',
  io: { input: ['regex', 'text'], output: ['report'] },
  relatedToolIds: ['text-diff', 'cron-expression-parser'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
