---
definition: Format JSON online in your browser without sending data to a server. JSON Formatter turns compact or minified JSON into readable, cleanly indented output using 2 spaces, 4 spaces, or tabs while preserving every value, key order, duplicate key, number format, and string escape.
steps:
  - Paste compact or unformatted JSON into Input JSON, choose Upload (.json or UTF-8 .txt), drag and drop a file, or click Sample.
  - Choose 2 spaces (default), 4 spaces, or Tab from the Indentation menu in the toolbar (or inside Options on small screens).
  - Click Format JSON or press Ctrl/⌘+Enter. Optionally enable Auto-process on input to format as you type (up to 512 KiB).
  - Check the status bar for input and output UTF-8 byte sizes, inspect any error location, or use Copy and Download (<name>.formatted.json or formatted.json).
examples:
  - title: Format and beautify a compact API payload
    input: '{"service":"billing","active":true,"tags":[],"meta":{},"items":[{"id":1,"ok":true}]}'
    note: Empty objects ({}) and empty arrays ([]) stay on one line instead of adding blank lines.
  - title: Preserve numeric spelling and duplicate keys
    input: '{"total":1.00,"total":-0,"id":90071992547409931234}'
    note: Numbers are never rounded or reformatted, and duplicate keys stay in place with a warning.
  - title: Preserve string escapes and inner whitespace
    input: '{"greeting":"hello   world\\n","path":"\\/v2\\/format","accent":"\\u00e9"}'
options:
  - name: Indentation (2 spaces / 4 spaces / Tab)
    description: Sets how nested objects and arrays indent in the output. Shown in the desktop toolbar and inside Options on narrow screens; defaults to 2 spaces. Changing it marks existing output out of date until you click Format JSON (or re-formats automatically when Auto-process on input is enabled).
  - name: Auto-process on input
    description: Unchecked on first use. When enabled, formats after a 300 ms pause as you type for inputs up to 512 KiB; only explicit changes are saved locally.
errorReference:
  - code: JSON_TRAILING_COMMA
    description: 'Comma immediately before } or ]. Remove the trailing comma manually or use the undoable Remove trailing comma action in the error banner.'
  - code: JSON_MISSING_COMMA
    description: 'Missing , between array items or object entries, or unexpected text after a value.'
  - code: JSON_MISSING_COLON
    description: 'Missing : between an object key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must be double-quoted strings ("key"). Replace unquoted or single-quoted keys with double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Number breaks RFC 8259 rules. Remove leading + (use 1 instead of +1) or extra leading zeros (01), add 0 before bare decimals (0.5), convert hex values to decimal or strings, and replace NaN or Infinity.'
  - code: JSON_INVALID_ESCAPE
    description: 'Unsupported backslash sequence in a string. Escape backslashes as \\ and limit escapes to \", \\, \/, \b, \f, \n, \r, \t or \uXXXX.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped control character (U+0000–U+001F) inside a string. Encode newlines, tabs, and control characters with \n, \t, or \u00XX.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing " before the end of input.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before finishing a root value, }, or ].'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON does not allow // or /* ... */ comments. Remove comments before formatting.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected character or unsupported space character (such as NBSP U+00A0 or U+2028) outside string quotes.'
  - code: JSON_TRAILING_CONTENT
    description: 'More than one top-level JSON value supplied. Multi-line JSON Lines / NDJSON streams are unsupported; format one value at a time.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (output still produced). Two entries in the same object decode to the same key name; both stay in their original order.'
  - code: INPUT_INVALID_UNICODE
    description: 'Pasted text contains a broken (unpaired) UTF-16 character. Replace it with valid Unicode text or a \uXXXX escape.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes (exact byte offset reported). Convert the file to valid UTF-8 before uploading.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 10 MiB input limit. Split large documents externally before loading.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting depth exceeds the application-enforced 2,500-level formatter limit.'
  - code: OUTPUT_TOO_LARGE
    description: 'Formatted output would exceed the application-enforced 20 MiB output limit due to added indentation. Switch to Tab indentation or split the file externally.'
faq:
  - question: Is a JSON Formatter the same as a JSON Beautifier?
    answer: Yes. "JSON formatter" and "JSON beautifier" (or pretty-printer) refer to the same tool—adding line breaks and consistent indentation to compact JSON so it is easy to read while checking its syntax.
  - question: Does JSON Formatter change key order, duplicate keys, or large numbers?
    answer: No. Unlike tools built on JSON.parse and JSON.stringify, JSON Formatter reads JSON text directly without converting numbers or rebuilding objects. Large integers, trailing decimals (1.00), -0, duplicate keys (flagged with a warning), and original key order all stay unchanged.
  - question: Can I choose 2-space, 4-space, or tab indentation?
    answer: Yes. Pick 2 spaces (default), 4 spaces, or Tab from the Indentation menu in the toolbar (or under Options on smaller screens). Empty objects ({}) and empty arrays ([]) stay on one line.
  - question: When should I use JSON Formatter instead of JSON Minifier?
    answer: Use JSON Formatter when you want readable, indented JSON for inspection, logs, configs, or diffs. Switch to JSON Minifier when you want to remove whitespace and reduce byte size before storage or transfer.
  - question: How are comments, trailing commas, and invalid JSON handled?
    answer: Strict RFC 8259 validation runs before formatted output is produced. Formatting stops at the first syntax error and reports its line and column; trailing commas include a one-click undoable fix button.
  - question: Why are formatter input and output limits smaller than minifier limits?
    answer: Indenting compact or deeply nested JSON can multiply text size several times over. To keep browser memory predictable without stalling the tab, input is capped at 10 MiB, nesting depth at 2,500 levels, and formatted output at 20 MiB, while outputs over 512 KiB skip the preview editor and remain downloadable.
relatedGuideIds:
  - json-minification
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Beautifying single-line API responses, webhook payloads, and compact config blobs for reading and debugging.
- Re-indenting fixture files consistently with 2 spaces, 4 spaces, or tabs without reordering keys or changing decimals.
- Checking HTTP log payloads for valid JSON syntax before saving or sharing examples.

## Formatting options and data preservation

- **Exact value preservation:** Every string, number, boolean, and `null` is copied character-for-character—only whitespace outside string quotes changes.
- **No automatic sorting or silent repair:** Numeric keys such as `"10"` and `"2"` are never re-sorted, duplicate keys stay in original order with a `JSON_DUPLICATE_KEY` warning, and syntax errors stop processing instead of guessing a fix.
- **Consistent results:** Re-formatting already formatted JSON with the same indentation setting produces byte-identical output.

## Token preservation vs. identical source text

Formatting deliberately inserts or adjusts newlines and indentation between values, so the output text differs from raw input whenever spacing changes. File uploads also validate UTF-8 bytes strictly (`INPUT_INVALID_UTF8` on invalid bytes), remove any leading UTF-8 byte-order mark (BOM) with a notice, and normalize Windows line endings (`\r\n` to `\n`) inside the editor, so reported UTF-8 sizes reflect the normalized text.

## Limits and resource protection

- **Local background processing:** Inputs above `128 KiB` run locally in a Web Worker with progress updates, **Cancel**, and a `30 s` timeout. Nothing is uploaded to a server; only a manual toggle of **Auto-process on input** is saved in `localStorage`.
- **Application-enforced size and nesting caps:** Auto-processing pauses above `512 KiB`, syntax highlighting and undo history pause above `1,000,000` UTF-16 characters, input size is capped at `10 MiB` (`INPUT_TOO_LARGE`), container nesting is capped at `2,500` levels (`INPUT_TOO_DEEP`), and formatted output stops before allocation if expansion would exceed `20 MiB` (`OUTPUT_TOO_LARGE`).
- **Large-output preview safeguard:** Formatted outputs larger than `512 KiB` skip the preview editor to keep scrolling responsive, while **Copy** and **Download** still export the complete formatted output.
- **Session clear:** Open **Options** → **Reset and discard undo history** to clear editor text, output, and undo history for the current session.

## Common errors and troubleshooting

- **Trailing commas (`JSON_TRAILING_COMMA`):** Remove the final comma before `}` or `]`, or click **Remove trailing comma (undoable)** in the error banner.
- **Comments and quotes (`JSON_COMMENT_NOT_ALLOWED`, `JSON_EXPECTED_KEY`):** Remove `//` or `/* ... */` comments and wrap object keys in double quotes (`"name"`).
- **Unsupported number syntax (`JSON_INVALID_NUMBER`):** Remove leading `+` or extra zeros (`01`), write a leading zero on decimals (`0.5`), avoid `0x` hex literals, and replace `NaN` or `Infinity`.
- **Output expansion (`OUTPUT_TOO_LARGE`, `INPUT_TOO_DEEP`):** A compact or deeply nested payload can grow several times larger when indented. Switch to **Tab** indentation or split large arrays externally if formatted text would cross the `20 MiB` limit.
