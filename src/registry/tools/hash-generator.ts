import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until the founder reviews content and approves publication.
export default {
  id: 'hash-generator',
  slug: 'hash-generator',
  name: 'Hash Generator',
  icon: 'fingerprint',
  shortDescription:
    'Get the SHA-256, SHA-1 or MD5 hash of text or a file and compare it with a checksum.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: ['sha256 generator', 'sha512 generator', 'md5 generator', 'checksum calculator'],
  template: 'transform',
  io: { input: ['text', 'binary'], output: ['text'] },
  relatedToolIds: ['base64-encoder', 'random-string-generator', 'uuid-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'hash-generate', worker: 'threshold' },
  seo: {
    title: 'Hash Generator – SHA-256, SHA-512 & MD5',
    description:
      'Get the SHA-256, SHA-512, SHA-1 or MD5 hash of text or a file and compare it with a published checksum. The file stays in your browser.',
  },
  references: [
    {
      title: 'NIST FIPS 180-4 — Secure Hash Standard (SHA-1 and SHA-2)',
      url: 'https://csrc.nist.gov/pubs/fips/180-4/upd1/final',
    },
    {
      title: 'RFC 1321 — The MD5 Message-Digest Algorithm',
      url: 'https://datatracker.ietf.org/doc/html/rfc1321',
    },
    {
      title: 'RFC 6151 — Updated Security Considerations for MD5',
      url: 'https://datatracker.ietf.org/doc/html/rfc6151',
    },
  ],
} satisfies ToolDefinition;
