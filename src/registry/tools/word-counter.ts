import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'word-counter',
  slug: 'word-counter',
  name: 'Word Counter',
  icon: 'text_fields',
  shortDescription: 'Count words, characters, bytes and lines.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['character counter', 'count words'],
  template: 'stats',
  io: { input: ['text'], output: ['report'] },
  relatedToolIds: ['case-converter', 'text-diff'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
