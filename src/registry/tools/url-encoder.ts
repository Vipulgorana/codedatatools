import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'url-encoder',
  slug: 'url-encoder',
  name: 'URL Encoder',
  icon: 'swap_horiz',
  shortDescription:
    'Percent-encode text or query values using component (encodeURIComponent) or full-URL rules locally.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: [],
  aliases: ['percent encode', 'encode url', 'uri encoder', 'encodeuricomponent'],
  template: 'transform',
  io: { input: ['text'], output: ['url-encoded'] },
  relatedToolIds: ['url-decoder', 'base64-encoder', 'json-escape'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'url-encode', worker: 'threshold' },
  seo: {
    title: 'URL Encoder Online – Percent-Encode Text & URLs',
    description:
      'Percent-encode strings and URLs locally per RFC 3986. Switch between Component (encodeURIComponent), Full URL (encodeURI), and optional + form space encoding.',
  },
  references: [
    {
      title: 'RFC 3986 — Uniform Resource Identifier (URI): Generic Syntax',
      url: 'https://www.rfc-editor.org/rfc/rfc3986',
    },
    {
      title: 'MDN — encodeURIComponent() and encodeURI()',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent',
    },
  ],
} satisfies ToolDefinition;
