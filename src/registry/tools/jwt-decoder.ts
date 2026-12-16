import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'jwt-decoder',
  slug: 'jwt-decoder',
  name: 'JWT Decoder',
  icon: 'key',
  shortDescription: 'Inspect JSON Web Token headers and claims without verifying the signature.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['decode jwt', 'jwt parser'],
  template: 'transform',
  io: { input: ['jwt'], output: ['json'] },
  relatedToolIds: ['base64-decoder', 'json-formatter'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
