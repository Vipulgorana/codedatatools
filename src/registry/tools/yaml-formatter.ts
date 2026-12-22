import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'yaml-formatter',
  slug: 'yaml-formatter',
  name: 'YAML Formatter',
  icon: 'tune',
  shortDescription:
    'Format and validate YAML 1.2 documents locally while preserving comments, anchors, aliases, and multi-document streams.',
  primaryCategory: 'yaml-tools',
  secondaryCategories: [],
  aliases: ['yaml beautifier', 'pretty print yaml', 'yaml validator'],
  template: 'transform',
  io: { input: ['yaml'], output: ['yaml'] },
  relatedToolIds: ['yaml-to-json', 'json-to-yaml'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 2 * 1024 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'yaml-format', worker: 'threshold' },
  seo: {
    title: 'YAML Formatter Online – Beautify & Validate YAML 1.2',
    description:
      'Format and validate YAML 1.2 documents locally in your browser. Preserves comments, multi-doc streams, anchors, and aliases with alias-bomb protection.',
  },
  references: [
    {
      title: 'YAML Ain’t Markup Language (YAML™) Version 1.2.2 Core Schema',
      url: 'https://yaml.org/spec/1.2.2/#103-core-schema',
    },
    {
      title: 'OWASP — Deserialization / YAML Alias Bomb Prevention',
      url: 'https://cheatsheetseries.owasp.org/cheatsheets/Deserialization_Cheat_Sheet.html',
    },
  ],
} satisfies ToolDefinition;
