import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'qr-code-generator',
  slug: 'qr-code-generator',
  name: 'QR Code Generator',
  icon: 'qr_code_2',
  shortDescription: 'Make a QR code for a link, a Wi-Fi network or a contact, as PNG or SVG.',
  primaryCategory: 'generator-tools',
  secondaryCategories: [],
  aliases: ['qr generator', 'create qr code', 'wifi qr code', 'qr code maker', 'vcard qr code'],
  template: 'generate',
  io: { input: ['text'], output: ['svg'] },
  relatedToolIds: ['url-encoder', 'svg-to-png', 'image-resizer', 'barcode-generator'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-28',
  privacy: 'local',
  limits: {
    hardBytes: 7100,
    softBytes: 7100,
    workerThresholdBytes: 7100,
    timeoutMs: 10000,
  },
  engine: { module: 'qr-code', worker: 'never' },
  seo: {
    title: 'QR Code Generator – Free PNG and SVG, No Expiry',
    description:
      'Make a QR code for a link, text, Wi-Fi or contact. Pick colors and error correction, then save PNG or SVG. No sign-up, and the code never expires.',
  },
  references: [
    {
      title: 'DENSO WAVE, Error correction feature of QR Code',
      url: 'https://www.qrcode.com/en/about/error_correction.html',
    },
    {
      title: 'ISO/IEC 18004, QR code bar code symbology specification',
      url: 'https://www.iso.org/standard/83389.html',
    },
    {
      title: 'ZXing, Barcode contents, including Wi-Fi',
      url: 'https://github.com/zxing/zxing/wiki/Barcode-Contents',
    },
  ],
} satisfies ToolDefinition;
