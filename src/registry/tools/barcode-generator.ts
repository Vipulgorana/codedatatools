import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'barcode-generator',
  slug: 'barcode-generator',
  name: 'Barcode Generator',
  icon: 'view_list',
  shortDescription: 'Make Code 128, EAN, UPC and Code 39 barcodes as PNG or SVG.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: [
    'barcode maker',
    'ean generator',
    'upc generator',
    'code 128 generator',
    'free barcode generator',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['qr-code-generator', 'qr-code-scanner', 'random-number-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 65536,
    softBytes: 65536,
    workerThresholdBytes: 65536,
    timeoutMs: 5000,
  },
  engine: { module: 'barcode', worker: 'never' },
  seo: {
    title: 'Barcode Generator – Code 128, EAN and UPC',
    description:
      'Type a number or text and download a Code 128, EAN-13, EAN-8, UPC-A or Code 39 barcode as a PNG or SVG file.',
  },
  references: [
    {
      title: 'GS1 General Specifications',
      url: 'https://www.gs1.org/standards/barcodes-epcrfid-id-keys/gs1-general-specifications',
    },
  ],
} satisfies ToolDefinition;
