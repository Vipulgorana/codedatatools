---
headings:
  definition: What comes out of a Base64 string?
  steps: How to decode Base64
  examples: Encoded values and their content
  options: Decoding options
showExampleSizes: false
definition: |-
  Base64 writes bytes as letters, digits and two symbols. Base64 Decoder turns them back into the original bytes and shows them as text when they are valid UTF-8.

  If they are not, for example an image or a ZIP file, you get the byte count and a download instead of a screen of symbols.
steps:
  - Paste the value into Input Base64, or upload a .b64 or .txt file.
  - For a value wrapped over several lines, turn on Ignore whitespace under Options.
  - Select Decode Base64, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Copy the text, or download the bytes.
examples:
  - title: A small JSON value
    input: 'eyJ1c2VyIjoiYWRhIiwicm9sZSI6ImVkaXRvciJ9'
    note: 'Base64 often wraps JSON, for instance in cursors and configuration values. Anyone can read it this way.'
  - title: The URL-safe alphabet without padding
    input: 'PDw_Pz8-Pg'
    note: 'The _ and - characters mark Base64URL. The missing = at the end is accepted while auto-detect is on.'
options:
  - name: Auto-detect URL-safe
    description: On by default. Accepts - and _ and a missing = at the end.
  - name: Ignore whitespace
    description: Off by default. Skips spaces and line breaks, such as in email attachments.
  - name: Auto-process on input
    description: Off on first visit. Decodes shortly after you stop typing.
errorReference:
  - code: BASE64_EMPTY_INPUT
    description: 'Input is empty. Provide valid Base64 or Base64URL data.'
  - code: BASE64_WHITESPACE_NOT_ALLOWED
    description: 'Whitespace was found while strict mode is active. Enable "Ignore whitespace" in Options for wrapped input.'
  - code: BASE64_INVALID_CHARACTER
    description: 'Input contains a character outside the active Base64 alphabet.'
  - code: BASE64_MIXED_ALPHABET
    description: 'Payload mixes standard (+, /) and URL-safe (-, _) characters.'
  - code: BASE64_INVALID_PADDING
    description: 'Padding "=" appears mid-stream, exceeds two characters, or mismatches data length.'
  - code: BASE64_MISSING_PADDING
    description: 'Standard Base64 payload is missing required trailing "=" padding.'
  - code: BASE64_INVALID_LENGTH
    description: 'Trailing block length leaves 6 bits (1 Base64 character), which cannot encode a full byte.'
  - code: BASE64_NON_CANONICAL_PADDING
    description: 'Warning: unused trailing bits before "=" are non-zero; full bytes decoded literally.'
  - code: BASE64_BINARY_OUTPUT
    description: 'Info: decoded bytes are not valid UTF-8 text; preview is disabled and raw binary bytes are available via Download.'
  - code: OUTPUT_TOO_LARGE
    description: 'Decoded output would exceed the 20 MiB limit.'
faq:
  - question: Is Base64 encryption?
    answer: 'No. It has no key. A password in an HTTP Basic header is readable by anyone who sees the header.'
  - question: How do I decode a data URI?
    answer: 'Remove everything up to and including the comma, or use Base64 to Image if it holds a picture.'
  - question: Why is my result a download instead of text?
    answer: 'The bytes are not valid UTF-8. They may be a file, compressed or encrypted data, or text in an older encoding.'
  - question: Does it keep my line endings?
    answer: 'Yes. The bytes are decoded as they are, including any carriage returns that were in the original.'
relatedGuideIds:
  - base64-is-not-encryption
  - jwt-base64url
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Recognizing what you decoded

| The Base64 starts with | It is probably |
| --- | --- |
| `eyJ` | JSON, such as a JWT header |
| `iVBORw0KGgo` | A PNG image |
| `JVBERi0` | A PDF |
| `UEsDB` | A ZIP or Office file |

For a three-part token, use the [JWT Decoder](/jwt-decoder). To make Base64 from text or a file, use the [Base64 Encoder](/base64-encoder).

## Decoding troubleshooting

**"Whitespace is not allowed".** Turn on **Ignore whitespace** for wrapped values. If you pasted `Basic dXNl…`, remove the word `Basic` first.

**"Incorrect padding" or "Invalid Base64 length".** Characters were lost in copying. `Zg=` should be `Zg==`.

**Mixed alphabets.** A value uses either `+ /` or `- _`. Both together usually means two values were joined.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The value is decoded in your browser and is not sent to our servers. Decoded bytes are never run or shown as a page.
