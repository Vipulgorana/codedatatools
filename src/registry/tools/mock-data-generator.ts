import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'mock-data-generator',
  slug: 'mock-data-generator',
  name: 'Mock Data Generator',
  icon: 'shuffle',
  shortDescription: 'Make up test records shaped like your JSON sample.',
  primaryCategory: 'json-tools',
  secondaryCategories: ['generator-tools'],
  aliases: ['mock json generator', 'fake data generator', 'test data generator', 'dummy json data'],
  template: 'transform',
  io: { input: ['json'], output: ['json'] },
  relatedToolIds: ['json-schema-generator', 'json-formatter', 'json-to-csv', 'uuid-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 1 * 1024 * 1024,
    softBytes: 524288,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 60000,
  },
  engine: { module: 'mock-data', worker: 'threshold' },
  seo: {
    title: 'Mock Data Generator – Test Records from JSON',
    description:
      'Paste one JSON record and get up to 5,000 made-up ones with the same shape, for tests and demos. Nothing is uploaded.',
  },
  references: [
    {
      title: 'RFC 2606, Reserved Top Level DNS Names',
      url: 'https://datatracker.ietf.org/doc/html/rfc2606',
    },
  ],
} satisfies ToolDefinition;
