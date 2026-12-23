import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'base64-decoder',
  slug: 'base64-decoder',
  name: 'Base64 Decoder',
  icon: 'swap_horiz',
  shortDescription:
    'Decode Base64 or Base64URL to UTF-8 text or a downloadable binary file locally.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['decode base64', 'base64 to text', 'base64url decoder'],
  template: 'transform',
  io: { input: ['base64'], output: ['text', 'binary'] },
  relatedToolIds: [
    'base64-encoder',
    'base64-to-image',
    'hex-to-text',
    'jwt-decoder',
    'url-decoder',
  ],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  limits: {
    hardBytes: 20 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'base64-decode', worker: 'threshold' },
  seo: {
    title: 'Base64 Decoder – Decode Base64 Text & Files',
    description:
      'Decode Base64 and Base64URL strings locally with strict alphabet/padding diagnostics. Renders UTF-8 text or lets you download raw binary bytes safely.',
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
