import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'yaml-to-json',
  slug: 'yaml-to-json',
  name: 'YAML to JSON',
  icon: 'data_object',
  shortDescription: 'Convert YAML to JSON and see how each value is read.',
  primaryCategory: 'yaml-tools',
  secondaryCategories: ['json-tools'],
  aliases: ['convert yaml to json', 'yaml parser json'],
  template: 'transform',
  io: { input: ['yaml'], output: ['json'] },
  relatedToolIds: ['yaml-validator', 'json-to-yaml', 'yaml-formatter'],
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
  engine: { module: 'yaml-to-json', worker: 'threshold' },
  seo: {
    title: 'YAML to JSON Converter – YAML 1.2 Online',
    description:
      'Convert YAML to JSON and check what each value becomes. Aliases and merge keys are expanded, and duplicate or non-text keys are reported.',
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
