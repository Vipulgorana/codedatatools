import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'css-minifier',
  slug: 'css-minifier',
  name: 'CSS Minifier',
  icon: 'compress',
  shortDescription: 'Reduce the size of CSS stylesheets.',
  primaryCategory: 'css-tools',
  secondaryCategories: [],
  aliases: ['compress css'],
  template: 'transform',
  io: { input: ['css'], output: ['css'] },
  relatedToolIds: ['css-formatter', 'html-minifier'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
