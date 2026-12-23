import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'yaml-formatter',
  slug: 'yaml-formatter',
  name: 'YAML Formatter',
  icon: 'tune',
  shortDescription:
    'Format YAML with consistent indentation and find syntax errors. Most comments, anchors and aliases are kept, and everything runs in your browser.',
  primaryCategory: 'yaml-tools',
  secondaryCategories: [],
  aliases: ['yaml beautifier', 'pretty print yaml', 'yaml validator', 'yml formatter'],
  template: 'transform',
  io: { input: ['yaml'], output: ['yaml'] },
  relatedToolIds: ['yaml-to-json', 'json-to-yaml'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 2 * 1024 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'yaml-format', worker: 'threshold' },
  seo: {
    title: 'YAML Formatter Online – Beautify YAML 1.2',
    description:
      'Format YAML online with 2 or 4 spaces, find syntax errors by line and keep most comments. Your YAML is processed locally in your browser.',
  },
  references: [
    {
      title: 'YAML Ain’t Markup Language (YAML™) Version 1.2.2 Core Schema',
      url: 'https://yaml.org/spec/1.2.2/#103-core-schema',
    },
    {
      title: 'RFC 9512 — YAML Media Type (§4.2 Resource Exhaustion)',
      url: 'https://www.rfc-editor.org/rfc/rfc9512',
    },
  ],
} satisfies ToolDefinition;
