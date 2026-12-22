---
definition: Compare two plain-text snippets or files locally using a linear-space Myers sequence diff algorithm. Inspect changes line by line, word by word, or character by character with optional whitespace and case insensitivity. Displays side-by-side columns on desktop screens, unified blocks on smaller viewports, and escapes every displayed diff token cleanly as plain text.
steps:
  - Paste or upload text into Original text and Modified text, or click Sample pair.
  - Choose Line (default), Word, or Character granularity, and toggle Ignore whitespace or Ignore case if needed.
  - Click Compare Text or press Ctrl/⌘+Enter.
  - Step between edits with Previous diff / Next diff, or Copy diff / Download changes.diff.
examples:
  - title: Line-level comparison of configuration notes
    input: |
      {"left":"version: 1.0.0\nmode: local\n","right":"version: 1.2.0\nmode: local\ndiff: enabled\n"}
    note: Pairs modified adjacent deletions and insertions into readable changed rows while preserving original line numbers.
  - title: Word-level prose comparison
    input: |
      {"left":"The quick brown fox jumps.","right":"The fast brown fox leaps.","granularity":"word"}
    note: Highlights only the replaced words using non-color badges and inline delimiters.
options:
  - name: Granularity (Line / Word / Character)
    description: Diffs line-by-line (up to 25,000 lines per side), word-by-word via Intl.Segmenter (up to 25,000 tokens per side), or grapheme character-by-character (up to 12,000 graphemes per side).
  - name: Ignore whitespace & Ignore case
    description: Normalizes whitespace or casing when matching tokens while continuing to display your original text untouched.
  - name: Auto-compare (off by default)
    description: Recomputes differences after edits up to 256 KiB; larger comparisons run in a background Web Worker when you click Compare Text.
errorReference:
  - code: INPUT_TOO_LARGE
    description: 'Combined left and right inputs exceed the 2 MiB Text Diff limit.'
  - code: DIFF_INPUT_TOO_LARGE_FOR_GRANULARITY
    description: 'Token count exceeds the limit for the chosen granularity (25,000 lines/words or 12,000 graphemes per side).'
  - code: DIFF_EDIT_LIMIT_EXCEEDED
    description: 'Sequence differences exceed the 4,000-edit-step bound; compare smaller excerpts.'
  - code: DIFF_OUTPUT_TRUNCATED
    description: 'Warning: output exceeds 30,000 diff hunks and was truncated to keep rendering fast.'
faq:
  - question: What diff algorithm does Text Diff use?
    answer: 'Text Diff runs a browser-local linear-space Myers O((N+M)D) sequence difference algorithm, capped at 2 MiB combined input, 25,000 line/word tokens (12,000 graphemes in character mode), and 4,000 Myers edit steps.'
  - question: When should I use Text Diff versus JSON Diff?
    answer: 'Use Text Diff for arbitrary text, Markdown, logs, code, or line-ordered diffs. Use JSON Diff when you want structural comparison across reordered object keys, typed values, or nested JSON paths.'
  - question: Is diff output safe when comparing HTML or script files?
    answer: 'Yes. All diff output renders strictly as escaped plain text nodes—HTML tags, scripts, and markup are never executed or injected via innerHTML.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Reviewing line or word revisions across configuration files, prompts, logs, and documentation drafts offline.
- Exporting unified `.diff` patches without sending proprietary text to external servers.

## Common errors and troubleshooting

- **Too many differences (`DIFF_EDIT_LIMIT_EXCEEDED`):** The two texts have little in common. Compare smaller sections, or use **Line** granularity.
- **Too large for the chosen granularity (`DIFF_INPUT_TOO_LARGE_FOR_GRANULARITY`):** Switch from **Character** to **Word** or **Line**.
- **Every line looks changed:** Turn on **Ignore whitespace** if only the indentation differs.

## Limits and resource protection

- Runs locally in a Web Worker above `32 KiB` (`30 s` timeout, `2 MiB` combined input limit, `25,000` line/word tokens or `12,000` graphemes per side, `4,000` edit-step cap).
