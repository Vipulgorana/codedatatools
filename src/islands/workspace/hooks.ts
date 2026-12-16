import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Controller, WorkspaceState } from '../../workspace/controller';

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

function effectiveDark(): boolean {
  const classes = document.documentElement.classList;
  if (classes.contains('dark')) return true;
  if (classes.contains('light')) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Effective colour scheme: the saved theme class on <html>, else the OS preference (live). */
export function useDarkMode(): boolean {
  const [dark, setDark] = useState(effectiveDark);
  useEffect(() => {
    const update = () => setDark(effectiveDark());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', update);
    update();
    return () => {
      observer.disconnect();
      mq.removeEventListener('change', update);
    };
  }, []);
  return dark;
}
