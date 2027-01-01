/**
 * Starts the workspace of a tool page, and lets another tool take over the page without a page load
 * (ADR-073). The other tool's own page is fetched and its content replaces the current one, so title,
 * address and documentation always belong to the tool that is shown. Text and files stay in memory.
 */
import { createElement } from 'react';
import type { Root } from 'react-dom/client';
import { mountWorkspace } from '../islands/workspace/mount';
import { workspaceLoaders } from '../islands/workspace/registry';
import { initShareButton } from '../lib/share';
import {
  currentInput,
  offer,
  openInTool,
  setOpener,
  setTargets,
  type Handover,
  type OpenTarget,
} from '../workspace/handover';
import { setInputSource } from '../workspace/tool-use';
import { TOOL_OPENED_EVENT } from './analytics';
import { takeSelection } from './extension';
import { recordToolVisit } from './favorites';
import { watchToolUse } from './tool-use';

const HOST = '[data-workspace-mount]';
/** The parts of <head> that describe one page. */
const PAGE_HEAD =
  'meta[name="description"], meta[name="robots"], meta[property^="og:"], meta[name^="twitter:"], ' +
  'link[rel="canonical"], script[type="application/ld+json"]';

let root: Root | undefined;
let shownPath = '';
/** Position in the browser history. Only this number is written there; the inputs stay here. */
let step = 0;
const inputs = new Map<number, ReturnType<typeof currentInput>>();
/** A newer request replaces one that is still loading. */
let request = 0;

const stepOf = (state: unknown): number => {
  const value = (state as { cdtStep?: unknown } | null)?.cdtStep;
  return typeof value === 'number' ? value : 0;
};

/** Loads the code first, so that the new workspace appears at once. */
async function prepare(host: HTMLElement): Promise<() => void> {
  const { toolId = '', name = '', slug = '', sample = '', openIn } = host.dataset;
  const Component = await workspaceLoaders[toolId]?.();
  return () => {
    setTargets(openIn ? (JSON.parse(openIn) as OpenTarget[]) : []); // our own page's list
    if (Component)
      root = mountWorkspace(host, () => createElement(Component, { name, slug, sample }));
  };
}

/** Returns false when a newer request came first. */
async function show(
  path: string,
  given: Handover | undefined,
  enter: () => void,
): Promise<boolean> {
  const mine = ++request;
  const response = await fetch(path, { credentials: 'same-origin' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  const main = document.getElementById('main');
  const nextMain = page.getElementById('main');
  const nextHost = nextMain?.querySelector<HTMLElement>(HOST);
  if (!main || !nextMain || !nextHost) throw new Error('Not a tool page.');
  const start = await prepare(nextHost);
  if (mine !== request) return false;

  enter();
  const top = main.querySelector(HOST)?.getBoundingClientRect().top ?? 0;
  root?.unmount();
  document.title = page.title;
  for (const old of document.head.querySelectorAll(PAGE_HEAD)) old.remove();
  document.head.append(...page.head.querySelectorAll(PAGE_HEAD));
  const analytics = document.querySelector<HTMLElement>('[data-analytics]');
  const canonical = page.querySelector<HTMLElement>('[data-analytics]')?.dataset['canonical'];
  if (analytics && canonical) analytics.dataset['canonical'] = canonical;
  main.replaceChildren(...nextMain.childNodes);
  // The editors stay where they were on the screen.
  if (given?.from) window.scrollBy(0, nextHost.getBoundingClientRect().top - top);

  if (!given?.texts?.some(Boolean) && !given?.files?.length) setInputSource('none');
  offer(given);
  start();
  shownPath = path;
  initShareButton();
  recordToolVisit();
  window.dispatchEvent(new Event(TOOL_OPENED_EVENT));
  return true;
}

let isReady = false;
/** Lets the page change in place, and brings earlier tools back with the buttons of the browser. */
function follow(): void {
  if (isReady) return;
  isReady = true;
  watchToolUse();
  shownPath = window.location.pathname;
  step = stepOf(window.history.state);

  setOpener(async (slug, given) => {
    const path = `/${slug}`;
    await show(path, given, () => {
      inputs.set(step, currentInput());
      step += 1;
      for (const old of inputs.keys()) if (old >= step) inputs.delete(old);
      window.history.pushState({ cdtStep: step }, '', path);
    });
  });

  window.addEventListener('popstate', (e) => {
    const path = window.location.pathname;
    if (path === shownPath) return; // a link to a heading of this page
    const target = stepOf(e.state);
    show(path, inputs.get(target) ?? { texts: [] }, () => {
      inputs.set(step, currentInput());
      step = target;
    }).catch(() => window.location.reload());
  });
}

export function startWorkspace(): void {
  const host = document.querySelector<HTMLElement>(HOST);
  if (!host) return;
  follow();
  void begin(host);
}

/** Starts the tool as soon as its code is there. An answer of the extension may come later. */
async function begin(host: HTMLElement): Promise<void> {
  const mine = request;
  let given: Handover | undefined;
  const selection = takeSelection().then((answer) => {
    if (answer) setInputSource('own');
    return (given = answer);
  });
  const start = await prepare(host);
  if (mine !== request) return;
  offer(given);
  start();
  if (given || !(await selection) || mine !== request) return;
  root?.unmount();
  offer(given);
  start();
}

/** Opens a tool from a page without one, such as the homepage. Back loads that page again. */
export async function openFromHere(slug: string, given: Handover): Promise<void> {
  follow();
  setInputSource('own');
  await openInTool(slug, given);
  window.scrollTo(0, 0);
  document.getElementById('main')?.focus({ preventScroll: true });
}
