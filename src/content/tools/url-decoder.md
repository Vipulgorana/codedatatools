---
definition: Decode RFC 3986 percent-encoded URLs and UTF-8 query strings locally in your browser without throwing browser URIError exceptions on malformed sequences. URL Decoder highlights broken % escapes and invalid UTF-8 byte triplets with exact line and column coordinates, keeps literal "+" unchanged unless form decoding is enabled, and flags potential double-encoding.
steps:
  - Paste percent-encoded text or a query string into Encoded URL or query string, or click Sample.
  - Check Treat "+" as space in Options only if decoding application/x-www-form-urlencoded form submissions.
  - Click Decode URL or press Ctrl/⌘+Enter.
  - Inspect decoded UTF-8 output, double-encoding hints, or exact diagnostic positions if an escape is malformed.
examples:
  - title: Decode percent-encoded UTF-8 text and query parameters
    input: 'hello%20world%20%26%20caf%C3%A9%20%F0%9F%9A%80'
    note: Multi-byte UTF-8 %XX sequences reconstruct accented characters and emoji cleanly while %26 returns &.
  - title: Detect potential double-encoding in decoded query strings
    input: 'redirect%3Dhttps%253A%252F%252Fexample.com'
    note: First decode turns %253A into %3A and emits an informational double-encoding notice.
options:
  - name: Treat "+" as space (application/x-www-form-urlencoded)
    description: Off by default so literal + characters stay + per RFC 3986 paths. Enable when decoding HTML form query parameters where spaces were written as +.
  - name: Auto-process on input
    description: Disabled on first load. Automatically re-decodes edits up to 512 KiB when checked.
errorReference:
  - code: URL_INVALID_PERCENT
    description: 'A "%" character is not followed by two valid hexadecimal digits (0–9, A–F).'
  - code: URL_INVALID_UTF8
    description: 'Contiguous %XX byte sequences do not form valid RFC 3629 UTF-8.'
  - code: URL_DOUBLE_ENCODING_HINT
    description: 'Info: decoded output still contains %XX hex triplets (such as %20 or %3A), indicating the input was likely encoded twice.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains an unpaired UTF-16 surrogate code unit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 20 MiB limit.'
faq:
  - question: How can I spot double-encoded URLs?
    answer: If an encoded string contains "%25" followed by hex digits (for example "%2520" or "%253A"), decoding once produces "%20" or "%3A" instead of spaces or colons. URL Decoder automatically displays a double-encoding hint whenever valid %XX sequences remain in the decoded text.
  - question: Why are literal "+" signs not turned into spaces by default?
    answer: In RFC 3986 URL paths and decodeURIComponent(), "+" is a literal character—only HTML application/x-www-form-urlencoded query strings map spaces to "+". Keeping "+" literal by default prevents corrupting base64 tokens or version strings unless you opt into form mode.
  - question: Why does this decoder show a line and column error instead of failing silently on "%2G"?
    answer: Native decodeURIComponent() throws an uninformative URIError without telling you which escape failed. URL Decoder validates every %XX sequence first and jumps directly to the bad triplet.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Debugging double-encoded OAuth redirect URLs (`%253A`, `%252F`), broken `%` truncations, and malformed analytics query parameters.
- Reading UTF-8 internationalized paths safely offline without exposing tokens or internal hosts to remote websites.

## Common errors and troubleshooting

- **Invalid escape (`URL_INVALID_PERCENT`):** A literal percent sign must be written as `%25`; otherwise check for an escape that was cut off.
- **Invalid UTF-8 (`URL_INVALID_UTF8`):** The text was probably encoded with a legacy character set such as Windows-1252, where `é` is `%E9` instead of `%C3%A9`.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `20 MiB` input limit). URLs and credentials are never stored or sent over the network.
