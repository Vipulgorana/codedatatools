import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'subnet-calculator',
  slug: 'subnet-calculator',
  name: 'Subnet Calculator',
  icon: 'lan',
  shortDescription: 'Find the range, mask and size of an IPv4 or IPv6 network, or divide it.',
  primaryCategory: 'developer-tools',
  secondaryCategories: [],
  aliases: [
    'cidr calculator',
    'ip subnet calculator',
    'subnet mask calculator',
    'ipv6 subnet calculator',
    'ip range calculator',
    'wildcard mask calculator',
    'netmask',
  ],
  template: 'form-convert',
  io: { input: ['text'], output: ['text'] },
  relatedToolIds: [
    'number-base-converter',
    'regex-tester',
    'unix-timestamp-converter',
    'data-size-converter',
  ],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-24',
  privacy: 'local',
  limits: {
    hardBytes: 200,
    softBytes: 200,
    workerThresholdBytes: 200,
    timeoutMs: 10000,
  },
  engine: { module: 'subnet', worker: 'never' },
  seo: {
    title: 'Subnet Calculator – IPv4 and IPv6 CIDR',
    description:
      'Enter 10.0.0.0/22 or any IPv4 or IPv6 network to get its range, subnet mask, wildcard mask and host count, or divide it into equal parts.',
  },
  references: [
    {
      title: 'RFC 4632, Classless Inter-domain Routing (CIDR)',
      url: 'https://www.rfc-editor.org/rfc/rfc4632',
    },
    {
      title: 'RFC 3021, Using 31-Bit Prefixes on IPv4 Point-to-Point Links',
      url: 'https://www.rfc-editor.org/rfc/rfc3021',
    },
    {
      title: 'RFC 5952, IPv6 Address Text Representation',
      url: 'https://www.rfc-editor.org/rfc/rfc5952',
    },
    {
      title: 'IANA, IPv4 Special-Purpose Address Registry',
      url: 'https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml',
    },
  ],
} satisfies ToolDefinition;
