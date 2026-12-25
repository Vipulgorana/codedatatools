import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'jwt-encoder',
  slug: 'jwt-encoder',
  name: 'JWT Encoder',
  icon: 'key',
  shortDescription: 'Sign a JSON payload with HS256, HS384 or HS512 to make a token for testing.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: ['generator-tools'],
  aliases: ['jwt generator', 'jwt token generator', 'create jwt', 'sign jwt', 'hs256 jwt'],
  template: 'transform',
  io: { input: ['json'], output: ['text'] },
  relatedToolIds: ['jwt-decoder', 'unix-timestamp-converter', 'base64-encoder', 'hash-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 256 * 1024,
    softBytes: 128 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 5000,
  },
  engine: { module: 'jwt-encode', worker: 'threshold' },
  seo: {
    title: 'JWT Encoder – Create and Sign a Test Token',
    description:
      'Write a payload, enter a secret and get a JWT signed with HS256, HS384 or HS512. Warns about weak secrets and expiry times in milliseconds.',
  },
  references: [
    {
      title: 'RFC 7519: JSON Web Token (JWT)',
      url: 'https://datatracker.ietf.org/doc/html/rfc7519',
    },
    {
      title: 'RFC 7518: JSON Web Algorithms, section 3.2',
      url: 'https://datatracker.ietf.org/doc/html/rfc7518#section-3.2',
    },
  ],
} satisfies ToolDefinition;
