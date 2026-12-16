import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'html-entity-encoder',
  slug: 'html-entity-encoder',
  name: 'HTML Entity Encoder',
  icon: 'html',
  shortDescription: 'Escape characters as HTML entities.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html escape'],
  template: 'transform',
  io: { input: ['text'], output: ['html'] },
  relatedToolIds: ['html-entity-decoder', 'url-encoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
