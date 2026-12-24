import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'image-to-base64',
  slug: 'image-to-base64',
  name: 'Image to Base64',
  icon: 'swap_horiz',
  shortDescription:
    'Convert an image or SVG code to a data URI, Base64, an HTML tag or a CSS rule.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: ['image-tools'],
  aliases: ['image to data uri', 'png to base64', 'svg to base64', 'base64 image encoder'],
  template: 'transform',
  io: { input: ['binary', 'text'], output: ['base64', 'html', 'css'] },
  relatedToolIds: [
    'base64-to-image',
    'base64-encoder',
    'svg-viewer',
    'image-compressor',
    'svg-to-png',
    'css-minifier',
    'html-viewer',
  ],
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
  engine: { module: 'image-encode', worker: 'threshold' },
  seo: {
    title: 'Image to Base64 – Data URI, HTML & CSS',
    description:
      'Convert PNG, JPEG, GIF, WebP, AVIF, ICO or SVG images to Base64 in your browser. Copy a data URI, plain Base64, an HTML img tag or a CSS background.',
  },
  references: [
    {
      title: 'RFC 2397 — The "data" URL scheme',
      url: 'https://www.rfc-editor.org/rfc/rfc2397',
    },
    {
      title: 'RFC 4648 — The Base16, Base32, and Base64 Data Encodings',
      url: 'https://www.rfc-editor.org/rfc/rfc4648',
    },
  ],
} satisfies ToolDefinition;
