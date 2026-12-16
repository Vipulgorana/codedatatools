import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'html-entity-decoder',
  slug: 'html-entity-decoder',
  name: 'HTML Entity Decoder',
  icon: 'html',
  shortDescription: 'Convert HTML entities back to characters.',
  primaryCategory: 'html-tools',
  secondaryCategories: [],
  aliases: ['html unescape'],
  template: 'transform',
  io: { input: ['html'], output: ['text'] },
  relatedToolIds: ['html-entity-encoder', 'url-decoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
