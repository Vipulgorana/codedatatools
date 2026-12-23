import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'json-to-xml',
  slug: 'json-to-xml',
  name: 'JSON to XML',
  icon: 'code',
  shortDescription: 'Turn JSON into XML, with arrays, attributes and key names handled.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['xml-tools'],
  aliases: ['convert json to xml', 'json xml converter'],
  template: 'transform',
  io: { input: ['json'], output: ['xml'] },
  relatedToolIds: ['xml-to-json', 'json-to-csv', 'json-to-yaml'],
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
  engine: { module: 'json-to-xml', worker: 'threshold' },
  seo: {
    title: 'JSON to XML Converter – Well-Formed XML 1.0',
    description:
      'Convert JSON to XML with one root element. See how arrays, null and awkward key names are written, and turn @ keys into attributes if you want to.',
  },
  references: [
    {
      title: 'W3C Extensible Markup Language (XML) 1.0',
      url: 'https://www.w3.org/TR/xml/',
    },
    {
      title: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
