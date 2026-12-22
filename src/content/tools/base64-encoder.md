---
definition: Encode UTF-8 text or uploaded files into Base64 locally in your browser. Unlike browser window.btoa()—which rejects characters above Latin1—Base64 Encoder converts text to UTF-8 bytes (supporting accented characters, CJK, and multi-codepoint emoji) and reads uploaded files as exact raw bytes. Base64 is a reversible text encoding, not encryption.
steps:
  - Paste text into Input text or file, upload or drop any text/binary file, or click Sample.
  - Choose Standard (+ /) or URL-safe (- _) alphabet from the toolbar, and adjust padding or 76-character MIME line wrapping in Options.
  - Click Encode Base64 or press Ctrl/⌘+Enter (or enable Auto-process on input up to 512 KiB).
  - Copy the Base64 string or download it as a .b64.txt file.
examples:
  - title: Encode UTF-8 text with non-Latin1 characters and emoji
    input: 'café 日本語 🚀'
    note: Converts full UTF-8 byte sequences rather than failing on characters outside U+0000–U+00FF.
  - title: RFC 4648 standard ASCII test vector
    input: 'foobar'
    note: Matches the canonical RFC 4648 §10 test vector without trailing padding bits.
options:
  - name: Alphabet (Standard + / or URL-safe - _)
    description: Standard uses + and / per RFC 4648 §4. URL-safe replaces them with - and _ per RFC 4648 §5 so tokens can appear safely in URLs and filenames.
  - name: Include "=" padding
    description: Appends trailing = characters to reach a 4-character block boundary. Uncheck when an API or JWT expects unpadded Base64URL.
  - name: Wrap at 76 characters (MIME)
    description: Inserts a line break after every 76 encoded characters per RFC 4648 §3.1 / MIME transport conventions.
  - name: Auto-process on input
    description: Disabled on first load. Automatically re-encodes text after edits up to 512 KiB.
errorReference:
  - code: INPUT_INVALID_UNICODE
    description: 'Text input contains an unpaired UTF-16 surrogate code unit that cannot be represented in valid UTF-8.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB Base64 Encoder limit (preventing Base64 expansion above 20 MiB).'
  - code: OUTPUT_TOO_LARGE
    description: 'Encoded output would exceed the 20 MiB output cap.'
faq:
  - question: Is Base64 encryption or security?
    answer: No. Base64 is a completely reversible byte-to-text encoding scheme defined in RFC 4648. Anyone who receives Base64 text can decode it immediately without a key; never rely on Base64 to hide secrets.
  - question: Why does this encoder handle emoji and Unicode when browser btoa() throws errors?
    answer: Native window.btoa() accepts only single-byte Latin1 code points (U+0000–U+00FF). Base64 Encoder first encodes text as RFC 3629 UTF-8 bytes with TextEncoder before applying Base64 mapping.
  - question: Are uploaded binary files altered or normalized?
    answer: No. Uploaded or dropped files are read directly into a raw byte buffer without UTF-8 validation, BOM stripping, or line-ending normalization.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Embedding UTF-8 JSON payloads or localization strings safely inside text-only protocols and fixtures.
- Converting small images, certificates, or binary blobs into RFC 4648 standard or URL-safe Base64 locally.

## Encoding versus encryption

- **Encoding changes representation, not confidentiality:** Standard Base64 adds about 33% size overhead (37% with MIME wrapping) and carries no secret key.

## Common errors and troubleshooting

- **Output does not match another tool:** Check the alphabet, padding and line-wrap settings first, then look for a trailing newline in the input, which is encoded like any other character.
- **A JWT or URL rejects the value:** Switch to **URL-safe (- _)** and turn off **Include "=" padding**.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input limit, `20 MiB` output cap). Uploaded files are encoded from raw bytes and never transmitted or stored.
