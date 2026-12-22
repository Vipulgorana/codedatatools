---
definition: Escape reserved HTML syntax characters and non-ASCII Unicode into character references locally in your browser. HTML Entity Encoder supports Minimal (& < > " '), All non-ASCII (numeric decimal or hex), and Named HTML5 entity modes while treating input verbatim without double-decoding existing entities.
steps:
  - Paste text or markup into Input text, upload a .txt/.html file, or click Sample.
  - Choose Minimal (default), All non-ASCII (numeric), or Named HTML5 entities in the toolbar.
  - Optionally select Decimal or Hexadecimal fallback format inside Options.
  - Click Encode Entities or press Ctrl/⌘+Enter, then copy or download the escaped text.
examples:
  - title: Minimal HTML escaping for text and quoted attribute values
    input: '<a title="Hi & Bye" data-note=''ok''>AT&T</a>'
    note: Escapes all five syntax delimiters (&, <, >, ", &#39;) so text stays inert inside HTML body text and quoted attributes.
  - title: Named HTML5 entities with Unicode fallback
    input: '© 2026 — café €10 🚀'
    note: Emits readable WHATWG named entities where available (&copy;, &mdash;, &eacute;, &euro;) and numeric references for symbols without a unique name.
options:
  - name: Mode (Minimal / All non-ASCII / Named HTML5)
    description: Minimal escapes &, <, >, ", and ' (as &#39;) for general HTML safety. All non-ASCII converts non-ASCII code points into numeric references while preserving line breaks. Named HTML5 uses canonical WHATWG named entities where defined.
  - name: Numeric fallback base (Decimal vs Hexadecimal)
    description: Chooses between decimal (&#128640;) and lowercase hexadecimal (&#x1f680;) for numeric character references.
errorReference:
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains an unpaired UTF-16 surrogate code unit with no valid HTML scalar value.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit.'
  - code: OUTPUT_TOO_LARGE
    description: 'Escaped output exceeds the 20 MiB output cap.'
faq:
  - question: Which HTML contexts are safe for Minimal entity encoding?
    answer: Escaping &, <, >, ", and ' (via &#39;) protects plain HTML body elements and single- or double-quoted attribute values. Do not use HTML entity encoding alone inside unquoted attributes, <script> blocks, CSS values, or href="javascript:..." URLs—those contexts require URL validation or context-specific escaping.
  - question: Why does passing "&amp;" produce "&amp;amp;" instead of leaving it unchanged?
    answer: HTML Entity Encoder treats every input character literally to prevent ambiguous double-processing. If you need to reverse existing entities first, run HTML Entity Decoder before re-encoding.
  - question: Why is single quote encoded as &#39; in Minimal mode instead of &apos;?
    answer: Numeric &#39; works identically in legacy HTML 4 parsers as well as HTML5 and XML, whereas &apos; was standardized for HTML only in HTML5. Named mode uses &apos; and both decode identically back to "'".
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Preparing markup examples, blog code snippets, and CMS payloads without raw `<tag>` injection.
- Encoding non-ASCII typography (`©`, `—`, `€`) to ASCII-clean `&#...;` or `&named;` formats.

## Common errors and troubleshooting

- **Entities show up as text on the page:** The input was already escaped, so `&amp;` became `&amp;amp;`. Encode the original text only once.
- **Accented letters were not encoded:** Minimal mode escapes only the five syntax characters. Choose **All non-ASCII (numeric)** or **Named HTML5 entities** instead.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input / `20 MiB` output cap).

