import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'xml-to-json',
  slug: 'xml-to-json',
  name: 'XML to JSON',
  icon: 'data_object',
  shortDescription: 'Convert XML to JSON using documented mapping conventions.',
  primaryCategory: 'xml-tools',
  secondaryCategories: ['json-tools'],
  aliases: ['convert xml to json'],
  template: 'transform',
  io: { input: ['xml'], output: ['json'] },
  relatedToolIds: ['json-to-xml', 'xml-formatter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
