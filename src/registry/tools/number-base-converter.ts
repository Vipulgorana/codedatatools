import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'number-base-converter',
  slug: 'number-base-converter',
  name: 'Number Base Converter',
  icon: 'swap_horiz',
  shortDescription: 'Convert numbers between binary, octal, decimal, hex and any base up to 36.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'hex to decimal',
    'decimal to hex',
    'binary to decimal',
    'decimal to binary',
    'binary to hex',
    'octal converter',
    'radix converter',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'hex-to-text',
    'binary-translator',
    'unix-timestamp-converter',
    'color-converter',
    'subnet-calculator',
    'hex-calculator',
    'roman-numeral-converter',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 4096,
    softBytes: 4096,
    workerThresholdBytes: 4096,
    timeoutMs: 10000,
  },
  engine: { module: 'number-base', worker: 'never' },
  seo: {
    title: 'Hex to Decimal – Number Base Converter',
    description:
      'Convert hex to decimal, decimal to binary and any base from 2 to 36. Large numbers keep every digit, and negative numbers show as two’s complement.',
  },
  references: [
    {
      title: 'ECMAScript, BigInt.prototype.toString',
      url: 'https://tc39.es/ecma262/#sec-bigint.prototype.tostring',
    },
    {
      title: 'MDN, Number.MAX_SAFE_INTEGER',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER',
    },
    {
      title: 'MDN, BigInt.asIntN (two’s complement at a fixed width)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt/asIntN',
    },
  ],
} satisfies ToolDefinition;
