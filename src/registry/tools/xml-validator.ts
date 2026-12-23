import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'xml-validator',
  slug: 'xml-validator',
  name: 'XML Validator',
  icon: 'check_circle',
  shortDescription: 'Find the first syntax error in an XML document, with line and column.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['xml well-formedness check', 'validate xml'],
  template: 'transform',
  io: { input: ['xml'], output: ['report'] },
  relatedToolIds: ['xml-formatter', 'xml-viewer', 'xml-minifier', 'xml-to-json'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'xml-validate', worker: 'threshold' },
  seo: {
    title: 'XML Validator – Check XML Well-Formedness',
    description:
      'Find out why an XML file does not parse. Get the line and column of the first error, such as a bare ampersand, an unclosed tag or a second root.',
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
