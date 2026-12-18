import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'xml-minifier',
  slug: 'xml-minifier',
  name: 'XML Minifier',
  icon: 'compress',
  shortDescription:
    'Remove insignificant structural whitespace from XML while preserving text and CDATA.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['compress xml', 'minify xml'],
  template: 'transform',
  io: { input: ['xml'], output: ['xml'] },
  relatedToolIds: ['xml-formatter', 'xml-validator', 'xml-to-json'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'xml-minify', worker: 'threshold' },
  seo: {
    title: 'XML Minifier Online – Compress XML Locally',
    description:
      'Strip non-significant whitespace from XML documents locally in your browser while preserving text content, CDATA, namespaces and xml:space="preserve".',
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
