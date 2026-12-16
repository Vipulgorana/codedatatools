import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'case-converter',
  slug: 'case-converter',
  name: 'Case Converter',
  icon: 'text_fields',
  shortDescription: 'Convert text between camelCase, snake_case, Title Case and more.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['camelcase converter', 'snake case converter', 'uppercase converter'],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['word-counter', 'text-diff'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
