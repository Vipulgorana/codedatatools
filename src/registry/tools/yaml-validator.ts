import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'yaml-validator',
  slug: 'yaml-validator',
  name: 'YAML Validator',
  icon: 'check_circle',
  shortDescription:
    'Find YAML syntax errors by line, repeated keys, and values that parsers read differently.',
  primaryCategory: 'yaml-tools',
  secondaryCategories: [],
  aliases: [
    'yaml validator online',
    'yaml lint',
    'yaml checker',
    'yaml syntax checker',
    'validate yaml',
    'yml validator',
  ],
  template: 'transform',
  io: { input: ['yaml'], output: ['report'] },
  relatedToolIds: ['yaml-formatter', 'yaml-to-json', 'json-to-yaml', 'json-schema-validator'],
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
  engine: { module: 'yaml-validate', worker: 'threshold' },
  seo: {
    title: 'YAML Validator – Check YAML Syntax Online',
    description:
      'Check a YAML file for syntax errors and get the line and column. Also warns about repeated keys and about yes, no, 0644 or 3.10 changing their meaning.',
  },
  references: [
    {
      title: 'YAML Ain’t Markup Language (YAML™) Version 1.2.2',
      url: 'https://yaml.org/spec/1.2.2/',
    },
    { title: 'YAML 1.1 — Boolean type', url: 'https://yaml.org/type/bool.html' },
    { title: 'YAML 1.1 — Integer type', url: 'https://yaml.org/type/int.html' },
  ],
} satisfies ToolDefinition;
