import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until engine, content, SEO fields and references exist.
export default {
  id: 'xml-validator',
  slug: 'xml-validator',
  name: 'XML Validator',
  icon: 'check_circle',
  shortDescription: 'Check that an XML document is well-formed.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['xml well-formedness check'],
  template: 'transform',
  io: { input: ['xml'], output: ['report'] },
  relatedToolIds: ['xml-formatter', 'xml-to-json'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  references: [],
} satisfies ToolDefinition;
