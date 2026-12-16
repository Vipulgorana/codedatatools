// @ts-check
import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';

export default defineConfig(
  { ignores: ['dist/', 'dist-fixtures/', '.astro/', '.wrangler/', 'node_modules/'] },
  js.configs.recommended,
  tseslint.configs.strict,
  astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // SECURITY.md §3 / AGENTS R9: no unsafe HTML or dynamic code with user data.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Use textContent or DOM APIs (AGENTS R9).' },
        { property: 'outerHTML', message: 'Use DOM APIs (AGENTS R9).' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
          message: 'insertAdjacentHTML is banned (AGENTS R9).',
        },
      ],
      'astro/no-set-html-directive': 'error',
    },
  },
  // React islands (ADR-004): hooks rules + JSX accessibility (official flat configs).
  { ...reactHooks.configs.flat.recommended, files: ['**/*.tsx'] },
  { ...jsxA11y.configs.recommended, files: ['**/*.tsx'] },
  {
    files: ['**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Banned (AGENTS R9).',
        },
      ],
    },
  },
  {
    // SECURITY.md §3: the only permitted set:html — JSON-LD data block fed by serializeJsonLd().
    files: ['src/components/seo/JsonLd.astro'],
    rules: { 'astro/no-set-html-directive': 'off' },
  },
);
