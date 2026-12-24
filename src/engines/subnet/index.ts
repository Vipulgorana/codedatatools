/** IPv4 and IPv6 subnet arithmetic. Addresses are BigInt, so IPv6 needs no special treatment. */
import type { Engine, EngineResult } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';

export const SUBNET_CODES = [
  'SUBNET_EMPTY_INPUT',
  'SUBNET_INVALID_ADDRESS',
  'SUBNET_NO_MASK',
  'SUBNET_INVALID_MASK',
  'SUBNET_CANNOT_SPLIT',
] as const;

/** Longest text that can be a valid address with a mask, with room for spaces. */
const MAX_INPUT_CHARS = 200;
/** A list longer than this helps nobody; the count is still exact. */
export const MAX_LISTED = 256;
export const SPLITS = [2, 4, 8, 16, 32, 64, 128, 256] as const;

type Version = 4 | 6;
const BITS = { 4: 32, 6: 128 } as const;

export interface SubnetRow {
  id: string;
  label: string;
  value: string;
}
export interface SubnetData {
  version: Version;
  rows: SubnetRow[];
  notes: string[];
  parts: string[];
}
export interface SubnetOptions {
  /** '0' or one of SPLITS. */
  split?: string;
}

class SubnetError extends Error {
  constructor(
    readonly code: (typeof SUBNET_CODES)[number],
    message: string,
  ) {
    super(message);
  }
}

export function parseIPv4(text: string): bigint | null {
  const parts = text.split('.');
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    // 010 is 8 in some programs and 10 in others, so a leading zero is refused.
    if (!/^(?:0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255) return null;
    value = value * 256n + BigInt(part);
  }
  return value;
}

export function parseIPv6(text: string): bigint | null {
  let source = text;
  const dotted = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(source);
  if (dotted) {
    const v4 = parseIPv4(dotted[2] ?? '');
    if (v4 === null) return null;
    source = `${dotted[1]}${(v4 >> 16n).toString(16)}:${(v4 & 0xffffn).toString(16)}`;
  }
  const halves = source.split('::');
  if (halves.length > 2) return null;
  const groups = (half: string) => (half === '' ? [] : half.split(':'));
  const head = groups(halves[0] ?? '');
  const tail = groups(halves[1] ?? '');
  const missing = 8 - head.length - tail.length;
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null;
  let value = 0n;
  for (const group of [...head, ...Array<string>(missing).fill('0'), ...tail]) {
    if (!/^[\da-f]{1,4}$/i.test(group)) return null;
    value = (value << 16n) + BigInt(`0x${group}`);
  }
  return value;
}

export function formatIPv4(value: bigint): string {
  return [24n, 16n, 8n, 0n].map((shift) => (value >> shift) & 255n).join('.');
}

const groupsOf = (value: bigint) =>
  Array.from({ length: 8 }, (_, i) => ((value >> BigInt(112 - i * 16)) & 0xffffn).toString(16));

/** RFC 5952: lower case, no leading zeros, and the first longest run of zero groups as "::". */
export function formatIPv6(value: bigint): string {
  if (value >> 32n === 0xffffn) return `::ffff:${formatIPv4(value & 0xffffffffn)}`;
  const groups = groupsOf(value);
  let start = -1;
  let length = 1;
  for (let i = 0; i < 8; i++) {
    let end = i;
    while (groups[end] === '0') end++;
    if (end - i > length) [start, length] = [i, end - i];
    if (end > i) i = end;
  }
  if (start < 0) return groups.join(':');
  return `${groups.slice(0, start).join(':')}::${groups.slice(start + length).join(':')}`;
}

const show = (value: bigint, version: Version) =>
  version === 4 ? formatIPv4(value) : formatIPv6(value);

/** Named ranges from the IANA special-purpose registries; first match wins. */
const RANGES: Record<Version, readonly (readonly [cidr: string, name: string])[]> = {
  4: [
    ['255.255.255.255/32', 'Limited broadcast'],
    ['0.0.0.0/8', 'This network (not usable as a destination)'],
    ['10.0.0.0/8', 'Private (RFC 1918)'],
    ['172.16.0.0/12', 'Private (RFC 1918)'],
    ['192.168.0.0/16', 'Private (RFC 1918)'],
    ['100.64.0.0/10', 'Shared by carriers for NAT (RFC 6598)'],
    ['127.0.0.0/8', 'Loopback'],
    ['169.254.0.0/16', 'Link-local'],
    ['192.0.2.0/24', 'Documentation'],
    ['198.51.100.0/24', 'Documentation'],
    ['203.0.113.0/24', 'Documentation'],
    ['198.18.0.0/15', 'Benchmark tests'],
    ['224.0.0.0/4', 'Multicast'],
    ['240.0.0.0/4', 'Reserved'],
  ],
  6: [
    ['::/128', 'Unspecified address'],
    ['::1/128', 'Loopback'],
    ['::ffff:0:0/96', 'IPv4 address in IPv6 form'],
    ['2001:db8::/32', 'Documentation'],
    ['3fff::/20', 'Documentation'],
    ['fc00::/7', 'Unique local (private)'],
    ['fe80::/10', 'Link-local'],
    ['ff00::/8', 'Multicast'],
    ['2000::/3', 'Global unicast (public)'],
  ],
};

function rangeName(network: bigint, prefix: number, version: Version): string {
  let overlaps = false;
  for (const [cidr, name] of RANGES[version]) {
    const [address = '', length = ''] = cidr.split('/');
    const start = (version === 4 ? parseIPv4(address) : parseIPv6(address)) ?? 0n;
    const shift = BigInt(BITS[version] - Math.min(prefix, Number(length)));
    if (network >> shift !== start >> shift) continue;
    if (prefix >= Number(length)) return name;
    overlaps = true;
  }
  if (overlaps) return 'Covers several kinds of address';
  return version === 4 ? 'Public' : 'Reserved';
}

function prefixFromMask(mask: bigint): number | null {
  const inverted = mask ^ 0xffffffffn;
  // Only 0, 1, 3, 7, … are masks: all zeros must be at the end.
  if ((inverted & (inverted + 1n)) !== 0n) return null;
  return 32 - (inverted === 0n ? 0 : inverted.toString(2).length);
}

function parseMask(text: string, version: Version): number {
  if (/^\d{1,3}$/.test(text)) {
    const prefix = Number(text);
    if (prefix <= BITS[version]) return prefix;
    throw new SubnetError(
      'SUBNET_INVALID_MASK',
      `/${prefix} is too long. An IPv${version} prefix goes from /0 to /${BITS[version]}.`,
    );
  }
  const dotted = version === 4 ? parseIPv4(text) : null;
  if (dotted === null)
    throw new SubnetError(
      'SUBNET_INVALID_MASK',
      `"${text.slice(0, 40)}" is not a prefix length${version === 4 ? ' or a mask such as 255.255.255.0' : ''}.`,
    );
  const prefix = prefixFromMask(dotted);
  if (prefix !== null) return prefix;
  const wildcard = prefixFromMask(dotted ^ 0xffffffffn);
  throw new SubnetError(
    'SUBNET_INVALID_MASK',
    wildcard === null
      ? `${text} is not a subnet mask, because its one bits are not all at the start.`
      : `${text} is a wildcard mask. The subnet mask is ${formatIPv4(dotted ^ 0xffffffffn)}.`,
  );
}

const plural = (n: bigint, noun: string) =>
  `${n.toLocaleString('en-US')} ${noun}${n === 1n ? '' : 'es'}`;

export function calculateSubnet(input: string, options: SubnetOptions = {}): EngineResult {
  try {
    const data = calculate(input, Number(options.split ?? '0'));
    return {
      ok: true,
      output: [
        ...data.rows.map((row) => `${row.label}: ${row.value}`),
        ...(data.parts.length ? ['', ...data.parts] : []),
      ].join('\n'),
      data,
      diagnostics: [],
    };
  } catch (error) {
    if (!(error instanceof SubnetError)) throw error;
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: error.code,
          message: error.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
}

function calculate(input: string, split: number): SubnetData {
  const text = input.trim();
  if (!text)
    throw new SubnetError(
      'SUBNET_EMPTY_INPUT',
      'Enter an address with a prefix, such as 192.168.1.10/24.',
    );
  const [addressText = '', maskText = '', ...rest] = text.split(/\s*\/\s*|\s+/);
  const version: Version = addressText.includes(':') ? 6 : 4;
  const address = version === 4 ? parseIPv4(addressText) : parseIPv6(addressText);
  if (address === null || rest.length > 0 || text.length > MAX_INPUT_CHARS) {
    const zero =
      version === 4 && /^\d+(?:\.\d+){3}$/.test(addressText) && /\b0\d/.test(addressText);
    throw new SubnetError(
      'SUBNET_INVALID_ADDRESS',
      zero
        ? `"${addressText.slice(0, 60)}" has a number with a leading zero, which some programs read as octal. Remove the zero.`
        : `"${text.slice(0, 60)}" is not one IPv4 or IPv6 address with a prefix.`,
    );
  }
  if (!maskText)
    throw new SubnetError(
      'SUBNET_NO_MASK',
      `Add the size of the network, for example ${addressText}/${version === 4 ? 24 : 64}.`,
    );
  const prefix = parseMask(maskText, version);
  const bits = BITS[version];
  const size = 1n << BigInt(bits - prefix);
  const network = (address / size) * size;
  const last = network + size - 1n;
  const cidr = `${show(network, version)}/${prefix}`;
  // RFC 3021: both addresses of a /31 are usable. A /32 is one host.
  const hasBroadcast = version === 4 && prefix < 31;
  const usable = hasBroadcast ? size - 2n : size;

  const rows: SubnetRow[] = [
    { id: 'cidr', label: 'Network', value: cidr },
    {
      id: 'hosts',
      label: version === 4 ? 'Usable addresses' : 'Address range',
      value: hasBroadcast
        ? `${show(network + 1n, 4)} to ${show(last - 1n, 4)}`
        : size === 1n
          ? show(network, version)
          : `${show(network, version)} to ${show(last, version)}`,
    },
    ...(hasBroadcast ? [{ id: 'broadcast', label: 'Broadcast', value: show(last, 4) }] : []),
    ...(version === 4
      ? [
          {
            id: 'mask',
            label: 'Subnet mask',
            value: formatIPv4(((1n << 32n) - 1n) ^ (size - 1n)),
          },
          { id: 'wildcard', label: 'Wildcard mask', value: formatIPv4(size - 1n) },
          { id: 'usable', label: 'Usable count', value: usable.toLocaleString('en-US') },
        ]
      : [
          {
            id: 'expanded',
            label: 'Network in full',
            value: groupsOf(network)
              .map((g) => g.padStart(4, '0'))
              .join(':'),
          },
        ]),
    { id: 'total', label: 'Total addresses', value: size.toLocaleString('en-US') },
    { id: 'type', label: 'Type', value: rangeName(network, prefix, version) },
  ];
  if (version === 6 && prefix < 64)
    rows.push({
      id: 'lans',
      label: '/64 networks inside',
      value: (1n << BigInt(64 - prefix)).toLocaleString('en-US'),
    });

  const notes: string[] = [];
  if (address !== network) notes.push(`${show(address, version)} is one address inside ${cidr}.`);
  if (version === 4 && prefix === 31)
    notes.push(
      'A /31 has no broadcast address: both addresses are usable on a link between two routers.',
    );

  return { version, rows, notes, parts: splitParts(network, prefix, version, split, notes) };
}

function splitParts(
  network: bigint,
  prefix: number,
  version: Version,
  split: number,
  notes: string[],
): string[] {
  if (!(SPLITS as readonly number[]).includes(split)) return [];
  const newPrefix = prefix + Math.log2(split);
  if (newPrefix > BITS[version])
    throw new SubnetError(
      'SUBNET_CANNOT_SPLIT',
      `A /${prefix} has only ${plural(1n << BigInt(BITS[version] - prefix), 'address')}, so it cannot be divided into ${split} networks.`,
    );
  const size = 1n << BigInt(BITS[version] - newPrefix);
  notes.push(`Each part is a /${newPrefix} with ${plural(size, 'address')}.`);
  return Array.from({ length: Math.min(split, MAX_LISTED) }, (_, i) => {
    const start = network + BigInt(i) * size;
    return `${show(start, version)}/${newPrefix}`;
  });
}

/** Accepts the plain address, or `value=10.0.0.0/8 split=4` in documentation examples. */
export const engine: Engine<SubnetOptions | undefined> = (input, options) => {
  if (!/(?:^|\s)value=/.test(input)) return calculateSubnet(input, options);
  const { value = '', ...rest } = parseDocConfigInput(input);
  return calculateSubnet(value, rest);
};
