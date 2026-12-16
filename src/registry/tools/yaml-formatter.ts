import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'yaml-formatter',
  slug: 'yaml-formatter',
  name: 'YAML Formatter',
  icon: 'tune',
  shortDescription: 'Format YAML documents consistently.',
  primaryCategory: 'yaml-tools',
  secondaryCategories: [],
  aliases: ['yaml beautifier'],
  template: 'transform',
  io: { input: ['yaml'], output: ['yaml'] },
  relatedToolIds: ['yaml-to-json', 'json-to-yaml'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
