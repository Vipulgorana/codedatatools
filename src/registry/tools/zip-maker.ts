import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'zip-maker',
  slug: 'zip-maker',
  name: 'ZIP File Maker',
  icon: 'compress',
  shortDescription: 'Pack several files into one ZIP file.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['create zip', 'zip files online', 'compress to zip', 'make a zip file', 'zip archive'],
  template: 'form-convert',
  io: { input: ['binary'], output: ['binary'] },
  relatedToolIds: [
    'image-compressor',
    'compress-pdf',
    'hash-generator',
    'csv-splitter',
    'data-size-converter',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-27',
  privacy: 'local',
  limits: {
    hardBytes: 200_000_000,
    softBytes: 200_000_000,
    workerThresholdBytes: 200_000_000,
    timeoutMs: 30000,
  },
  engine: { module: 'zip-make', worker: 'never' },
  seo: {
    title: 'ZIP File Maker: Put Files in One ZIP',
    description:
      'Choose files, name the ZIP and download it. Made in your browser up to 200 MB, so the files are not uploaded. Works on phones and computers.',
  },
  references: [
    {
      title: 'PKWARE, .ZIP File Format Specification',
      url: 'https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT',
    },
    {
      title: 'RFC 1951, DEFLATE Compressed Data Format',
      url: 'https://www.rfc-editor.org/rfc/rfc1951',
    },
  ],
} satisfies ToolDefinition;
