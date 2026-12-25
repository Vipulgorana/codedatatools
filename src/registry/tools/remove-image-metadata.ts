import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'remove-image-metadata',
  slug: 'remove-image-metadata',
  name: 'Image Metadata Remover',
  icon: 'photo_camera',
  shortDescription:
    'See the GPS place, camera and date inside a photo, and save a copy without them.',
  primaryCategory: 'image-tools',
  secondaryCategories: [],
  aliases: [
    'exif viewer',
    'exif remover',
    'remove gps from photo',
    'photo metadata viewer',
    'remove exif data',
    'strip metadata',
    'check photo location',
  ],
  template: 'image',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: ['change-image-dpi', 'image-converter', 'image-compressor', 'edit-pdf-metadata'],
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
  engine: { module: 'image-metadata', worker: 'never' },
  seo: {
    title: 'Image Metadata Remover – See and Delete EXIF',
    description:
      'Check which place, camera and date a photo carries, and remove them from JPEG, PNG and WebP files. The picture itself is not compressed again.',
  },
  references: [
    {
      title: 'CIPA DC-008 — Exif version 3.0',
      url: 'https://www.cipa.jp/std/documents/download_e.html?DC-008-Translation-2023-E',
    },
    {
      title: 'W3C — Portable Network Graphics (PNG) Specification',
      url: 'https://www.w3.org/TR/png-3/',
    },
  ],
} satisfies ToolDefinition;
