import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'random-string-generator',
  slug: 'random-string-generator',
  name: 'Random String Generator',
  icon: 'shuffle',
  shortDescription: 'Generate random strings from a chosen character set.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random text generator'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: ['password-generator', 'uuid-generator'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
