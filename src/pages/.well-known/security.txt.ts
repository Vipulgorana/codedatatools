import type { APIRoute } from 'astro';
import { SITE_URL } from '../../seo/site';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Vulnerability reporting contact (RFC 9116, SECURITY.md §9). `Expires` is required and should be
 * less than a year ahead, so it is set at build time and every deploy renews it.
 */
export const GET: APIRoute = () => {
  const expires = new Date(Date.now() + 360 * DAY_MS).toISOString().replace(/\.\d+Z$/, 'Z');
  const lines = [
    'Contact: mailto:security@codedatatools.com',
    `Expires: ${expires}`,
    'Preferred-Languages: en',
    `Canonical: ${SITE_URL}/.well-known/security.txt`,
  ];
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
