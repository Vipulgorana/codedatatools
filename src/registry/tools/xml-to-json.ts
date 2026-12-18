import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'xml-to-json',
  slug: 'xml-to-json',
  name: 'XML to JSON',
  icon: 'data_object',
  shortDescription: 'Convert well-formed XML to JSON using configurable mapping rules.',
  primaryCategory: 'xml-tools',
  secondaryCategories: ['json-tools'],
  aliases: ['convert xml to json', 'xml json converter'],
  template: 'transform',
  io: { input: ['xml'], output: ['json'] },
  relatedToolIds: ['json-to-xml', 'xml-formatter', 'xml-validator'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'xml-to-json', worker: 'threshold' },
  seo: {
    title: 'XML to JSON Converter – Structured Mapping Online',
    description:
      'Convert well-formed XML to JSON locally with configurable @attribute prefix, #text keys and array rules while flagging simplified XML semantics.',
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
