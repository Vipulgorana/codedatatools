import { BlockList, isIPv6 } from 'node:net';
import { describe, expect, it } from 'vitest';
import {
  calculateSubnet,
  engine,
  formatIPv6,
  parseIPv4,
  parseIPv6,
  SPLITS,
  type SubnetData,
} from './index';

const rows = (input: string, split = '0') => {
  const result = calculateSubnet(input, { split });
  if (!result.ok) throw new Error(result.diagnostics[0]?.message);
  return Object.fromEntries((result.data as SubnetData).rows.map((r) => [r.id, r.value]));
};
const data = (input: string, split = '0') => calculateSubnet(input, { split }).data as SubnetData;
const problem = (input: string, split = '0') => calculateSubnet(input, { split }).diagnostics[0];

describe('IPv4', () => {
  it('describes a common home network', () => {
    expect(rows('192.168.1.10/24')).toEqual({
      cidr: '192.168.1.0/24',
      hosts: '192.168.1.1 to 192.168.1.254',
      broadcast: '192.168.1.255',
      mask: '255.255.255.0',
      wildcard: '0.0.0.255',
      usable: '254',
      total: '256',
      type: 'Private (RFC 1918)',
    });
    expect(data('192.168.1.10/24').notes).toEqual([
      '192.168.1.10 is one address inside 192.168.1.0/24.',
    ]);
    expect(data('192.168.1.0/24').notes).toEqual([]);
  });

  it('reads masks, spaces and prefixes the same way', () => {
    for (const text of [
      ' 10.9.8.7/20 ',
      '10.9.8.7 / 20',
      '10.9.8.7 255.255.240.0',
      '10.9.8.7/255.255.240.0',
    ])
      expect(rows(text)['cidr']).toBe('10.9.0.0/20');
  });

  it('handles both ends: /0, /31 (RFC 3021) and /32', () => {
    expect(rows('8.8.8.8/0')).toMatchObject({
      cidr: '0.0.0.0/0',
      mask: '0.0.0.0',
      total: '4,294,967,296',
      type: 'Covers several kinds of address',
    });
    expect(rows('10.0.0.5/31')).toMatchObject({ hosts: '10.0.0.4 to 10.0.0.5', usable: '2' });
    expect(rows('10.0.0.5/31')).not.toHaveProperty('broadcast');
    expect(rows('10.0.0.5/32')).toMatchObject({
      hosts: '10.0.0.5',
      usable: '1',
      mask: '255.255.255.255',
    });
  });

  it('agrees with node:net about which addresses are inside', () => {
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31);
    for (let i = 0; i < 400; i++) {
      const address = [0, 0, 0, 0].map(() => next() % 256).join('.');
      const prefix = next() % 31;
      const list = new BlockList();
      list.addSubnet(address, prefix);
      const r = rows(`${address}/${prefix}`);
      const [network = ''] = (r['cidr'] ?? '').split('/');
      const broadcast = r['broadcast'] ?? '';
      expect(list.check(network)).toBe(true);
      expect(list.check(broadcast)).toBe(true);
      const outside = (text: string, step: bigint) => {
        const value = (parseIPv4(text) ?? 0n) + step;
        return value < 0n || value > 0xffffffffn
          ? null
          : [24n, 16n, 8n, 0n].map((s) => (value >> s) & 255n).join('.');
      };
      for (const text of [outside(network, -1n), outside(broadcast, 1n)])
        if (text) expect(list.check(text), `${address}/${prefix} ${text}`).toBe(false);
    }
  });

  it.each([
    ['100.64.1.1/16', 'Shared by carriers for NAT (RFC 6598)'],
    ['127.0.0.1/8', 'Loopback'],
    ['169.254.9.9/32', 'Link-local'],
    ['203.0.113.7/28', 'Documentation'],
    ['239.1.2.3/24', 'Multicast'],
    ['250.0.0.1/24', 'Reserved'],
    ['255.255.255.255/32', 'Limited broadcast'],
    ['172.32.0.1/16', 'Public'],
    ['172.0.0.1/8', 'Covers several kinds of address'],
  ])('names the range of %s', (input, name) => expect(rows(input)['type']).toBe(name));
});

describe('IPv6', () => {
  it('describes a site prefix', () => {
    expect(rows('2001:db8:abcd:12::1/48')).toEqual({
      cidr: '2001:db8:abcd::/48',
      hosts: '2001:db8:abcd:: to 2001:db8:abcd:ffff:ffff:ffff:ffff:ffff',
      expanded: '2001:0db8:abcd:0000:0000:0000:0000:0000',
      total: '1,208,925,819,614,629,174,706,176',
      type: 'Documentation',
      lans: '65,536',
    });
  });

  // Examples and rules from RFC 5952, sections 2 and 4.
  it.each([
    ['2001:0db8:0:0:0:0:2:1', '2001:db8::2:1'],
    ['2001:db8:0:1:1:1:1:1', '2001:db8:0:1:1:1:1:1'],
    ['2001:0:0:1:0:0:0:1', '2001:0:0:1::1'],
    ['2001:db8:0:0:1:0:0:1', '2001:db8::1:0:0:1'],
    ['2001:DB8::AAAA', '2001:db8::aaaa'],
    ['0:0:0:0:0:0:0:0', '::'],
    ['0:0:0:0:0:0:0:1', '::1'],
    ['fe80:0:0:0:0:0:0:0', 'fe80::'],
    ['::ffff:192.0.2.1', '::ffff:192.0.2.1'],
  ])('writes %s as %s', (long, short) => {
    expect(formatIPv6(parseIPv6(long) ?? -1n)).toBe(short);
  });

  it('accepts and refuses the same text as node:net', () => {
    const texts = [
      '::',
      '1::',
      '::1',
      '1:2:3:4:5:6:7:8',
      '1:2:3:4:5:6:7::',
      '::2:3:4:5:6:7:8',
      '1:2:3:4:5:6:7',
      '1:2:3:4:5:6:7:8:9',
      '1::2::3',
      ':1',
      '1:',
      '12345::',
      'g::',
      ':::',
      '1:2:3:4:5:6:7:8::',
      '::1.2.3.4',
      '1.2.3.4::',
      '::1.2.3',
      '::1.2.3.256',
      '1:2:3:4:5:6:1.2.3.4',
    ];
    for (const text of texts) expect(parseIPv6(text) !== null, text).toBe(isIPv6(text));
  });

  it('names private, link-local and public ranges', () => {
    expect(rows('fd12:3456::/48')['type']).toBe('Unique local (private)');
    expect(rows('fe80::1/64')['type']).toBe('Link-local');
    expect(rows('2606:4700::1/64')['type']).toBe('Global unicast (public)');
    expect(rows('::1/128')).toMatchObject({ hosts: '::1', type: 'Loopback', total: '1' });
    expect(rows('4000::/3')['type']).toBe('Reserved');
  });
});

describe('dividing a network', () => {
  it('gives equal parts without gaps', () => {
    expect(data('10.0.0.0/22', '4').parts).toEqual([
      '10.0.0.0/24',
      '10.0.1.0/24',
      '10.0.2.0/24',
      '10.0.3.0/24',
    ]);
    expect(data('10.0.0.0/22', '4').notes).toEqual(['Each part is a /24 with 256 addresses.']);
    expect(data('2001:db8::/48', '256').parts.at(-1)).toBe('2001:db8:0:ff00::/56');
    for (const split of SPLITS)
      expect(new Set(data('10.0.0.0/8', String(split)).parts).size).toBe(split);
  });
  it('refuses more parts than addresses', () => {
    expect(problem('10.0.0.0/31', '4')).toMatchObject({
      code: 'SUBNET_CANNOT_SPLIT',
      message: 'A /31 has only 2 addresses, so it cannot be divided into 4 networks.',
    });
    expect(data('10.0.0.0/31', '2').parts).toEqual(['10.0.0.0/32', '10.0.0.1/32']);
  });
});

describe('refusals', () => {
  it.each([
    ['', 'SUBNET_EMPTY_INPUT', 'Enter an address'],
    ['192.168.1.1', 'SUBNET_NO_MASK', '192.168.1.1/24'],
    ['fe80::1', 'SUBNET_NO_MASK', 'fe80::1/64'],
    ['192.168.1.300/24', 'SUBNET_INVALID_ADDRESS', '192.168.1.300/24'],
    ['192.168.01.1/24', 'SUBNET_INVALID_ADDRESS', 'leading zero'],
    ['example.com/24', 'SUBNET_INVALID_ADDRESS', 'example.com'],
    ['10.0.0.1/24 10.0.0.2/24', 'SUBNET_INVALID_ADDRESS', 'not one'],
    ['10.0.0.1/33', 'SUBNET_INVALID_MASK', '/33 is too long'],
    ['::1/129', 'SUBNET_INVALID_MASK', '/128'],
    ['10.0.0.1/x', 'SUBNET_INVALID_MASK', '"x"'],
    ['10.0.0.1 255.0.255.0', 'SUBNET_INVALID_MASK', 'not all at the start'],
    ['10.0.0.1 0.0.0.255', 'SUBNET_INVALID_MASK', 'The subnet mask is 255.255.255.0.'],
  ])('%j gives %s', (input, code, part) => {
    expect(problem(input)?.code).toBe(code);
    expect(problem(input)?.message).toContain(part);
  });
});

it('reads documentation examples with options', () => {
  const ctx = { progress: () => undefined };
  expect(engine('value=10.0.0.0/23 split=2', undefined, ctx).output).toContain(
    '\n\n10.0.0.0/24\n10.0.1.0/24',
  );
  expect(engine('10.0.0.0/23', { split: '0' }, ctx).output).toMatch(/^Network: 10\.0\.0\.0\/23\n/);
});
