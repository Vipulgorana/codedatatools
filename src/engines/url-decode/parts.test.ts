import { expect, it } from 'vitest';
import { engine } from './index';
import { readUrlParts } from './parts';

it('splits an address before it decodes', () => {
  const parts = readUrlParts(
    'https://ada%40x:pw@shop.example:8443/caf%C3%A9/menu?q=a%26b&next=https%3A%2F%2Fx.io%2F%3Fy%3D1&flag&q=2#part%201',
    false,
  );
  expect(parts?.address).toEqual([
    { label: 'Scheme', value: 'https' },
    { label: 'User', value: 'ada@x:pw' },
    { label: 'Host', value: 'shop.example' },
    { label: 'Port', value: '8443' },
    { label: 'Path', value: '/café/menu' },
    { label: 'Fragment', value: 'part 1' },
  ]);
  expect(parts?.params).toEqual([
    { name: 'q', value: 'a&b' },
    { name: 'next', value: 'https://x.io/?y=1' },
    { name: 'flag', value: '' },
    { name: 'q', value: '2' },
  ]);
});

it('reads IPv6 hosts and query strings alone, and follows the + option', () => {
  expect(readUrlParts('http://[::1]:80/', false)?.address).toContainEqual({
    label: 'Host',
    value: '[::1]',
  });
  expect(readUrlParts('?a=1+2&b=3', true)?.params).toEqual([
    { name: 'a', value: '1 2' },
    { name: 'b', value: '3' },
  ]);
  expect(readUrlParts('a=1+2', false)?.params).toEqual([{ name: 'a', value: '1+2' }]);
});

it('leaves other text alone', () => {
  for (const text of ['', 'caf%C3%A9', 'a b=c', 'see https://x.io', 'https://x.io\nhttps://y.io'])
    expect(readUrlParts(text, false), text).toBeUndefined();
  const ctx = { progress: () => undefined };
  expect(engine('caf%C3%A9', undefined, ctx).data).toBeUndefined();
  expect(engine('a=%C3%A9', undefined, ctx).data).toEqual({
    address: [],
    params: [{ name: 'a', value: 'é' }],
  });
});
