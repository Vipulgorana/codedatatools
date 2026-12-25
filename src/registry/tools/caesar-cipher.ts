import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'caesar-cipher',
  slug: 'caesar-cipher',
  name: 'Caesar Cipher and ROT13',
  icon: 'key',
  shortDescription: 'Shift letters by any number to encrypt or decrypt, including ROT13.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['rot13', 'caesar cipher decoder', 'caesar shift', 'shift cipher'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['binary-translator', 'hex-to-text', 'base64-encoder'],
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
  engine: { module: 'caesar', worker: 'never' },
  seo: {
    title: 'Caesar Cipher and ROT13 – Encrypt and Decrypt',
    description:
      'Shift the letters of a text by any number, decode ROT13, or read all 25 shifts to find an unknown one.',
  },
  references: [
    { title: 'RFC 5536: Netnews article format', url: 'https://www.rfc-editor.org/rfc/rfc5536' },
  ],
} satisfies ToolDefinition;
