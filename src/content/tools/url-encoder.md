---
definition: Percent-encode text, query values, or URLs locally in your browser using UTF-8 bytes. URL Encoder offers Component mode (encodeURIComponent) for individual query parameters and path segments, Full URL mode (encodeURI) to preserve scheme/path delimiters, and optional HTML form "+" encoding for spaces.
steps:
  - Paste text or a URL into Input text or URL, upload a .txt file, or click Sample.
  - Select Component (encodeURIComponent, default) or Full URL (encodeURI) from the toolbar.
  - Optionally enable "+" space encoding in Options for application/x-www-form-urlencoded query values.
  - Click Encode URL or press Ctrl/⌘+Enter, then copy or download the output.
examples:
  - title: Percent-encode a query parameter value containing reserved symbols and spaces
    input: 'hello world & status=ok/ready'
    note: Component mode encodes &, =, /, and spaces so the value never splits into separate query parameters.
  - title: Encode multi-byte UTF-8 text and emoji
    input: 'café 🚀'
    note: Non-ASCII characters are encoded as uppercase UTF-8 %XX byte sequences.
options:
  - name: Mode (Component vs Full URL)
    description: 'Component (encodeURIComponent) encodes reserved delimiters (/, ?, &, =, :, #, +) and is safe for parameter keys, parameter values, and single path segments. Full URL (encodeURI) keeps URI structure punctuation intact while encoding spaces and non-ASCII text.'
  - name: Encode spaces as "+" (form query parameter style)
    description: Converts %20 spaces to + in Component mode to match application/x-www-form-urlencoded forms while leaving existing + symbols encoded as %2B.
  - name: Auto-process on input
    description: Disabled on first load. Automatically re-encodes edits up to 512 KiB when checked.
errorReference:
  - code: INPUT_INVALID_UNICODE
    description: 'Text contains an unpaired UTF-16 surrogate code unit, which has no valid UTF-8 percent encoding.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 5 MiB limit (bounding 3x worst-case percent-encoding expansion within 20 MiB).'
  - code: OUTPUT_TOO_LARGE
    description: 'Percent-encoded output would exceed the 20 MiB output cap.'
  - code: URL_FORM_SPACE_COMPONENT_ONLY
    description: 'Info: "+" form space encoding applies only in Component mode; Full URL mode encodes spaces as %20.'
faq:
  - question: When should I choose Component mode instead of Full URL mode?
    answer: Choose Component mode (encodeURIComponent) when encoding individual query parameter values, keys, or fragments—especially values that contain ?, &, =, or / that must be treated as data rather than separators. Choose Full URL mode (encodeURI) only when passing an entire https://... link whose syntax separators should remain active.
  - question: Does URL Encoder preserve literal "+" inside query values?
    answer: Yes. In Component mode, literal "+" is encoded as %2B whether or not "+" space encoding is checked, preventing receivers from confusing a literal plus with a space.
  - question: Does URL Encoder validate domain names or perform HTTP requests?
    answer: No. Encoding transforms character strings locally per ECMAScript URI/RFC 3986 byte rules with zero network requests.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Preparing query string values (`?next=...`, `?q=...`) without accidentally breaking `=` or `&` parameter boundaries.
- Escaping non-ASCII internationalized paths and emoji in test fixtures cleanly.

## Common errors and troubleshooting

- **`%20` became `%2520`:** The input was already encoded. Decode it first, or encode only the original text.
- **An `&` or `=` split a parameter:** Full URL mode leaves separators alone. Encode each parameter value on its own in Component mode.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `5 MiB` input limit, `20 MiB` output cap). Zero URLs or parameters are logged or transmitted.
