---
definition: Validate JSON syntax locally in your browser without changing or uploading your data. JSON Validator checks any JSON object, array, or top-level scalar value against RFC 8259, highlights the first syntax mistake with line and column navigation, and summarizes structure and duplicate keys in a read-only report.
steps:
  - Paste JSON into Input JSON, upload a .json or UTF-8 .txt file, drop a file into the editor, or click Sample.
  - Click Validate JSON or press Ctrl/⌘+Enter. Optionally turn on Auto-process on input to validate as you type (up to 1 MiB).
  - Read the Valid JSON or Invalid JSON badge and Validation report panel, or click Jump to go directly to a reported error or duplicate-key line and column.
  - For trailing commas, use the undoable Remove trailing comma action if you want to test the remainder of the document.
examples:
  - title: Validate an API response object with nested arrays
    input: '{"service":"payments","healthy":true,"retries":0,"regions":["us-east","eu-west"]}'
    note: Valid RFC 8259 documents produce a structural summary noting syntax-only scope.
  - title: Validate top-level primitive JSON values
    input: '90071992547409931234'
    note: RFC 8259 permits any single JSON value at the document root, including large integers, strings, booleans and null.
  - title: Flag duplicate object keys without discarding them
    input: '{"role":"viewer","\\u0072ole":"admin"}'
    note: Repeated decoded key names emit a warning with exact line and column while still passing RFC 8259 syntax checks.
options:
  - name: Auto-process on input
    description: Off on first visit. When enabled, validates after a 300 ms typing pause for inputs up to 1 MiB; only explicit checkbox changes are saved in browser storage.
errorReference:
  - code: JSON_TRAILING_COMMA
    description: 'Comma right before } or ]. Remove the comma or use the one-click undoable removal button in the banner.'
  - code: JSON_MISSING_COMMA
    description: 'Missing , between array items or object entries, or unexpected text after a value.'
  - code: JSON_MISSING_COLON
    description: 'Missing : between an object key string and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must be double-quoted strings. Single-quoted or unquoted names fail RFC 8259 syntax.'
  - code: JSON_INVALID_NUMBER
    description: 'Invalid JSON number syntax, such as leading +, extra leading zeros (01), bare decimals (.5), hex numbers, NaN, or Infinity.'
  - code: JSON_INVALID_ESCAPE
    description: 'Unsupported backslash escape inside a string literal. Allowed escapes are \", \\, \/, \b, \f, \n, \r, \t, and \uXXXX.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped ASCII control character (U+0000–U+001F) inside quotes. Escape tabs, newlines, and control codes cleanly.'
  - code: JSON_UNTERMINATED_STRING
    description: 'String opened with " reached end of input without a closing quote.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before a root value, array, or object was closed.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON forbids // and /* ... */ comments.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or non-standard outer space (such as NBSP U+00A0 or U+2028) outside string literals.'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra values follow the first complete root JSON value. Multi-document NDJSON streams must be checked one line at a time.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (document remains syntactically valid). Two keys in the same object decode to the same string; the first repeated position is reported.'
  - code: INPUT_INVALID_UNICODE
    description: 'Raw pasted text contains a broken (unpaired) UTF-16 surrogate that cannot be encoded as valid UTF-8.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes at the reported byte offset.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting depth exceeds the 100,000-container validator limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 20 MiB application limit and was not processed.'
faq:
  - question: Does JSON Validator modify or reformat my input?
    answer: No. Validation scans your input without altering editor text and writes a read-only summary report instead of rewriting your JSON.
  - question: Does JSON Validator check against a JSON Schema?
    answer: No. It validates syntax strictly against RFC 8259 (brackets, quotes, commas, escapes, numbers, and UTF-8). It does not evaluate JSON Schema keywords, required fields, or business rules.
  - question: Why are top-level strings, numbers, true, false, and null marked valid?
    answer: Since RFC 7159 and RFC 8259, any valid JSON value—not just an object or array—is valid at the document root.
  - question: Why does validation stop at the first syntax error?
    answer: Because an unclosed quote or missing bracket shifts how everything after it parses, the single-pass scanner stops reliably at the first concrete error location and lets you jump directly there.
  - question: How are duplicate object keys treated?
    answer: RFC 8259 permits duplicate keys grammatically while warning that receivers behave inconsistently. Validation marks the file valid and emits a JSON_DUPLICATE_KEY warning pointing to the repeated member.
relatedGuideIds:
  - fix-invalid-json
  - json-minification
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Checking API webhooks, configuration files, and log snippets for strict JSON syntax without altering formatting or key order.
- Spotting subtle errors such as trailing commas, unescaped newlines, comments, or leading zeros before uploading config files to strict parsers.
- Detecting duplicate keys (including escaped equivalents like `"a"` and `"\u0061"`) that standard `JSON.parse` checks silently overwrite.

## What validation checks (and what it does not)

- **Strict RFC 8259 syntax:** Rejects JavaScript extensions like comments, trailing commas, single-quoted strings, hex numbers, `NaN`, and `Infinity`.
- **Syntax only, not Schema:** A valid check guarantees RFC 8259 grammar and valid UTF-8 text; it does not check JSON Schema rules, data types expected by a downstream API, or value semantics.
- **No silent modification:** Validating input never rewrites quotes, numbers (`1.00`, `-0`, `90071992547409931234`), or member order.

## Limits and resource protection

- **Local Web Worker validation:** Documents larger than `256 KiB` run in a background Web Worker with progress reporting, **Cancel**, and a `30 s` timeout. Your input is not uploaded to our servers.
- **Application-enforced caps:** Auto-processing pauses above `1 MiB`, syntax highlighting and undo history turn off above `1,000,000` UTF-16 characters, file/input size stops at `20 MiB` (`INPUT_TOO_LARGE`), and iterative stack nesting stops cleanly above `100,000` levels (`INPUT_TOO_DEEP`).
- **Session cleanup:** Open **Options** → **Reset and discard undo history** to clear editor text, report output, and session undo state.

## Common errors and troubleshooting

- **Trailing commas (`JSON_TRAILING_COMMA`):** Delete the extra comma before `}` or `]`, or click **Remove trailing comma (undoable)**.
- **Line breaks in strings (`JSON_CONTROL_CHARACTER_IN_STRING`):** Raw Enter newlines or literal tabs inside quotes are invalid in RFC 8259; replace them with `\n` and `\t`.
- **Multiple JSON objects (`JSON_TRAILING_CONTENT`):** If validating NDJSON / JSON Lines (`{...}\n{...}`), check one line or wrap records in `[...]` separately.
