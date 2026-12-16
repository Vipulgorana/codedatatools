import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'css-formatter',
  slug: 'css-formatter',
  name: 'CSS Formatter',
  icon: 'css',
  shortDescription: 'Format CSS stylesheets for readability.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: ['css beautifier'],
  template: 'transform',
  io: { input: ['css'], output: ['css'] },
  relatedToolIds: ['css-minifier'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
