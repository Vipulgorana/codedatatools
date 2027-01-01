import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import type { Controller, WorkspaceState } from '../../workspace/controller';
import { provideInput, take, type Handover } from '../../workspace/handover';

export function useWorkspaceState(controller: Controller): WorkspaceState {
  return useSyncExternalStore(controller.subscribe, controller.getState, controller.getState);
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/** A big screen, where the explanations of settings fit beside them (ADR-123). */
export const useRoomy = () => useMediaQuery('(min-width: 1024px) and (min-height: 840px)');

function isDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

/** Whether the dark theme is on, followed live from the class on <html> (ADR-064). */
export function useDarkMode(): boolean {
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const update = () => setDark(isDark());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    update();
    return () => observer.disconnect();
  }, []);
  return dark;
}

/** Starts with the text that another tool handed over, if there is one (ADR-073). */
export function useHandover(workspace: {
  getTexts: () => readonly string[];
  /** Called once, when the editors are ready. */
  receive: (given: Handover) => void;
  /** Called after the workspace has taken in the text. */
  run: (given: Handover) => void;
}): void {
  const latest = useRef(workspace);
  const [received, setReceived] = useState<Handover>();
  useEffect(() => {
    latest.current = workspace;
  });
  useEffect(() => {
    const stopProviding = provideInput(() => ({ texts: latest.current.getTexts() }));
    const given = take();
    if (!given) return stopProviding;
    latest.current.receive(given);
    setReceived(given);
    return stopProviding;
  }, []);
  // In the render that follows, so that `run` sees the revision number of the new text.
  useEffect(() => {
    if (received) latest.current.run(received);
  }, [received]);
}

/** Tells the way back which files the tool holds, so that Back brings them again (ADR-102). */
export function useProvidedFiles(getFiles: () => readonly File[]): void {
  const latest = useRef(getFiles);
  useEffect(() => {
    latest.current = getFiles;
  });
  useEffect(() => provideInput(() => ({ texts: [], files: latest.current() })), []);
}

/** For tools with one text in their state: starts with a text that was handed over (ADR-103). */
export function useGivenText(text: string, setText: (text: string) => void): void {
  useHandover({
    getTexts: () => [text],
    receive: ({ texts }) => {
      if (texts[0]) setText(texts[0]);
    },
    run: () => undefined,
  });
}

/**
 * Scrolls a new result into view when it was asked for with a button and starts low on the screen,
 * where the visitor would not see that anything happened.
 */
export function useRevealResult(
  target: RefObject<HTMLElement | null>,
  asked: RefObject<boolean>,
  ready: boolean,
) {
  useEffect(() => {
    const element = target.current;
    if (!ready || !asked.current || !element) return;
    asked.current = false;
    if (element.getBoundingClientRect().top < window.innerHeight * 0.4) return;
    // The whole card goes up to the header, so that its controls stay in one piece above the result.
    // A strip of them left showing below the header would be a target too small to press.
    const header = document.querySelector('header');
    const covered =
      header && getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
    const top = (element.closest('.cdt-card') ?? element).getBoundingClientRect().top - covered;
    window.scrollBy({ top, behavior: 'instant' });
  }, [target, asked, ready]);
}

/** Where the arrow keys already mean something: moving a cursor or choosing a value. */
const OWNS_ARROWS =
  'textarea, select, [contenteditable="true"], dialog, input:not([type="checkbox"])';

/**
 * Up and down arrows step through the differences of a comparison (DESIGN.md §5.6b), while the
 * result is on the screen and the focus is on the page or in the tool. Elsewhere they scroll.
 */
export function useArrowSteps(
  target: RefObject<HTMLElement | null>,
  total: number,
  step: (delta: -1 | 1) => void,
) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const result = target.current;
      const from = e.target;
      if (!result || total === 0 || !(from instanceof Element)) return;
      if (from !== document.body && !result.closest('[data-workspace]')?.contains(from)) return;
      if (from.closest(OWNS_ARROWS)) return;
      const box = result.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= window.innerHeight * 0.75) return;
      e.preventDefault();
      step(e.key === 'ArrowUp' ? -1 : 1);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
}
