import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'xml-viewer',
  slug: 'xml-viewer',
  name: 'XML Viewer',
  icon: 'account_tree',
  shortDescription: 'Open XML as a tree, filter it and copy the XPath of any node.',
  primaryCategory: 'xml-tools',
  secondaryCategories: [],
  aliases: ['xml viewer online', 'xml tree viewer', 'open xml file', 'xml reader', 'xpath finder'],
  template: 'tree',
  io: { input: ['xml'], output: ['report'] },
  relatedToolIds: ['xml-formatter', 'xml-validator', 'xml-to-json', 'json-viewer'],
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
  engine: { module: 'xml-viewer', worker: 'threshold' },
  seo: {
    title: 'XML Viewer Online – Open XML Files as a Tree',
    description:
      'Open an XML file as a tree you can expand and filter. Select an element or attribute to copy its XPath, its value or its XML. Runs in your browser.',
  },
  references: [
    {
      title: 'W3C Extensible Markup Language (XML) 1.0 (Fifth Edition)',
      url: 'https://www.w3.org/TR/xml/',
    },
    {
      title: 'W3C XML Path Language (XPath) Version 1.0',
      url: 'https://www.w3.org/TR/1999/REC-xpath-19991116/',
    },
    {
      title: 'W3C Namespaces in XML 1.0 (Third Edition)',
      url: 'https://www.w3.org/TR/xml-names/',
    },
  ],
} satisfies ToolDefinition;
