import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'uuid-decoder',
  slug: 'uuid-decoder',
  name: 'UUID and ULID Decoder',
  icon: 'search',
  shortDescription: 'Read the version and creation time inside a UUID or ULID.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'uuid decoder',
    'ulid decoder',
    'uuid v7 timestamp',
    'uuid version checker',
    'ulid to timestamp',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['uuid-generator', 'unix-timestamp-converter', 'jwt-decoder'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 65536,
    softBytes: 65536,
    workerThresholdBytes: 65536,
    timeoutMs: 5000,
  },
  engine: { module: 'uuid-decode', worker: 'never' },
  seo: {
    title: 'UUID and ULID Decoder – Read the Timestamp',
    description:
      'Paste a UUID or ULID to see its kind, version and, for UUID v1, v6, v7 and ULID, the time it was created.',
  },
  references: [
    { title: 'RFC 9562: UUIDs', url: 'https://www.rfc-editor.org/rfc/rfc9562' },
    { title: 'ULID specification', url: 'https://github.com/ulid/spec' },
  ],
} satisfies ToolDefinition;
