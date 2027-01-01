/**
 * Decides when a tool was used (ADR-126): the visitor put in something of their own and then took the
 * result, or saw it where there is nothing to take. Our sample does not count. Once for each opening
 * of a tool. Only the tool's ID leaves this module; no event here is read for its content.
 */
import { RESULT_ON_PAGE_TOOL_IDS } from '../analytics/config';
import {
  inputSource,
  RESULT_TAKEN_EVENT,
  setInputSource,
  TOOL_USED_EVENT,
} from '../workspace/tool-use';
import { TOOL_OPENED_EVENT } from './analytics';

/** Time for a result to appear. A result that takes longer is noticed when the status changes. */
const SETTLED_MS = 1000;
const EDITOR = '.cm-content, textarea';

export function watchToolUse(): void {
  let isCounted = false;
  let timer = 0;
  const host = () => document.querySelector<HTMLElement>('[data-workspace-mount]');

  const count = (): void => {
    const tool = host()?.dataset['toolId'];
    if (isCounted || !tool) return;
    isCounted = true;
    window.dispatchEvent(new CustomEvent(TOOL_USED_EVENT, { detail: tool }));
  };

  const lookSoon = (): void => {
    if (isCounted || timer || inputSource() !== 'own') return;
    if (!RESULT_ON_PAGE_TOOL_IDS.includes(host()?.dataset['toolId'] ?? '')) return;
    timer = window.setTimeout(() => {
      timer = 0;
      if (inputSource() !== 'own') return;
      if (host()?.querySelector('[data-status="success"]')) count();
    }, SETTLED_MS);
  };
  const own = (): void => {
    setInputSource('own');
    lookSoon();
  };

  /** The element itself: an editor sits in a shadow root, and `target` would only name its host. */
  const inTool = (e: Event): Element | undefined => {
    const path = e.composedPath();
    const mount = host();
    return mount && path[0] instanceof Element && path.includes(mount) ? path[0] : undefined;
  };

  document.addEventListener(
    'click',
    (e) => {
      const label = inTool(e)?.closest('button')?.textContent?.trim() ?? '';
      if (/^(Try a )?sample$/i.test(label)) setInputSource('sample');
    },
    true,
  );
  // In Chrome on Android the editor uses EditContext, which sends no `input`.
  for (const type of ['beforeinput', 'input'])
    document.addEventListener(
      type,
      (e) => {
        const field = inTool(e);
        // A setting that is changed while the sample is open does not make the sample theirs.
        if (field && (inputSource() !== 'sample' || field.closest(EDITOR))) own();
      },
      true,
    );
  document.addEventListener('paste', (e) => inTool(e)?.closest(EDITOR) && own(), true);
  document.addEventListener(
    'change',
    (e) => {
      const field = inTool(e);
      if (field instanceof HTMLInputElement && field.type === 'file' && field.files?.length) own();
    },
    true,
  );
  document.addEventListener(
    'drop',
    // Rows and pages that are moved within a tool are dropped too.
    (e) => inTool(e) && e.dataTransfer?.types.includes('Files') && own(),
    true,
  );

  new MutationObserver(lookSoon).observe(document.getElementById('main') ?? document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-status'],
  });
  window.addEventListener(RESULT_TAKEN_EVENT, () => {
    if (inputSource() !== 'sample') count();
  });
  window.addEventListener(TOOL_OPENED_EVENT, () => {
    window.clearTimeout(timer);
    timer = 0;
    isCounted = false;
    lookSoon();
  });

  // The homepage links to a tool that starts with our sample.
  if (window.location.hash === '#sample') setInputSource('sample');
}
