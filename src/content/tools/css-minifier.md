---
definition: Safely compress CSS stylesheets locally in your browser by stripping insignificant whitespace and standard comments while preserving /*! */ license banners, CSS custom properties, @media query spacing, calc() operators, and cascade order. Rules are never merged or reordered, with or without the optional cleanup.
steps:
  - Paste CSS rules into Input CSS, upload a .css file, or click Sample.
  - Keep Safe restructure cleanup unchecked for strict whitespace/comment-only compression, or enable it in Options to also strip empty rule blocks and redundant trailing semicolons.
  - Click Minify CSS or press Ctrl/⌘+Enter (or enable Auto-process on input up to 512 KiB).
  - Verify byte savings and copy or download the minified .min.css file.
examples:
  - title: Safe default whitespace and standard comment removal
    input: |
      /*! Brand UI v1 */
      /* Dev note removed in minified CSS */
      @media screen and (min-width: 768px) {
        .card :hover {
          width: calc(100% - 1rem);
          color: #111;
        }
      }
    note: Strips standard comments and redundant newlines while keeping /*! */ banners, @media keyword spaces, descendant selector spaces, and calc() subtraction spaces.
  - title: Preserving CSS custom properties and cascade fallbacks
    input: ':root { --gap: 1rem; --fallback: ; } .btn { color: #000; color: oklch(0.3 0.1 240); }'
    note: 'Custom property empty fallbacks (--fallback: ;) and stacked fallback declarations stay intact.'
options:
  - name: Safe restructure cleanup (off by default)
    description: Off by default (safe level removes only insignificant whitespace and non-/*! */ comments). When enabled, also removes empty selector {} blocks and redundant semicolons immediately before closing braces while never reordering cascade rules or merging selectors.
errorReference:
  - code: CSS_EMPTY_INPUT
    description: 'Input is empty or contains whitespace only.'
  - code: CSS_UNCLOSED_COMMENT
    description: 'A /* ... */ comment was opened without a matching closing */.'
  - code: CSS_UNCLOSED_STRING
    description: 'A quoted string literal was left unclosed.'
  - code: CSS_UNCLOSED_BRACE
    description: 'One or more opening { braces have no matching closing }.'
  - code: CSS_UNEXPECTED_CLOSE_BRACE
    description: 'Found a closing } brace with no matching opening {.'
  - code: CSS_UNCLOSED_PAREN
    description: 'Unbalanced () or [] bracket inside selectors, functions, or at-rules.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB CSS Minifier limit.'
  - code: INPUT_TOO_DEEP
    description: 'Block nesting exceeds the 2,500-level limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'Token count exceeds 1,500,000 CSS tokens.'
  - code: OUTPUT_TOO_LARGE
    description: 'Minified output exceeds the 20 MiB cap.'
faq:
  - question: What does each compression level remove?
    answer: 'Default mode (restructure off) removes only insignificant whitespace and standard /* ... */ comments while preserving /*! ... */ license comments, custom properties, @media keyword spacing, and all rules verbatim. Enabling Safe restructure cleanup additionally removes empty rule blocks (selector {}) and trailing semicolons before }, without merging selectors or altering cascade order.'
  - question: Why does CSS Minifier preserve spaces inside calc() and @media queries?
    answer: 'CSS requires whitespace on both sides of + and - inside calc(). Without it, calc(100%-1rem) reads -1rem as a negative length with no operator before it, which is invalid. Similarly, removing the space in @media screen and (min-width: 768px) creates an invalid function token and(.'
  - question: Does CSS Minifier verify that its output still parses?
    answer: 'Yes. After building the compressed output, CSS Minifier re-tokenizes the result to confirm balanced syntax before returning it.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Producing deterministic, cascade-safe `.min.css` assets without changing selector specificity or declaration order.
- Preserving `/*! */` copyright headers and CSS custom property blank fallbacks cleanly offline.

## Common errors and troubleshooting

- **Unclosed block (`CSS_UNCLOSED_BRACE`):** Go to the reported `{` and add its closing brace; nothing is minified until the braces balance.
- **A comment is still there:** Comments that start with `/*!` are kept as license banners. Change the opening to `/*` if you want one removed.
- **Empty rules remain:** Turn on **Safe restructure cleanup** in Options to remove them.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input limit, `2,500`-level block nesting limit, `1,500,000`-token limit, `20 MiB` output cap).
