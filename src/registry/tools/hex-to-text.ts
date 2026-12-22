import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until the founder reviews content and approves publication.
export default {
  id: 'hex-to-text',
  slug: 'hex-to-text',
  name: 'Hex to Text',
  icon: 'swap_horiz',
  shortDescription:
    'Convert hex bytes to readable text, or text to hex, with exact error positions.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['text to hex', 'hex decoder', 'hexadecimal to text', 'hex to ascii', 'hex to string'],
  template: 'transform',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['binary-translator', 'base64-decoder', 'url-decoder', 'hash-generator'],
  featured: false,
  status: 'draft',
  lastMeaningfulModified: '2026-12-22',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'hex-text', worker: 'threshold' },
  seo: {
    title: 'Hex to Text Converter – Decode Hex Online',
    description:
      'Convert hex to text and text to hex in your browser. Accepts spaces, commas, 0x and \\x prefixes, decodes UTF-8 and points to the first invalid byte.',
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
