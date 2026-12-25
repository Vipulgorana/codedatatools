/**
 * Talks to the browser extension in extension/ (ADR-100). The page asks, the extension answers; a
 * message stays inside the browser, so selected text reaches a tool without the address, storage or a
 * server. In browsers without the extension, `chrome.runtime` does not exist here and nothing is sent.
 */
import { readFavorites } from '../lib/prefs';
import type { Handover } from '../workspace/handover';
import { onPrefsChanged, storage } from './dom';

/**
 * Extension IDs that this site may talk to. The first is the test build, whose ID follows from the
 * public key in scripts/build-extension.mjs. The stores give the published ones theirs: add them here.
 */
export const EXTENSION_IDS: readonly string[] = ['baeafhbifibphagjickijphjoncjickb'];

/** Messages stay inside the browser, so a longer wait means that no answer will come. */
const ANSWER_MS = 1000;

type Send = (id: string, message: unknown, answer: (reply: unknown) => void) => void;
interface PageChrome {
  runtime?: { sendMessage?: Send; lastError?: unknown };
}

function ask(message: unknown): Promise<unknown>[] {
  const runtime = (globalThis as { chrome?: PageChrome }).chrome?.runtime;
  if (!runtime?.sendMessage) return [];
  const send = runtime.sendMessage.bind(runtime);
  return EXTENSION_IDS.map(
    (id) =>
      new Promise((resolve) => {
        window.setTimeout(() => resolve(undefined), ANSWER_MS);
        try {
          send(id, message, (reply) => {
            void runtime.lastError; // reading it tells the browser that "not installed" is expected
            resolve(reply);
          });
        } catch {
          resolve(undefined);
        }
      }),
  );
}

/** What the extension's answer means for the workspace; anything unexpected means nothing. */
export function readAnswer(reply: unknown): Handover | undefined {
  if (typeof reply !== 'object' || reply === null || !('text' in reply)) return undefined;
  if (typeof reply.text === 'string' && reply.text !== '')
    return { texts: [reply.text], selection: 'filled' };
  return { texts: [], selection: 'unread' };
}

/** The text that was selected on another page, if the extension opened this tab for it. */
export async function takeSelection(): Promise<Handover | undefined> {
  const replies = await Promise.all(ask({ type: 'take-selection' }));
  return replies.map(readAnswer).find((given) => given !== undefined);
}

/** Tells the extension which tools have a star, so that its search shows the same list. */
export function shareFavorites(): void {
  let sent: string | undefined;
  const share = () => {
    const ids = readFavorites(storage());
    const now = ids.join();
    if (now === sent) return;
    sent = now;
    ask({ type: 'favorites', ids });
  };
  onPrefsChanged(share);
  share();
}
