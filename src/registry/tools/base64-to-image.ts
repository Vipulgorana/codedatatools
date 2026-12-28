import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'base64-to-image',
  slug: 'base64-to-image',
  name: 'Base64 to Image',
  icon: 'swap_horiz',
  shortDescription: 'Turn Base64 or a data URI back into an image that you can view and download.',
  primaryCategory: 'encoding-tools',
  secondaryCategories: ['image-tools'],
  aliases: ['base64 image decoder', 'data uri to image', 'base64 to png', 'base64 to jpg'],
  template: 'transform',
  io: { input: ['base64'], output: ['binary'] },
  relatedToolIds: [
    'image-to-base64',
    'base64-decoder',
    'svg-viewer',
    'svg-to-png',
    'html-viewer',
    'base64-to-pdf',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 15 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'base64-image', worker: 'threshold' },
  seo: {
    title: 'Base64 to Image Converter – View & Download',
    description:
      'Paste Base64, a data URI, an img tag or a CSS rule to see the image and save it with the right file type. Checks the real format and runs in your browser.',
  },
  references: [
    {
      title: 'RFC 2397, The "data" URL scheme',
      url: 'https://www.rfc-editor.org/rfc/rfc2397',
    },
    {
      title: 'RFC 4648, The Base16, Base32, and Base64 Data Encodings',
      url: 'https://www.rfc-editor.org/rfc/rfc4648',
    },
    {
      title: 'SVG as an image (MDN Web Docs)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_Image',
    },
  ],
} satisfies ToolDefinition;
