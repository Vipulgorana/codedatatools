---
definition: Convert HTML character references back to plain UTF-8 text locally in your browser using a pure WHATWG HTML5 table without DOM parsing or innerHTML execution. HTML Entity Decoder implements all 2,125 WHATWG named entities, decimal and hex numeric references, legacy semicolon-optional references, and HTML5 invalid code-point replacement rules.
steps:
  - Paste HTML-escaped text into HTML entities input, upload a file, or click Sample.
  - Optionally enable Attribute value rules inside Options when decoding HTML attribute strings.
  - Click Decode Entities or press Ctrl/⌘+Enter.
  - Review any informational parse notices, then copy or download the plain-text output.
examples:
  - title: Decode HTML markup entities, named entities, and astral emoji references
    input: '&lt;p class=&quot;note&quot;&gt;AT&amp;T &mdash; &#128640; &amp; &copy; 2026&lt;/p&gt;'
    note: Reverses named entities (&lt;, &quot;, &mdash;, &copy;) and numeric emoji references strictly as inert plain text.
  - title: Handle legacy semicolon-less entities and unknown names conservatively
    input: '&copy 2026 &amp &unknownEntity; &#x20AC; &#0;'
    note: Decodes legacy HTML5 references (&copy, &amp) while leaving unknown names verbatim and replacing NUL (&#0;) with U+FFFD per WHATWG HTML5.
options:
  - name: Attribute value rules (preserve "&name=" without semicolon)
    description: Off by default (body text context). When enabled, legacy semicolon-less entities followed immediately by "=" or ASCII letters/digits (such as query parameters ?a=1&copy=2) remain un-decoded per WHATWG HTML5 §13.2.5.73.
errorReference:
  - code: HTML_ENTITY_LEGACY_NO_SEMICOLON
    description: 'Info: a legacy HTML4 named reference was decoded without a trailing ";".'
  - code: HTML_ENTITY_AMBIGUOUS_ATTRIBUTE
    description: 'Info: a semicolon-less "&name=" or "&name1" sequence was preserved literally under attribute rules.'
  - code: HTML_ENTITY_MISSING_SEMICOLON
    description: 'Info: a numeric character reference omitted trailing ";" and was decoded per HTML5 rules.'
  - code: HTML_ENTITY_INVALID_CODEPOINT
    description: 'Info: code point 0x00, surrogate D800–DFFF, or >U+10FFFF replaced with U+FFFD per WHATWG HTML5.'
  - code: HTML_ENTITY_WINDOWS1252_CODEPOINT
    description: 'Info: numeric code points in 0x80–0x9F mapped via the HTML5 Windows-1252 table (for example &#128; -> €).'
  - code: HTML_ENTITY_UNKNOWN_NAME
    description: 'Info: unknown &name; reference not present in the WHATWG list was left verbatim.'
  - code: HTML_ENTITY_MALFORMED
    description: 'Info: incomplete numeric reference such as &#; or &#x; left verbatim.'
  - code: HTML_ENTITY_CONTROL_OR_NONCHAR
    description: 'Info: a numeric reference produced a control character or Unicode noncharacter that HTML5 disallows; it was decoded as written.'
faq:
  - question: Does HTML Entity Decoder execute decoded <script> tags or HTML via innerHTML?
    answer: Never. Decoding uses an in-house state machine and pure lookup map inside text-only CodeMirror editors or Web Workers. No HTML is ever inserted into a DOM node or rendered by the browser.
  - question: Why did &#128; or &#153; decode to € and ™ instead of invisible control characters?
    answer: WHATWG HTML5 §13.2.5.80 explicitly maps legacy numeric code points 0x80–0x9F according to the Windows-1252 compatibility table (and maps 0x00, surrogates, and >U+10FFFF to U+FFFD) so decoded output matches real browser parsing rules.
  - question: What happens to unknown entities like &foo; or malformed &#; inputs?
    answer: Unknown named entities and malformed references without digits are never stripped or errored out; they stay verbatim in the decoded output with an informational notice.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Unescaping XML/RSS descriptions, HTML source exports, and encoded test fixtures cleanly offline.
- Verifying legacy HTML5 entities and malformed numeric references against browser-accurate WHATWG rules.

## Common errors and troubleshooting

- **A URL parameter changed:** In `?a=1&copy=2` the text `&copy` is a legacy reference and decodes to `©`. Turn on **Attribute value rules** when the text came from an HTML attribute.
- **Entities are still visible after decoding:** The text was escaped twice, for example `&amp;lt;`. Decode the output once more.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input limit).
