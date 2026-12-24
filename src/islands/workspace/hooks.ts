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
