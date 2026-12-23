import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'jwt-decoder',
  slug: 'jwt-decoder',
  name: 'JWT Decoder',
  icon: 'key',
  shortDescription: "Read a JWT's header, claims and expiry time without verifying it.",
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['decode jwt', 'jwt parser', 'inspect jwt', 'jwt debugger'],
  template: 'transform',
  io: { input: ['jwt'], output: ['json'] },
  relatedToolIds: ['base64-decoder', 'json-formatter', 'json-validator'],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 512 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'jwt-decode', worker: 'threshold' },
  seo: {
    title: 'JWT Decoder Online – Inspect Header & Claims',
    description:
      'Read the header and claims of a JSON Web Token, with exp, iat and nbf shown as dates. The token stays in your browser and is not verified.',
  },
  references: [
    {
      title: 'RFC 7519 — JSON Web Token (JWT)',
      url: 'https://www.rfc-editor.org/rfc/rfc7519',
    },
    {
      title: 'RFC 7515 — JSON Web Signature (JWS)',
      url: 'https://www.rfc-editor.org/rfc/rfc7515',
    },
  ],
} satisfies ToolDefinition;
