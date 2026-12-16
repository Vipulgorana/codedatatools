import { describe, expect, it } from 'vitest';
import config from '../../astro.config.mjs';

// Guards the build policies other documents depend on (ADR-001, ADR-015, ADR-027, SEO.md §1).
describe('astro.config policies', () => {
  it('builds static output for the canonical host', () => {
    expect(config.output).toBe('static');
    expect(config.site).toBe('https://codedatatools.com');
  });

  it('uses file output without trailing slashes (ADR-015)', () => {
    expect(config.trailingSlash).toBe('never');
    expect(config.build?.format).toBe('file');
  });

  it('never inlines stylesheets so CSP style-src can stay self (ADR-027)', () => {
    expect(config.build?.inlineStylesheets).toBe('never');
  });
});
