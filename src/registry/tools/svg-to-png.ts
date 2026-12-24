import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Drawing and size limits: ADR-058.
export default {
  id: 'svg-to-png',
  slug: 'svg-to-png',
  name: 'SVG to PNG',
  icon: 'photo_size_select_large',
  shortDescription: 'Turn an SVG into a PNG at the size and background you choose.',
  primaryCategory: 'html-tools',
  secondaryCategories: ['image-tools'],
  aliases: ['svg to png converter', 'convert svg to png', 'svg2png', 'export svg as png'],
  template: 'transform',
  io: { input: ['svg'], output: ['binary'] },
  relatedToolIds: ['svg-viewer', 'image-to-base64', 'base64-to-image', 'image-converter'],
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
  engine: { module: 'svg-to-png', worker: 'threshold' },
  seo: {
    title: 'SVG to PNG Converter – Set Size and Background',
    description:
      'Convert SVG code or an .svg file to PNG in your browser. Set the width or height in pixels, keep the background transparent or fill it, then download.',
  },
  references: [
    { title: 'W3C — Portable Network Graphics (PNG)', url: 'https://www.w3.org/TR/png-3/' },
    {
      title: 'HTMLCanvasElement: toBlob() (MDN Web Docs)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob',
    },
  ],
} satisfies ToolDefinition;
