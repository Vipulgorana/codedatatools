import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'qr-code-scanner',
  slug: 'qr-code-scanner',
  name: 'QR Code Scanner',
  icon: 'qr_code_2',
  shortDescription: 'Read the text of a QR code from a photo or screenshot.',
  primaryCategory: 'developer-tools',
  secondaryCategories: ['image-tools'],
  aliases: ['qr code reader', 'scan qr code from image', 'read qr code', 'qr decoder'],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['qr-code-generator', 'barcode-generator', 'url-decoder'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-31',
  privacy: 'local',
  limits: {
    hardBytes: 2_000_0000,
    softBytes: 2_000_0000,
    workerThresholdBytes: 2_000_0000,
    timeoutMs: 5000,
  },
  engine: { module: 'qr-read', worker: 'never' },
  seo: {
    title: 'QR Code Scanner – Read a QR Code From an Image',
    description:
      'Open, drop or paste a picture with a QR code and see what it says before you open any link. The picture stays on your device.',
  },
  references: [{ title: 'ISO/IEC 18004: QR code', url: 'https://www.iso.org/standard/83389.html' }],
} satisfies ToolDefinition;
