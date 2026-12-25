/**
 * Right-click menu, and the handover of the selected text to the site (ADR-100):
 * the text waits in session storage, which the browser keeps in memory, under the ID of the new tab.
 * The tool page in that tab asks for it once, and it is deleted before the answer goes out.
 */
import { ACTIONS, HIDDEN_KEY, cleanSelection, menuEntries, shownActions } from './actions';
import { rememberTool, saveFavorites } from './prefs';
import { SITE } from './site';

interface Waiting {
  slug: string;
  text: string;
}
const keyOf = (tabId: number) => `tab-${tabId}`;

/** One after the other, so that two changes cannot create the same entry twice. */
let menu: Promise<void> = Promise.resolve();
function drawMenu(): void {
  menu = menu.then(async () => {
    const stored = await chrome.storage.local.get(HIDDEN_KEY);
    await chrome.contextMenus.removeAll();
    for (const entry of menuEntries(shownActions(stored[HIDDEN_KEY])))
      chrome.contextMenus.create({ ...entry, contexts: ['selection'] }, () => {
        void chrome.runtime.lastError;
      });
  });
}
chrome.runtime.onInstalled.addListener(drawMenu);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && HIDDEN_KEY in changes) drawMenu();
});

/** Runs in the page with the selection, so it can use nothing from this file. */
function selectedText(): string {
  const field = document.activeElement;
  if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
    const { value, selectionStart, selectionEnd } = field;
    if (selectionStart !== null && selectionEnd !== null && selectionEnd > selectionStart)
      return value.slice(selectionStart, selectionEnd);
  }
  return String(window.getSelection() ?? '');
}

/** Asks the page first: the text that comes with the click has lost its line breaks. */
async function readSelection(
  tabId: number | undefined,
  frameId: number,
  fallback: string,
): Promise<string> {
  if (tabId === undefined || tabId < 0) return fallback;
  try {
    const [frame] = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [frameId] },
      func: selectedText,
    });
    return frame?.result?.trim() ? frame.result : fallback;
  } catch {
    return fallback; // the browser's own pages, PDF files and frames of other sites
  }
}

/** The page can ask before the text is stored, so its question waits for this. */
let opening: Promise<void> = Promise.resolve();

chrome.contextMenus.onClicked.addListener((click, tab) => {
  const action = ACTIONS.find(({ id }) => id === click.menuItemId);
  if (!action) return;
  opening = (async () => {
    const raw = await readSelection(tab?.id, click.frameId ?? 0, click.selectionText ?? '');
    const text = cleanSelection(action.id, raw);
    const opened = await chrome.tabs.create({
      url: `${SITE}/${action.slug}`,
      ...(tab ? { index: tab.index + 1, windowId: tab.windowId } : {}),
    });
    if (opened.id === undefined) return;
    const key = keyOf(opened.id);
    try {
      await chrome.storage.session.set({ [key]: { slug: action.slug, text } satisfies Waiting });
    } catch {
      // Larger than the browser's limit: the page then asks for a copy and paste.
      await chrome.storage.session.set({ [key]: { slug: action.slug, text: '' } });
    }
    await rememberTool(action.id);
  })().catch(() => undefined);
});

async function takeText(sender: MessageSender): Promise<{ text: string } | undefined> {
  await opening;
  if (sender.tab?.id === undefined || !sender.url) return undefined;
  const key = keyOf(sender.tab.id);
  const waiting = (await chrome.storage.session.get(key))[key] as Waiting | undefined;
  if (!waiting) return undefined;
  await chrome.storage.session.remove(key);
  const path = new URL(sender.url).pathname.replace(/\/$/, '');
  return path === `/${waiting.slug}` ? { text: waiting.text } : undefined;
}

chrome.tabs.onRemoved.addListener((tabId) => {
  void chrome.storage.session.remove(keyOf(tabId));
});

chrome.runtime.onMessageExternal.addListener((message, sender, reply) => {
  // The manifest lets only this site in; checking again costs nothing.
  if (!sender.url || new URL(sender.url).origin !== SITE) return false;
  if (typeof message !== 'object' || message === null || !('type' in message)) return false;
  if (message.type === 'take-selection') {
    takeText(sender).then(reply, () => reply(undefined));
    return true;
  }
  if (message.type === 'favorites' && 'ids' in message) void saveFavorites(message.ids);
  return false;
});
