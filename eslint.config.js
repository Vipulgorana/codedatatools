// @ts-check
import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';

/** @param {string} name */
const bannedCall = (name) => ({
  selector: `CallExpression[callee.property.name='${name}']`,
  message: `${name} parses markup and is banned (AGENTS R9).`,
});
// One shared list: a later `no-restricted-syntax` entry replaces an earlier one, it does not extend it.
const unsafeHtmlSyntax = [
  {
    selector: 'CallExpression[callee.property.name=/^setAttribute/] > Literal[value=/^srcdoc$/i]',
    message: 'srcdoc renders markup; use HtmlPreviewFrame (ADR-050).',
  },
  bannedCall('insertAdjacentHTML'),
  bannedCall('createContextualFragment'),
  bannedCall('setHTMLUnsafe'),
  bannedCall('parseHTMLUnsafe'),
  {
    selector: "CallExpression[callee.object.name='document'][callee.property.name=/^write(ln)?$/]",
    message: 'document.write is banned (AGENTS R9).',
  },
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message: 'Banned (AGENTS R9).',
  },
  {
    selector: "Property[key.name='dangerouslySetInnerHTML']",
    message: 'Banned (AGENTS R9).',
  },
];

const srcdocAttribute = {
  selector: 'JSXAttribute[name.name=/^srcdoc$/i]',
  message: 'srcdoc renders markup; use HtmlPreviewFrame (ADR-050).',
};

const imageElement = {
  selector: "JSXOpeningElement[name.name='img']",
  message: 'Draw user images only with ImagePreview (ADR-051).',
};

export default defineConfig(
  {
    ignores: [
      'dist/',
      'dist-fixtures/',
      'dist-extension/',
      '.astro/',
      '.wrangler/',
      'node_modules/',
    ],
  },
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
        { property: 'srcdoc', message: 'Use HtmlPreviewFrame (ADR-050).' },
      ],
      'no-restricted-syntax': ['error', ...unsafeHtmlSyntax, srcdocAttribute],
      'astro/no-set-html-directive': 'error',
    },
  },
  // React islands (ADR-004): hooks rules + JSX accessibility (official flat configs).
  { ...reactHooks.configs.flat.recommended, files: ['**/*.tsx'] },
  { ...jsxA11y.configs.recommended, files: ['**/*.tsx'] },
  {
    // SECURITY.md §3: the only permitted set:html — JSON-LD data block fed by serializeJsonLd().
    files: ['src/components/seo/JsonLd.astro'],
    rules: { 'astro/no-set-html-directive': 'off' },
  },
  {
    // ADR-051: one component draws user images, after checking their type and size.
    files: ['src/islands/**/*.tsx'],
    ignores: ['src/islands/workspace/ImagePreview.tsx'],
    rules: {
      'no-restricted-syntax': ['error', ...unsafeHtmlSyntax, srcdocAttribute, imageElement],
    },
  },
  {
    // ADR-050: the only file that may give user HTML to a frame. Every other ban still applies.
    files: ['src/islands/workspace/HtmlPreviewFrame.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...unsafeHtmlSyntax, imageElement] },
  },
);
