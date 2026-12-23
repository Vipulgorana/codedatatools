import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'base64-encoder',
  slug: 'base64-encoder',
  name: 'Base64 Encoder',
  icon: 'swap_horiz',
  shortDescription:
    'Encode UTF-8 text or uploaded file bytes into standard or URL-safe Base64 locally.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['encode base64', 'text to base64', 'base64url encoder', 'file to base64'],
  template: 'transform',
  io: { input: ['text', 'binary'], output: ['base64'] },
  relatedToolIds: [
    'base64-decoder',
    'image-to-base64',
    'binary-translator',
    'url-encoder',
    'hash-generator',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'base64-encode', worker: 'threshold' },
  seo: {
    title: 'Base64 Encoder – Encode Text & Files Online',
    description:
      'Encode UTF-8 text, emoji, or binary file bytes into standard or URL-safe Base64 locally. Supports padding toggles and 76-character MIME wrapping.',
  },
  references: [
    {
      title: 'RFC 4648 — The Base16, Base32, and Base64 Data Encodings',
      url: 'https://www.rfc-editor.org/rfc/rfc4648',
    },
    {
      title: 'RFC 3629 — UTF-8, a transformation format of ISO 10646',
      url: 'https://www.rfc-editor.org/rfc/rfc3629',
    },
  ],
} satisfies ToolDefinition;
