import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'xml-formatter',
  slug: 'xml-formatter',
  name: 'XML Formatter',
  icon: 'code',
  shortDescription: 'Indent XML documents for readability.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['xml beautifier', 'pretty print xml'],
  template: 'transform',
  io: { input: ['xml'], output: ['xml'] },
  relatedToolIds: ['xml-minifier', 'xml-validator', 'xml-to-json'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
