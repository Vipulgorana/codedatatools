import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'xml-formatter',
  slug: 'xml-formatter',
  name: 'XML Formatter',
  icon: 'code',
  shortDescription: 'Indent XML so the element tree is easy to read.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['xml beautifier', 'pretty print xml', 'format xml'],
  template: 'transform',
  io: { input: ['xml'], output: ['xml'] },
  relatedToolIds: ['xml-minifier', 'xml-validator', 'xml-viewer', 'xml-to-json', 'svg-viewer'],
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
  engine: { module: 'xml-format', worker: 'threshold' },
  seo: {
    title: 'XML Formatter Online – Beautify & Indent XML',
    description:
      'Indent XML with 2 spaces, 4 spaces or tabs to read a feed, SOAP message or config file. Text, CDATA and comments are kept, and errors show a line.',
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
