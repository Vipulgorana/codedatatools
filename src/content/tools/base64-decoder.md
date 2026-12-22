---
definition: Decode standard Base64 or Base64URL text back into UTF-8 text or a downloadable binary file locally in your browser. Base64 Decoder validates characters and "=" padding strictly with exact line and column errors, renders valid UTF-8 output as text, and provides a byte-exact binary download without rendering images or arbitrary binary previews.
steps:
  - Paste Base64 or Base64URL text into Input Base64, upload a .b64/.txt file, or click Sample.
  - Optionally toggle URL-safe auto-detection or Ignore whitespace (for MIME-wrapped lines) in Options.
  - Click Decode Base64 or press Ctrl/⌘+Enter.
  - Copy or download UTF-8 output, or use Download to save non-UTF-8 decoded payloads safely as decoded.bin.
examples:
  - title: Decode UTF-8 text with non-Latin1 characters and emoji
    input: 'Y2Fmw6kg5pel5pys6KqeIPCfmIA='
    note: Reconstructs multi-byte UTF-8 characters and Astral-plane emoji faithfully.
  - title: Decode unpadded RFC 4648 §5 Base64URL text
    input: 'Zm9vYmFy'
    note: Accepts URL-safe Base64URL payloads cleanly while rejecting mixed alphabets or invalid characters.
options:
  - name: Auto-detect URL-safe (- _) and unpadded Base64URL
    description: Enabled by default so Base64URL strings using - and _ (or omitting trailing = padding) decode cleanly without mixing + and / characters.
  - name: Ignore whitespace (spaces and line breaks)
    description: Disabled by default for strict validation. Enable to tolerate spaces, tabs, and 76-character MIME line breaks inside Base64 payloads.
  - name: Auto-process on input
    description: Disabled on first load. Automatically decodes pasted edits up to 512 KiB when checked.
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
  - question: What happens when decoded Base64 bytes are binary data instead of UTF-8 text?
    answer: When decoded bytes fail strict RFC 3629 UTF-8 validation (such as images, PDFs, or compressed archives), Base64 Decoder displays the exact byte count without rendering images or raw binary garbage and enables the Download button to save decoded.bin.
  - question: Why did valid MIME-wrapped Base64 report a whitespace error?
    answer: Whitespace tolerance is optional so accidental spaces inside strict tokens are caught immediately. Open Options and enable "Ignore whitespace" to decode line-wrapped MIME payloads.
  - question: Why is mixing "+" and "-" rejected?
    answer: Standard Base64 (RFC 4648 §4) uses + and /, whereas Base64URL (RFC 4648 §5) uses - and _. Mixing both alphabets in one token indicates corruption or concatenated payloads.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Inspecting encoded API headers, Basic authentication payloads, or UTF-8 fixtures locally with exact error locations.
- Extracting raw binary attachments (`decoded.bin`) from MIME/Base64 strings without uploading data to third-party sites.

## Binary safety and validation

- **No binary or image preview:** Non-UTF-8 decoded payloads are never rendered as HTML, SVG, or `<img>` elements to avoid active content execution and browser parser edge cases.

## Common errors and troubleshooting

- **Whitespace error (`BASE64_WHITESPACE_NOT_ALLOWED`):** Turn on **Ignore whitespace** in Options when the value was wrapped across lines.
- **Invalid length (`BASE64_INVALID_LENGTH`):** One leftover character cannot form a byte, so the value was probably cut off when it was copied.
- **Wrong padding (`BASE64_INVALID_PADDING`):** `Zg=` has too few `=` characters; copy the complete value, which here is `Zg==`.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `20 MiB` input limit). Base64 payloads are never persisted or transmitted.
