// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import cloudflareFiles from './integrations/cloudflare-files.mjs';
import fixtureRoutes from './integrations/fixture-routes.mjs';
import pdfjsFiles from './integrations/pdfjs-files.mjs';
import toolPreloads from './integrations/tool-preloads.mjs';

// Policies: ADR-001 (static), ADR-015 (no trailing slash, file output), ADR-027 (no inlined CSS).
export default defineConfig({
  site: 'https://codedatatools.com',
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
    inlineStylesheets: 'never',
  },
  // Shiki writes style="" attributes, which the CSP blocks (style-src 'self'). Guides use plain code blocks.
  markdown: { syntaxHighlight: false },
  integrations: [
    react(),
    {
      // ADR-036 mounts React from external <script> tags without Astro client:* islands, so in dev
      // mode @astrojs/react's `before-hydration` preamble is skipped unless injected as a page script.
      name: 'codedatatools:dev-react-preamble',
      hooks: {
        'astro:config:setup': ({ command, injectScript }) => {
          if (command === 'dev') injectScript('page', "import '@vitejs/plugin-react/preamble';");
        },
      },
    },
    cloudflareFiles(),
    fixtureRoutes(),
    pdfjsFiles(),
    toolPreloads(),
  ],
  vite: {
    plugins: [tailwindcss()],
    // CSP script-src 'self': never inline processed scripts/assets into HTML (ADR-027).
    build: { assetsInlineLimit: 0 },
  },
});
