import { describe, expect, it } from 'vitest';
import { engine, type QrReadData } from './index';

const ctx = { progress: () => undefined };
const read = (input: string) => engine(input, undefined, ctx).data as QrReadData;

describe('qr text', () => {
  it('names the kind and unescapes Wi-Fi fields', () => {
    expect(read('https://example.com/a').kind).toBe('Web address');
    const wifi = read('WIFI:T:WPA;S:Cafe\\;1;P:pa\\:ss;;');
    expect(wifi.rows.find((r) => r.id === 'ssid')?.value).toBe('Cafe;1');
    expect(wifi.rows.find((r) => r.id === 'password')?.value).toBe('pa:ss');
    expect(read('javascript:alert(1)').kind).toBe('Text');
  });
});
