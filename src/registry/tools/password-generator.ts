import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'password-generator',
  slug: 'password-generator',
  name: 'Password Generator',
  icon: 'password',
  shortDescription: 'Generate random passwords with the Web Crypto API.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['random password'],
  template: 'generate',
  io: { input: [], output: ['text'] },
  relatedToolIds: ['random-string-generator', 'uuid-generator'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
