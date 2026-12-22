---
definition: Count words, Unicode grapheme characters, characters excluding whitespace, exact UTF-8 byte length, lines, paragraphs, approximate sentences, and estimated reading time locally in your browser. Word Counter uses Intl.Segmenter so accented letters, multi-codepoint ZWJ emoji sequences, and non-spaced CJK text count accurately rather than relying on UTF-16 string length.
steps:
  - Paste text into Input text, upload a .txt/.md file, or click Sample.
  - Click Count Words (or enable Auto-count on input for text up to 512 KiB).
  - Inspect all eight metrics in the Metrics panel, then Copy summary or Download JSON.
examples:
  - title: Prose, paragraphs, CJK words, and ZWJ emoji grapheme clusters
    input: |
      Launch notes 🚀: 👨‍👩‍👧‍👦 café é.

      日本語の文章テスト。
    note: Counts 👨‍👩‍👧‍👦 and decomposing é as 1 grapheme cluster each, segments CJK words without spaces, and computes exact UTF-8 byte length.
  - title: Single-paragraph English summary
    input: 'Fast, browser-local word counting without external network requests.'
    note: Reports exact word, character, byte, line, sentence, and ~200 WPM reading-time figures.
options:
  - name: Auto-count on input (off by default)
    description: Counts automatically after typing on inputs up to 512 KiB; larger files run cleanly in a background Web Worker when you click Count Words.
errorReference:
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB Word Counter limit.'
faq:
  - question: Why does Word Counter report graphemes instead of JavaScript String.length?
    answer: JavaScript String.length counts UTF-16 code units, so a single emoji like 👨‍👩‍👧‍👦 counts as 11 and accented café can vary by Unicode normalization form. Intl.Segmenter grapheme granularity counts perceived user characters accurately.
  - question: How are CJK languages, sentences, and reading time measured?
    answer: Word and sentence boundaries use browser-native Intl.Segmenter root rules, which segment Chinese/Japanese/Thai words without spaces; sentence boundaries are explicitly marked approximate due to abbreviations like "e.g." or "Dr.". Reading time assumes 200 words per minute.
  - question: How is paragraph count defined?
    answer: Paragraphs count non-whitespace text blocks separated by one or more blank lines.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Checking UTF-8 byte budgets, multi-script CJK character limits, and social/UI grapheme constraints cleanly offline.
- Auditing document word counts, paragraph counts, and approximate reading time without uploading drafts.

## Common errors and troubleshooting

- **The count differs from your word processor:** Word boundaries follow Unicode rules, and many editors split on spaces only, so hyphenated words and CJK text can give different totals.
- **Input rejected (`INPUT_TOO_LARGE`):** Split files above `10 MiB` and add the totals together.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input cap).
