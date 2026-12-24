import { createElement, type ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';

/**
 * Mounts a React workspace into a static placeholder. Astro's own `client:*` islands inject an
 * inline bootstrap <script> and <style> that the strict CSP (script-src/style-src 'self') blocks,
 * so workspaces are mounted from an external, bundled script instead (ADR-036). The placeholder's
 * children are server-rendered, reserve the layout height and are replaced on mount.
 */
export function mountWorkspace(root: HTMLElement, component: ComponentType): Root {
  const mounted = createRoot(root);
  mounted.render(createElement(component));
  return mounted;
}
