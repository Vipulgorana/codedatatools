import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'xml-formatter',
  slug: 'xml-formatter',
  name: 'XML Formatter',
  icon: 'code',
  shortDescription:
    'Indent and format XML locally while preserving text, CDATA, comments and namespaces.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['xml beautifier', 'pretty print xml', 'format xml'],
  template: 'transform',
  io: { input: ['xml'], output: ['xml'] },
  relatedToolIds: ['xml-minifier', 'xml-validator', 'xml-to-json'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'xml-format', worker: 'threshold' },
  seo: {
    title: 'XML Formatter Online – Beautify & Indent XML',
    description:
      'Format and indent XML locally in your browser. Preserves CDATA, namespaces, comments, mixed content and xml:space="preserve" with line/column diagnostics.',
  },
  references: [
    {
      title: 'W3C Extensible Markup Language (XML) 1.0 (Fifth Edition)',
      url: 'https://www.w3.org/TR/xml/',
    },
    {
      title: 'W3C Namespaces in XML 1.0 (Third Edition)',
      url: 'https://www.w3.org/TR/xml-names/',
    },
  ],
} satisfies ToolDefinition;
