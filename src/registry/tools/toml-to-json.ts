import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'toml-to-json',
  slug: 'toml-to-json',
  name: 'TOML to JSON',
  icon: 'data_object',
  shortDescription: 'Convert a TOML config such as pyproject.toml or Cargo.toml to JSON.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['yaml-tools'],
  aliases: [
    'toml parser',
    'toml validator',
    'convert toml to json',
    'pyproject.toml to json',
    'cargo.toml to json',
    'toml checker',
  ],
  template: 'transform',
  io: { input: ['text'], output: ['json'] },
  relatedToolIds: ['json-to-toml', 'yaml-to-json', 'json-formatter', 'yaml-validator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'toml-to-json', worker: 'threshold' },
  seo: {
    title: 'TOML to JSON – Convert and Check TOML Files',
    description:
      'Convert TOML to JSON and see the line of any mistake. Reads TOML 1.0 and 1.1, keeps the order of keys and every digit of large numbers.',
  },
  references: [
    { title: 'TOML v1.1.0', url: 'https://toml.io/en/v1.1.0' },
    { title: 'TOML v1.0.0', url: 'https://toml.io/en/v1.0.0' },
  ],
} satisfies ToolDefinition;
