import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'hex-calculator',
  slug: 'hex-calculator',
  name: 'Hex and Binary Calculator',
  icon: 'code',
  shortDescription: 'Add, multiply, shift and mask numbers in hex, binary, octal or decimal.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'hex calculator',
    'binary calculator',
    'bitwise calculator',
    'programmer calculator',
    'octal calculator',
    'binary addition',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: ['number-base-converter', 'chmod-calculator', 'subnet-calculator'],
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
  engine: { module: 'int-calculator', worker: 'never' },
  seo: {
    title: 'Hex and Binary Calculator with Bit Operations',
    description:
      'Calculate with hexadecimal, binary, octal and decimal numbers, including AND, OR, XOR and shifts. Large integers stay exact.',
  },
  references: [
    {
      title: 'ECMAScript: BigInt and bitwise operators',
      url: 'https://tc39.es/ecma262/#sec-ecmascript-language-types-bigint-type',
    },
  ],
} satisfies ToolDefinition;
