---
definition: Format and beautify CSS stylesheets locally in your browser without altering cascade order, custom properties, comments, or math expressions. CSS Formatter validates balanced braces, parentheses, strings, and comments, and applies consistent indentation (2 spaces, 4 spaces, or tabs) for readable code review.
steps:
  - Paste CSS code into Input CSS, upload a .css file, or click Sample.
  - Choose 2 spaces (default), 4 spaces, or Tab indentation directly from the toolbar.
  - Click Format CSS or press Ctrl/⌘+Enter (or enable Auto-process on input up to 512 KiB).
  - Copy or download the formatted stylesheet.
examples:
  - title: Beautify minified rules, @media blocks, and CSS custom properties
    input: ':root{--gap:1rem;}@media screen and (min-width:768px){.card:hover{margin:calc(1rem - 2px);color:#111;color:#222;}}'
    note: Restores clean block indentation and declaration spacing while keeping duplicate cascade overrides intact.
  - title: Preserve comments and @supports queries verbatim
    input: '/* Grid layout */ @supports (display: grid){.grid{display:grid;gap:12px 16px;}}'
    note: Keeps comment text, @supports conditions, and shorthand spacing unchanged.
options:
  - name: Indent (2 spaces / 4 spaces / Tab)
    description: Controls indentation width for nested at-rules and declaration blocks. Defaults to 2 spaces.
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
    description: 'Input exceeds the 10 MiB CSS Formatter limit.'
  - code: INPUT_TOO_DEEP
    description: 'Block nesting exceeds the 2,500-level limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'Token count exceeds 1,500,000 CSS tokens.'
  - code: OUTPUT_TOO_LARGE
    description: 'Formatted output exceeds the 20 MiB output cap.'
faq:
  - question: Does CSS Formatter sort properties or merge duplicate declarations?
    answer: No. CSS cascade resolution depends directly on source order and intentional fallbacks (for example declaring color twice for progressive enhancement). CSS Formatter strictly preserves declaration and rule order.
  - question: Can it format CSS nesting, @media, @supports, and --custom-properties?
    answer: Yes. Nested selector blocks, container/media/supports at-rules, url(...) literals, calc(), and custom property definitions are formatted deterministically while leaving values intact.
  - question: Is running CSS Formatter twice idempotent?
    answer: Yes. Formatting already-formatted output with the same indent setting produces byte-identical CSS.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Expanding minified production `.css` bundles to inspect rules, selectors, or `@media` breakpoints offline.
- Checking stylesheets for unclosed braces, unclosed strings, or stray parentheses before committing changes.

## Common errors and troubleshooting

- **Unclosed block (`CSS_UNCLOSED_BRACE`):** The reported position is the opening `{` that was never closed, not the end of the file.
- **Unclosed string (`CSS_UNCLOSED_STRING`):** Add the missing quote, often in a `content` or `url()` value.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input limit, `2,500`-level block nesting limit, `1,500,000`-token limit, `20 MiB` output cap).
