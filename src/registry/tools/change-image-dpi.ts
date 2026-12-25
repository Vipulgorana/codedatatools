import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'change-image-dpi',
  slug: 'change-image-dpi',
  name: 'Change Image DPI',
  icon: 'print',
  shortDescription:
    'Set the DPI of a JPEG or PNG to 300 or any number, without touching the pixels.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'dpi converter',
    'image dpi changer',
    '300 dpi converter',
    'convert image to 300 dpi',
    'change ppi',
    'set dpi',
    'dpi checker',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['image-resizer', 'images-to-pdf', 'image-compressor', 'image-converter'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 50_000_000,
    softBytes: 50_000_000,
    workerThresholdBytes: 50_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'image-density', worker: 'never' },
  seo: {
    title: 'Change Image DPI – Set 300 DPI for Print',
    description:
      'Set 300 DPI or any other number in JPEG and PNG files. Only the note for the printer changes, so not a single pixel is lost. See the size on paper.',
  },
  references: [
    {
      title: 'W3C — Portable Network Graphics (PNG) Specification',
      url: 'https://www.w3.org/TR/png-3/',
    },
    {
      title: 'ITU-T T.871 — JPEG File Interchange Format (JFIF)',
      url: 'https://www.itu.int/rec/T-REC-T.871',
    },
  ],
} satisfies ToolDefinition;
