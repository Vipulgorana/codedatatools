import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'xml-to-json',
  slug: 'xml-to-json',
  name: 'XML to JSON',
  icon: 'data_object',
  shortDescription: 'Turn XML into JSON, with control over attributes and arrays.',
  primaryCategory: 'xml-tools',
  secondaryCategories: ['json-tools'],
  aliases: ['convert xml to json', 'xml json converter'],
  template: 'transform',
  io: { input: ['xml'], output: ['json'] },
  relatedToolIds: ['json-to-xml', 'xml-formatter', 'xml-validator'],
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
  engine: { module: 'xml-to-json', worker: 'threshold' },
  seo: {
    title: 'XML to JSON Converter – Convert XML Online',
    description:
      'Convert XML to JSON and choose how attributes, text and repeated elements appear. You are warned when comments or mixed text cannot be carried over.',
  },
  references: [
    {
      title: 'W3C Extensible Markup Language (XML) 1.0 (Fifth Edition)',
      url: 'https://www.w3.org/TR/xml/',
    },
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
