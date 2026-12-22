import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'yaml-to-json',
  slug: 'yaml-to-json',
  name: 'YAML to JSON',
  icon: 'data_object',
  shortDescription:
    'Convert YAML 1.2 Core Schema documents to strict JSON locally with alias-expansion limits and non-string key warnings.',
  primaryCategory: 'yaml-tools',
  secondaryCategories: ['json-tools'],
  aliases: ['convert yaml to json', 'yaml parser json'],
  template: 'transform',
  io: { input: ['yaml'], output: ['json'] },
  relatedToolIds: ['json-to-yaml', 'yaml-formatter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 2 * 1024 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'yaml-to-json', worker: 'threshold' },
  seo: {
    title: 'YAML to JSON Converter – Safe Core Schema Conversion',
    description:
      'Convert YAML 1.2 Core Schema documents to JSON locally. Keeps YAML 1.1 yes/no strings intact, handles multi-document streams, and caps alias expansion.',
  },
  references: [
    {
      title: 'YAML Ain’t Markup Language (YAML™) Version 1.2.2 Core Schema',
      url: 'https://yaml.org/spec/1.2.2/#103-core-schema',
    },
    {
      title: 'IETF RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format',
      url: 'https://datatracker.ietf.org/doc/html/rfc8259',
    },
  ],
} satisfies ToolDefinition;
