import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'xml-minifier',
  slug: 'xml-minifier',
  name: 'XML Minifier',
  icon: 'compress',
  shortDescription: 'Remove insignificant whitespace from XML.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['compress xml'],
  template: 'transform',
  io: { input: ['xml'], output: ['xml'] },
  relatedToolIds: ['xml-formatter', 'xml-validator'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
