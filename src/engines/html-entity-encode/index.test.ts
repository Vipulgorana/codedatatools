import { describe, expect, it } from 'vitest';
import { engine } from './index';
import { engine as decode } from '../html-entity-decode';

const noopCtx = { progress: () => undefined };

describe('html-entity-encode', () => {
  it('encodes only minimal 5 HTML syntax characters by default without double-decoding input', () => {
    const res = engine(`<div class="a" data-x='b'>AT&T &amp;</div>`, undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe(
      '&lt;div class=&quot;a&quot; data-x=&#39;b&#39;&gt;AT&amp;T &amp;amp;&lt;/div&gt;',
    );
  });

  it('encodes all non-ASCII code points (including astral emoji) cleanly in numeric decimal and hex modes', () => {
    const dec = engine('café — 🚀 & <tag>', { mode: 'non-ascii-numeric' }, noopCtx);
    expect(dec.ok).toBe(true);
    expect(dec.output).toBe('caf&#233; &#8212; &#128640; &amp; &lt;tag&gt;');

    const hex = engine('café — 🚀', { mode: 'non-ascii-numeric', numericFormat: 'hex' }, noopCtx);
    expect(hex.ok).toBe(true);
    expect(hex.output).toBe('caf&#xe9; &#x2014; &#x1f680;');
  });

  it('uses canonical WHATWG named entities where available and numeric fallback for others', () => {
    const named = engine('© 2026 — 10 € & <tag> 🚀', { mode: 'named' }, noopCtx);
    expect(named.ok).toBe(true);
    expect(named.output).toBe('&copy; 2026 &mdash; 10 &euro; &amp; &lt;tag&gt; &#128640;');
  });

  it('rejects unpaired UTF-16 surrogates with exact position diagnostics', () => {
    const bad = engine('ok\uD83Dbad', undefined, noopCtx);
    expect(bad.ok).toBe(false);
    expect(bad.diagnostics[0]).toMatchObject({
      code: 'INPUT_INVALID_UNICODE',
      offset: 2,
      line: 1,
      column: 3,
    });
  });

  it('round-trips arbitrary valid Unicode strings cleanly through html-entity-decode across all modes', () => {
    let seed = 0x1a2b3c4d;
    const rand = (n: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };
    const pool = ['a', '<', '>', '&', '"', "'", 'é', '©', '—', '€', '日', '🚀', ' ', '\n'];
    const modes = ['minimal', 'non-ascii-numeric', 'named'] as const;
    for (let i = 0; i < 150; i++) {
      let s = '';
      const len = 1 + rand(24);
      for (let j = 0; j < len; j++) s += pool[rand(pool.length)];
      const mode = modes[rand(modes.length)] ?? 'minimal';
      const numericFormat = rand(2) === 0 ? 'decimal' : 'hex';
      const enc = engine(s, { mode, numericFormat }, noopCtx);
      expect(enc.ok).toBe(true);
      const dec = decode(enc.output ?? '', undefined, noopCtx);
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(s);
    }
  });
});
