/** What a UUID says about itself (RFC 9562): version, variant and, for some versions, its time. */
export interface UuidReading {
  uuid: string;
  version: string;
  variant: string;
  /** ISO 8601, UTC. */
  created?: string;
  details: { label: string; value: string }[];
}

const VERSIONS: Record<number, string> = {
  1: 'time and network address',
  2: 'DCE security',
  3: 'name hashed with MD5',
  4: 'random',
  5: 'name hashed with SHA-1',
  6: 'time, in sortable order',
  7: 'Unix time and random bits',
  8: 'made by custom rules',
};

/** 100-nanosecond steps between 15 October 1582 and 1970. */
const GREGORIAN_OFFSET = 0x01b21dd213814000n;

function fromGregorian(ticks: bigint): string {
  return new Date(Number((ticks - GREGORIAN_OFFSET) / 10_000n)).toISOString();
}

/** Accepts capitals, braces, `urn:uuid:` and a missing or present set of hyphens. */
export function readUuid(input: string): UuidReading | undefined {
  const match =
    /^(?:urn:uuid:)?(\{)?([0-9a-f]{8})(-?)([0-9a-f]{4})\3([0-9a-f]{4})\3([0-9a-f]{4})\3([0-9a-f]{12})(\})?$/i.exec(
      input.trim(),
    );
  if (!match || Boolean(match[1]) !== Boolean(match[8])) return undefined;
  const [a, b, c, d, e] = [2, 4, 5, 6, 7].map((i) => (match[i] ?? '').toLowerCase()) as [
    string,
    string,
    string,
    string,
    string,
  ];
  const uuid = [a, b, c, d, e].join('-');
  const hex = a + b + c + d + e;
  if (/^0+$/.test(hex))
    return { uuid, version: 'Nil UUID (all zeros)', variant: 'None', details: [] };
  if (/^f+$/.test(hex))
    return { uuid, version: 'Max UUID (all ones)', variant: 'None', details: [] };

  const variantBits = Number.parseInt(d.charAt(0), 16);
  const variant =
    variantBits < 8
      ? 'NCS (historic)'
      : variantBits < 12
        ? 'RFC 9562'
        : variantBits < 14
          ? 'Microsoft (historic)'
          : 'Reserved';
  // Only this variant defines the version digit.
  if (variant !== 'RFC 9562') return { uuid, version: 'Not defined', variant, details: [] };

  const number = Number.parseInt(c.charAt(0), 16);
  const name = VERSIONS[number];
  const reading: UuidReading = {
    uuid,
    version: name ? `${number} (${name})` : `${number} (not defined)`,
    variant,
    details: [],
  };
  if (number === 7) reading.created = new Date(Number.parseInt(a + b, 16)).toISOString();
  if (number === 1 || number === 6) {
    const ticks = number === 1 ? c.slice(1) + b + a : a + b + c.slice(1);
    reading.created = fromGregorian(BigInt(`0x${ticks}`));
    reading.details.push(
      { label: 'Clock sequence', value: String(Number.parseInt(d, 16) & 0x3fff) },
      // The multicast bit marks a random value that stands in for a network address.
      {
        label: Number.parseInt(e.slice(0, 2), 16) & 1 ? 'Node (random)' : 'Node (network address)',
        value: e.match(/../g)?.join(':') ?? e,
      },
    );
  }
  return reading;
}
