import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'yaml-to-json',
  slug: 'yaml-to-json',
  name: 'YAML to JSON',
  icon: 'data_object',
  shortDescription: 'Convert YAML to JSON.',
  primaryCategory: 'yaml-tools',
  secondaryCategories: ['json-tools'],
  aliases: ['convert yaml to json'],
  template: 'transform',
  io: { input: ['yaml'], output: ['json'] },
  relatedToolIds: ['json-to-yaml', 'yaml-formatter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
