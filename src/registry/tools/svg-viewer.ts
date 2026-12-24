import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Security model: ADR-051 and ADR-057.
export default {
  id: 'svg-viewer',
  slug: 'svg-viewer',
  name: 'SVG Viewer',
  icon: 'image',
  shortDescription: 'See an SVG file or code as a drawing, with its size and possible problems.',
  primaryCategory: 'html-tools',
  secondaryCategories: ['image-tools'],
  aliases: ['svg preview', 'svg file viewer', 'svg reader', 'open svg file', 'svg document viewer'],
  template: 'transform',
  io: { input: ['svg'], output: ['svg'] },
  relatedToolIds: [
    'svg-to-png',
    'image-to-base64',
    'base64-to-image',
    'html-viewer',
    'xml-formatter',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 5 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 15000,
  },
  engine: { module: 'svg-viewer', worker: 'threshold' },
  seo: {
    title: 'SVG Viewer – Open and Check SVG Files Online',
    description:
      'Paste SVG code or open an .svg file to see the drawing. Zoom in, change the background, read its size and viewBox, and find scripts or missing files.',
  },
  references: [
    { title: 'W3C — Scalable Vector Graphics (SVG) 2', url: 'https://www.w3.org/TR/SVG2/' },
    {
      title: 'SVG as an image (MDN Web Docs)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_Image',
    },
  ],
} satisfies ToolDefinition;
