import { readdirSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

/**
 * Every test fails on CSP violations, uncaught page errors and console errors, and on any request
 * to a third-party origin (SECURITY.md §2/§8).
 */
export const test = base.extend<{ guard: undefined }>({
  guard: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = [];
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          (window as unknown as { __csp: string[] }).__csp ??= [];
          (window as unknown as { __csp: string[] }).__csp.push(
            `${e.violatedDirective} ${e.blockedURI}`,
          );
        });
      });
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
      page.on('console', (m) => {
        // HTTP/2 and HTTP/3 send no reason phrase, so a deployed host gives "404 ()".
        // HTML Viewer's frame allows no scripts (ADR-050), so the script injected above is refused there.
        if (/^Blocked script execution in 'about:srcdoc' because .* sandboxed/.test(m.text()))
          return;
        if (m.type() === 'error' && !/404 \((Not Found)?\)/.test(m.text()))
          problems.push(`console: ${m.text()}`);
      });
      const ownHosts = ['localhost', '127.0.0.1', new URL(baseURL ?? 'http://localhost').hostname];
      page.on('request', (r) => {
        const url = new URL(r.url());
        if (!ownHosts.includes(url.hostname) && url.protocol.startsWith('http'))
          problems.push(`third-party request: ${r.url()}`);
      });
      await use(undefined);
      const csp = await page
        .evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])
        .catch(() => []);
      expect([...problems, ...csp.map((c) => `CSP: ${c}`)], `on ${baseURL}`).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Every guide, so a new one is tested without being listed here. */
export const GUIDES = readdirSync('src/content/guides')
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/guides/${file.replace('.md', '')}`);

export const PAGES = [
  '/',
  '/tools',
  '/json-tools',
  '/json-minifier',
  '/regex-tester',
  '/uuid-generator',
  '/markdown-viewer',
  '/xml-viewer',
  '/number-base-converter',
  '/json-schema-validator',
  '/guides',
  ...GUIDES,
  '/privacy',
  '/terms',
  '/about',
  '/contact',
  '/no-such-page',
] as const;
