---
definition: Convert identifiers, headings, and multi-line lists locally between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, and CONSTANT_CASE. Built on Unicode Intl.Segmenter word boundaries plus acronym and digit splitting rules so identifiers such as HTTPServer or v2API_config divide cleanly without locale-specific surprises.
steps:
  - Paste text or identifiers into Input text, upload a file, or click Sample.
  - Choose one of the nine target styles from Case style on the toolbar (default camelCase).
  - Click Convert Case or press Ctrl/⌘+Enter (or enable Auto-process on input up to 512 KiB).
  - Copy or download converted.txt directly.
examples:
  - title: Split mixed acronyms, camel boundaries, and digits line by line
    input: |
      HTTPServer v2API_config
      userProfileUrl
    note: Splits acronyms before lowercase runs (HTTPServer -> http + server), digit transitions (v2API -> v + 2 + api), and processes each line independently.
  - title: Convert plain prose phrases cleanly
    input: 'max retry count_limit'
    note: Produces camelCase identifiers by lowercasing the first token and capitalizing subsequent tokens.
options:
  - name: Case style
    description: Select UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, or CONSTANT_CASE. Programming identifier modes process each line separately and preserve newlines.
errorReference:
  - code: CASE_EMPTY_INPUT
    description: 'Enter or paste text to convert.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB Case Converter limit.'
faq:
  - question: How does Case Converter split acronyms such as HTTPServer or XMLHttpRequest?
    answer: 'Using Intl.Segmenter root word segmentation combined with Unicode case-transition detection: a split occurs between lowercase and uppercase (aB), before an uppercase letter followed by lowercase inside an uppercase run (HTTPServer -> HTTP + Server), and at letter-digit transitions.'
  - question: Why is case mapping locale-independent by default?
    answer: 'Turkish casing rules uppercase "i" to "İ" and lowercase "I" to "ı", which breaks ASCII code identifiers like "id" or "index". Case Converter uses standard locale-independent Unicode case mapping by default while keeping non-Latin caseless scripts (such as CJK) unchanged.'
  - question: Does Title Case or Sentence case alter multi-line formatting?
    answer: 'UPPERCASE, lowercase, Title Case, and Sentence case preserve spaces and punctuation. Identifier modes (camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE) normalize separators per line while preserving line breaks.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Refactoring variable names, JSON field keys, CSS variables, or environment constants across lines (`CONSTANT_CASE`, `snake_case`, `kebab-case`).
- Standardizing prose titles or sentences offline.

## Common errors and troubleshooting

- **Acronyms lose their capitals:** Title Case and Sentence case lowercase the rest of each word, so `HTTPServer` becomes `Httpserver`. Restore acronyms by hand afterwards.
- **Punctuation disappears:** Identifier styles keep only words and digits. Use Title Case, Sentence case, UPPERCASE or lowercase when punctuation must stay.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `16 KiB`, `30 s` timeout, `10 MiB` input cap).
