import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'text-diff',
  slug: 'text-diff',
  name: 'Text Diff',
  icon: 'difference',
  shortDescription: 'Compare two texts line by line.',
  primaryCategory: 'text-tools',
  secondaryCategories: [],
  aliases: ['compare text', 'diff checker'],
  template: 'compare',
  io: { input: ['text'], output: ['report'] },
  relatedToolIds: ['json-diff', 'case-converter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
