import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'html-formatter',
  slug: 'html-formatter',
  name: 'HTML Formatter',
  icon: 'html',
  shortDescription: 'Format HTML markup for readability.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html beautifier'],
  template: 'transform',
  io: { input: ['html'], output: ['html'] },
  relatedToolIds: ['html-minifier', 'html-entity-encoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
