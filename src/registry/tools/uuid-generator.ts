import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'uuid-generator',
  slug: 'uuid-generator',
  name: 'UUID Generator',
  icon: 'fingerprint',
  shortDescription: 'Generate UUID v4 and v7 identifiers in bulk.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['guid generator', 'uuid v4', 'uuid v7'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: ['random-string-generator', 'password-generator'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
