import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'url-encoder',
  slug: 'url-encoder',
  name: 'URL Encoder',
  icon: 'swap_horiz',
  shortDescription: 'Percent-encode text for use in URLs.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['percent encode', 'encode url'],
  template: 'transform',
  io: { input: ['text'], output: ['url-encoded'] },
  relatedToolIds: ['url-decoder', 'base64-encoder'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
