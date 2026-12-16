import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'sql-minifier',
  slug: 'sql-minifier',
  name: 'SQL Minifier',
  icon: 'compress',
  shortDescription: 'Compress SQL to a single line.',
  primaryCategory: 'sql-tools',
  secondaryCategories: [],
  aliases: ['compress sql'],
  template: 'transform',
  io: { input: ['sql'], output: ['sql'] },
  relatedToolIds: ['sql-formatter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
