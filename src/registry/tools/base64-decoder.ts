import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'base64-decoder',
  slug: 'base64-decoder',
  name: 'Base64 Decoder',
  icon: 'swap_horiz',
  shortDescription: 'Decode Base64 to text or a downloadable file.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['decode base64', 'base64 to text'],
  template: 'transform',
  io: { input: ['base64'], output: ['text', 'binary'] },
  relatedToolIds: ['base64-encoder', 'jwt-decoder'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
