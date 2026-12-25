/** Offline use (ADR-104): starts the worker in public/sw.js, and lists what it has kept. */
import { el } from './dom';

const PAGES = 'cdt-pages';
const CACHES = [PAGES, 'cdt-files'];

export function initOffline(): void {
  const workers = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  if (!workers || !import.meta.env.PROD) return;
  const start = async () => {
    const isFirst = !workers.controller;
    await workers.register('/sw.js');
    if (!isFirst) return;
    const { active } = await workers.ready;
    const files = performance
      .getEntriesByType('resource')
      .map((entry) => new URL(entry.name))
      .filter((url) => url.origin === window.location.origin)
      .map((url) => url.pathname);
    active?.postMessage({ keep: [window.location.pathname, ...new Set(files)] });
  };
  // After the page has loaded, so that keeping files never slows down opening it.
  const later = () => window.setTimeout(() => void start().catch(() => undefined), 1000);
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
}

/** How many pages are kept for offline use. */
export async function countKept(): Promise<number> {
  if (!('caches' in window) || !(await caches.has(PAGES))) return 0;
  return (await (await caches.open(PAGES)).keys()).length;
}

export async function forgetKept(): Promise<void> {
  if (!('caches' in window)) return;
  const registration = await navigator.serviceWorker?.getRegistration();
  await registration?.unregister();
  await Promise.all(CACHES.map((name) => caches.delete(name)));
}

/** The page for an address that was never opened: links to those that were. */
export async function listKept(host: HTMLElement): Promise<void> {
  if (!('caches' in window)) return;
  const cache = await caches.open(PAGES);
  const links: { path: string; title: string }[] = [];
  for (const { url } of await cache.keys()) {
    const path = new URL(url).pathname;
    const html = await (await cache.match(url))?.text();
    if (!html?.includes('data-workspace-mount')) continue;
    const page = new DOMParser().parseFromString(html, 'text/html');
    const title = page.querySelector('h1')?.textContent?.trim();
    if (title) links.push({ path, title });
  }
  if (links.length === 0) return;
  links.sort((a, b) => a.title.localeCompare(b.title));
  host.replaceChildren(
    el('h2', { class: 'text-headline-md' }, 'Tools kept on this device'),
    el(
      'ul',
      { class: 'flex flex-wrap gap-x-lg gap-y-sm' },
      ...links.map(({ path, title }) =>
        el('li', {}, el('a', { href: path, class: 'text-primary underline' }, title)),
      ),
    ),
  );
  host.hidden = false;
}
