// Keeps the site's own files that were opened, so that tools also work without a connection
// (ADR-104). Never sees what a visitor types or opens in a tool: that is not part of any request.
// Pages come from the network whenever there is one, so nobody is stuck on an old version.
const PAGES = 'cdt-pages';
const FILES = 'cdt-files';
const LIMITS = { [PAGES]: 200, [FILES]: 500 };
const OFFLINE = '/offline';

const isPage = (path) => !path.slice(path.lastIndexOf('/')).includes('.');
/** The version or a hash is part of the address, so a copy never gets old. */
const isFixed = (path) => /^\/(_astro|pdfjs)\//.test(path);
const isFile = (path) =>
  isFixed(path) ||
  /^\/(fonts|brand|examples)\/|^\/(theme-init\.js|search-index\.json|favicon\.ico)$/.test(path);

/** Without the part after "?", which only campaign links use. */
const keyOf = (path) => (path.length > 1 ? path.replace(/\/$/, '') : path);
const storeOf = (path) => (isPage(path) ? PAGES : isFile(path) ? FILES : null);

async function keep(path, response) {
  const name = storeOf(path);
  if (!name || response.status !== 200 || response.type !== 'basic' || response.redirected) return;
  try {
    const cache = await caches.open(name);
    await cache.put(keyOf(path), response);
    const keys = await cache.keys();
    // The ones kept first go first. A visit brings them back.
    for (const old of keys.slice(0, Math.max(0, keys.length - LIMITS[name])))
      if (new URL(old.url).pathname !== OFFLINE) await cache.delete(old);
  } catch {
    // No room, or storage is blocked. The site works as before.
  }
}

const kept = async (path) => {
  const name = storeOf(path);
  return name ? (await caches.open(name)).match(keyOf(path), { ignoreVary: true }) : undefined;
};

async function fromNetwork(event, path) {
  const response = await fetch(event.request);
  event.waitUntil(keep(path, response.clone()));
  return response;
}

async function answer(event, path) {
  if (isFixed(path)) return (await kept(path)) ?? fromNetwork(event, path);
  try {
    return await fromNetwork(event, path);
  } catch (error) {
    const copy = await kept(path);
    if (copy) return copy;
    if (event.request.mode === 'navigate') {
      const offline = await kept(OFFLINE);
      if (offline) return offline;
    }
    throw error;
  }
}

/** Keeps a page nobody has opened yet, with the styles and scripts that it loads at once. */
async function keepWithParts(path, done = new Set()) {
  if (done.has(path)) return;
  done.add(path);
  const response = (isFixed(path) && (await kept(path))) || (await fetch(path));
  await keep(path, response.clone());
  const parts = [];
  if (isPage(path) || path.endsWith('.js')) {
    const text = await response.text();
    if (isPage(path)) parts.push(...(text.match(/\/_astro\/[\w.-]+\.(?:js|css)/g) ?? []));
    else
      for (const [, name] of text.matchAll(/(?:from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g))
        parts.push(`/_astro/${name}`);
  }
  await Promise.all(parts.map((part) => keepWithParts(part, done)));
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    Promise.all(
      ['/', OFFLINE, '/theme-init.js', '/search-index.json'].map((path) => keepWithParts(path)),
    ),
  );
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { method, url, headers } = event.request;
  const { origin, pathname } = new URL(url);
  // Everything else goes its normal way, analytics included.
  if (method !== 'GET' || origin !== self.location.origin || headers.has('range')) return;
  if (storeOf(pathname)) event.respondWith(answer(event, pathname));
});

/** The first page loads before this worker runs, so it sends the list of its own files. */
self.addEventListener('message', (event) => {
  const paths = Array.isArray(event.data?.keep) ? event.data.keep : [];
  event.waitUntil(
    Promise.all(
      paths
        .filter((path) => typeof path === 'string' && path.startsWith('/') && storeOf(path))
        .map(async (path) => {
          if (!(await kept(path))) await keep(path, await fetch(path));
        }),
    ).catch(() => undefined),
  );
});
