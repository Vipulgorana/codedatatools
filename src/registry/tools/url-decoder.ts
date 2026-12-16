import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'url-decoder',
  slug: 'url-decoder',
  name: 'URL Decoder',
  icon: 'swap_horiz',
  shortDescription: 'Decode percent-encoded URL text.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['percent decode', 'decode url'],
  template: 'transform',
  io: { input: ['url-encoded'], output: ['text'] },
  relatedToolIds: ['url-encoder', 'base64-decoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
