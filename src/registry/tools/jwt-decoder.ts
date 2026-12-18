import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'jwt-decoder',
  slug: 'jwt-decoder',
  name: 'JWT Decoder',
  icon: 'key',
  shortDescription:
    'Decode compact JWT headers, claims, raw signature, and timestamps locally without verifying signatures.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['decode jwt', 'jwt parser', 'inspect jwt', 'jwt debugger'],
  template: 'transform',
  io: { input: ['jwt'], output: ['json'] },
  relatedToolIds: ['base64-decoder', 'json-formatter', 'json-validator'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 512 * 1024,
    softBytes: 256 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'jwt-decode', worker: 'threshold' },
  seo: {
    title: 'JWT Decoder Online – Inspect Token Header & Claims',
    description:
      'Decode compact JWS headers, payload claims, raw Base64URL signatures, and exp/iat/nbf expiry timestamps locally. Clearly flags alg: none, 5-part JWEs, and unverified status.',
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
