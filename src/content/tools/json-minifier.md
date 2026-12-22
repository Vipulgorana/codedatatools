---
definition: JSON Minifier compacts JSON by removing spaces, tabs and line breaks outside strings. It processes tokens directly in your browser without re-serialising values, keeping large numbers, trailing decimals, -0, duplicate keys, key order and string escapes intact.
steps:
  - Add JSON to the Input JSON editor using Paste, Upload (.json or UTF-8 .txt), drag-and-drop, or Sample.
  - Select Minify JSON or press Ctrl/⌘+Enter. Optionally enable Auto-process on input to minify after typing pauses (inputs up to 1 MiB).
  - Review the status bar for UTF-8 byte counts and savings, or use any error banner to jump to the reported line and column.
  - Select Copy or Download (<name>.min.json or minified.json) to export fresh output, or open Options → Reset and discard undo history to clear the session.
examples:
  - title: Compact a service configuration
    input: |
      {
        "service": "api",
        "limits": { "rps": 100 },
        "enabled": true
      }
  - title: Preserve numeric spelling and duplicate keys
    input: '{ "total": 1.00, "total": -0, "big": 123456789012345678901 }'
    note: Repeated member names emit a warning and remain in order; numeric tokens are never rounded or normalised.
  - title: Preserve string whitespace and escape sequences
    input: '{ "greeting": "hello   world\n", "slash": "\/api", "accent": "\u00e9" }'
errorReference:
  - code: JSON_TRAILING_COMMA
    description: 'Comma immediately before } or ]. Remove the trailing comma manually or use the undoable Remove trailing comma action in the error banner.'
  - code: JSON_MISSING_COMMA
    description: 'Missing , between array items or object members, or an unexpected token after a value.'
  - code: JSON_MISSING_COLON
    description: 'Missing : between an object member name and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must be double-quoted strings ("key"). Wrap unquoted or single-quoted keys in double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Non-RFC 8259 number syntax. Remove leading + (use 1 instead of +1) or redundant leading zeros (use 1 instead of 01), add a leading zero to bare decimals (use 0.5 instead of .5), convert hex numbers like 0x10 to decimal (16) or strings, and replace NaN/Infinity with null or quoted strings depending on your schema.'
  - code: JSON_INVALID_ESCAPE
    description: 'Unsupported backslash sequence in a string. Escape literal backslashes as \\ and limit escapes to \", \\, \/, \b, \f, \n, \r, \t or \uXXXX (four hex digits).'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped U+0000–U+001F control character inside a string. Replace raw newlines, tabs or control bytes with \n, \t or \u00XX.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing " before the end of input.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before completing a value, object } or array ].'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'RFC 8259 JSON forbids // and /* ... */ comments. Remove comments from the input before minifying.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Stray character or non-standard whitespace (such as NBSP U+00A0 or U+2028) outside string literals.'
  - code: JSON_TRAILING_CONTENT
    description: 'More than one root JSON value was supplied. NDJSON / JSON Lines is unsupported; minify one document at a time.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (output still produced). Two members in the same object decode to the same key name; both remain in original order.'
  - code: INPUT_INVALID_UNICODE
    description: 'Pasted text contains an unescaped, unpaired UTF-16 surrogate. Replace it with valid Unicode or an explicit \uXXXX escape.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes (exact byte offset reported). Re-save or convert the file to valid UTF-8 before uploading.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 20 MiB input limit. Process smaller individual documents or split top-level records externally before loading.'
  - code: INPUT_TOO_DEEP
    description: 'Container nesting exceeds the 100,000-level limit. Reduce nesting depth at or below 100,000 containers.'
faq:
  - question: Does JSON Minifier preserve large numbers, duplicate keys and string whitespace?
    answer: Yes. Tokens are validated and copied directly from the editor text rather than parsed into JavaScript values. Large integers, trailing zeros (1.00), -0, exponents, duplicate keys (with a warning), key order, string escapes and spaces inside strings stay unchanged.
  - question: How does minification differ from JSON formatting or gzip compression?
    answer: Minification removes whitespace outside strings to shrink the JSON text itself, whereas formatting adds indentation for human reading. HTTP compression such as gzip or Brotli works on top of minified JSON to reduce wire transfer size further.
  - question: How are invalid JSON, comments and NDJSON handled?
    answer: Strict RFC 8259 validation runs on every minify and stops at the first syntax error with 1-based line and Unicode code-point column positions. Comments, trailing commas and multi-document NDJSON files are rejected rather than repaired or silently truncated.
  - question: What are the input and output size limits, and why can byte counts differ from file size?
    answer: Input limits run at 256 KiB (Web Worker), 1 MiB (auto-process pauses), 1,000,000 UTF-16 characters (highlighting and undo turn off) and 20 MiB (hard limit). Independently, outputs above 1 MiB omit the preview editor while Copy and Download still export the full result. Uploaded files strip any leading UTF-8 BOM and the editor normalises CRLF line endings to LF, so stats reflect normalised editor UTF-8 text rather than raw file bytes.
  - question: Is my JSON uploaded or persisted anywhere?
    answer: No. All validation and minification run locally in browser memory, and your input is not uploaded to our servers. Only an explicit change to the Auto-process on input checkbox is stored locally.
relatedGuideIds:
  - json-minification
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Compacting JSON configuration files for environment variables, headers and deployment manifests.
- Shrinking API payloads, test fixtures and structured logs without losing numeric precision or key order.
- Preparing single-line JSON records one document at a time for NDJSON / JSON Lines pipelines.

## Validation and file handling

### Data preservation

- **Numbers and keys:** Numeric literals are validated against the RFC 8259 grammar and copied verbatim—never rounded or reordered. Duplicate object keys are preserved in original order and flagged with a `JSON_DUPLICATE_KEY` warning.
- **Strings and escapes:** Spaces, tabs, newlines and escape spellings inside strings (`\/`, `\u00e9`, etc.) stay untouched. Valid `\uD800`–`\uDFFF` escapes are copied verbatim (note that some downstream parsers reject unpaired surrogate escapes).

### Token preservation vs. identical source text

Minification preserves **valid JSON tokens**, not identical source text. Because insignificant whitespace outside strings is stripped, the output text intentionally differs from the input, and file normalisation can also affect byte counts:

- **UTF-8 validation & BOM:** Uploaded files are checked with strict UTF-8 decoding (RFC 3629) and reject malformed bytes with the exact offset (`INPUT_INVALID_UTF8`). Any leading UTF-8 byte order mark (BOM) is stripped with an info notice; an initial BOM in pasted text is also ignored.
- **Line-ending normalisation:** CodeMirror normalises `\r\n` and `\r` line breaks to LF (`\n`), so reported UTF-8 input bytes measure the normalised editor text rather than the original file size.
- **Unpaired raw surrogates:** Unescaped unpaired UTF-16 surrogates in pasted text fail with `INPUT_INVALID_UNICODE`. An empty or whitespace-only editor produces no output.

### Limits and browser processing

- **Local execution:** Processing stays in browser memory (`Worker` above `256 KiB` input with progress and **Cancel**; `30 s` timeout). Nothing is uploaded, and only an explicit **Auto-process on input** choice is saved locally.
- **Input-size safeguards:** Above `1 MiB` of input, **Auto-process on input** pauses (manual **Minify JSON** still works). Above `1,000,000` UTF-16 input characters, syntax highlighting and undo history turn off to limit memory retention. Inputs above `20 MiB` are rejected (`INPUT_TOO_LARGE`), and container nesting is capped at `100,000` levels (`INPUT_TOO_DEEP`).
- **Output-size safeguards:** Independently of input size, if the minified output exceeds `1 MiB`, the read-only **output preview** editor is omitted to keep the UI responsive, while **Copy** and **Download** still export the complete result.
- **Session reset:** Open **Options** → **Reset and discard undo history** to clear input, output and undo state for the session.

## Common errors and troubleshooting

- **Trailing commas (`JSON_TRAILING_COMMA`):** Remove the comma before `}` or `]`, or click the undoable **Remove trailing comma** button in the error banner.
- **Unquoted or single-quoted keys (`JSON_EXPECTED_KEY`):** Wrap every object member name in double quotes (`"key"`).
- **Missing comma or colon (`JSON_MISSING_COMMA`, `JSON_MISSING_COLON`):** Check the reported position for a missing `,` between elements/members or `:` after a key.
- **Invalid numbers (`JSON_INVALID_NUMBER`):** Remove redundant leading zeros (`1` instead of `01`) or leading `+` (`1` instead of `+1`), add a leading zero to bare decimals (`0.5` instead of `.5`), convert hex literals like `0x10` to decimal (`16`) or quoted strings, and replace `NaN`/`Infinity` with `null` or strings as appropriate for your consumer.
- **Comments (`JSON_COMMENT_NOT_ALLOWED`):** Remove `//` and `/* ... */` comments, which RFC 8259 does not allow.
- **Oversized files (`INPUT_TOO_LARGE`):** Inputs over `20 MiB` exceed the application-enforced input limit; split records or minify smaller documents individually before loading.
