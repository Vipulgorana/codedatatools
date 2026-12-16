import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'sql-formatter',
  slug: 'sql-formatter',
  name: 'SQL Formatter',
  icon: 'database',
  shortDescription: 'Format SQL queries for common dialects.',
  primaryCategory: 'sql-tools',
  secondaryCategories: [],
  aliases: ['sql beautifier', 'pretty print sql'],
  template: 'transform',
  io: { input: ['sql'], output: ['sql'] },
  relatedToolIds: ['sql-minifier'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
