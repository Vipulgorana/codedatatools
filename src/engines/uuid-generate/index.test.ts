import { describe, expect, it, vi } from 'vitest';
import { engine, generateUuidBatch } from './index';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UUID_V7_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('UUID Generator', () => {
  it('generates RFC 9562 UUID v4 with version 4 and variant 1 bits without Math.random', () => {
    const mathSpy = vi.spyOn(Math, 'random');
    const res = generateUuidBatch({ version: 'v4', count: 25 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.items).toHaveLength(25);
    expect(new Set(res.items).size).toBe(25);
    for (const u of res.items) {
      expect(u).toMatch(UUID_V4_RE);
    }
    expect(mathSpy).not.toHaveBeenCalled();
    mathSpy.mockRestore();
  });

  it('generates RFC 9562 UUID v7 strictly monotonic within a 1000-item batch at a constant timestamp', () => {
    const fixedClock = () => 1_735_000_123_456;
    const res = generateUuidBatch({ version: 'v7', count: 1_000 }, fixedClock);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.items).toHaveLength(1_000);
    for (let i = 0; i < res.items.length; i++) {
      const cur = res.items[i] ?? '';
      expect(cur).toMatch(UUID_V7_RE);
      if (i > 0) {
        const prev = res.items[i - 1] ?? '';
        expect(cur > prev).toBe(true);
      }
    }
  });

  it('supports uppercase, hyphen-free formatting, and doc config inputs', () => {
    const res = engine('version=v7 count=3 uppercase=true hyphens=false', undefined, {
      progress: () => undefined,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const lines = (res.output ?? '').split('\n');
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).toMatch(/^[0-9A-F]{12}7[0-9A-F]{3}[89AB][0-9A-F]{15}$/);
    }
  });

  it('rejects out-of-range counts cleanly', () => {
    expect(generateUuidBatch({ count: 0 }).ok).toBe(false);
    expect(generateUuidBatch({ count: 1001 }).ok).toBe(false);
    expect(generateUuidBatch({ count: 2.5 }).ok).toBe(false);
  });
});
