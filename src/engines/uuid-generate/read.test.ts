import { expect, it } from 'vitest';
import { generateUuidBatch } from './index';
import { readUuid } from './read';

// RFC 9562, appendix A: the same moment, 22 February 2022 14:22:22 (UTC-5), in three versions.
it.each([
  ['C232AB00-9414-11EC-B3C8-9F6BDECED846', /^1 /, '2022-02-22T19:22:22.000Z'],
  ['1EC9414C-232A-6B00-B3C8-9F6BDECED846', /^6 /, '2022-02-22T19:22:22.000Z'],
  ['017F22E2-79B0-7CC3-98C4-DC0C0C07398F', /^7 /, '2022-02-22T19:22:22.000Z'],
])('reads version and time of %s', (uuid, version, created) => {
  const reading = readUuid(uuid);
  expect(reading?.version).toMatch(version);
  expect(reading?.created).toBe(created);
  expect(reading?.uuid).toBe(uuid.toLowerCase());
});

it('shows the clock sequence and node of version 1', () => {
  expect(readUuid('C232AB00-9414-11EC-B3C8-9F6BDECED846')?.details).toEqual([
    { label: 'Clock sequence', value: String(0x33c8) },
    { label: 'Node (random)', value: '9f:6b:de:ce:d8:46' },
  ]);
});

it('reads versions without a time and the special values', () => {
  const v4 = readUuid('919108f7-52d1-4320-9bac-f847db4148a8');
  expect(v4?.version).toBe('4 (random)');
  expect(v4?.created).toBeUndefined();
  expect(readUuid('2ed6657d-e927-568b-95e1-2665a8aea6a2')?.version).toMatch(/^5 .*SHA-1/);
  expect(readUuid('00000000-0000-0000-0000-000000000000')?.version).toMatch(/^Nil/);
  expect(readUuid('ffffffff-ffff-ffff-ffff-ffffffffffff')?.version).toMatch(/^Max/);
  expect(readUuid('919108f7-52d1-4320-cbac-f847db4148a8')?.variant).toMatch(/^Microsoft/);
});

it('accepts the usual spellings and nothing else', () => {
  const uuid = '919108f7-52d1-4320-9bac-f847db4148a8';
  for (const text of [`{${uuid}}`, `urn:uuid:${uuid}`, uuid.replaceAll('-', ''), ` ${uuid} `])
    expect(readUuid(text)?.uuid, text).toBe(uuid);
  for (const text of ['', 'x', uuid.slice(1), `{${uuid}`, uuid.replace('-', ''), `${uuid}0`])
    expect(readUuid(text), text).toBeUndefined();
});

it('reads back the time of a generated v7', () => {
  const batch = generateUuidBatch({ version: 'v7', count: 1 }, () => 1_700_000_000_123);
  expect(readUuid(batch.ok ? (batch.items[0] ?? '') : '')?.created).toBe(
    '2023-11-14T22:13:20.123Z',
  );
});
