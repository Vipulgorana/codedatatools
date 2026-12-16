import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'base64-encoder',
  slug: 'base64-encoder',
  name: 'Base64 Encoder',
  icon: 'swap_horiz',
  shortDescription: 'Encode UTF-8 text or files as Base64.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['encode base64', 'text to base64'],
  template: 'transform',
  io: { input: ['text', 'binary'], output: ['base64'] },
  relatedToolIds: ['base64-decoder', 'url-encoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
