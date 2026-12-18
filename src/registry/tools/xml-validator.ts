import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'xml-validator',
  slug: 'xml-validator',
  name: 'XML Validator',
  icon: 'check_circle',
  shortDescription: 'Check XML 1.0 well-formedness and namespaces without DTD or schema fetching.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['xml well-formedness check', 'validate xml'],
  template: 'transform',
  io: { input: ['xml'], output: ['report'] },
  relatedToolIds: ['xml-formatter', 'xml-minifier', 'xml-to-json'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'xml-validate', worker: 'threshold' },
  seo: {
    title: 'XML Validator Online – Check XML Well-Formedness',
    description:
      'Check XML 1.0 well-formedness and Namespaces locally with 1-based line and column diagnostics. No DTD/XSD entity fetching or data upload.',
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
