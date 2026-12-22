---
definition: Convert JSON to clean YAML 1.2 in your browser without sorting keys or rounding large numbers. JSON to YAML turns JSON objects, arrays, numbers, booleans, and strings into readable block YAML while safely quoting ambiguous words like yes, no, true, or null and avoiding unsafe custom YAML tags.
steps:
  - Paste valid JSON into Input JSON, upload a .json or UTF-8 .txt file, or click Sample.
  - Pick 2 spaces (default) or 4 spaces from Indentation in the toolbar (or Options on mobile), or enable Quote all strings.
  - Click Convert to YAML or press Ctrl/⌘+Enter.
  - Copy the YAML result or download it as <name>.yaml or output.yaml.
examples:
  - title: Convert nested objects and arrays while quoting ambiguous YAML strings
    input: '{"service":"billing","enabled":true,"retries":3,"flagWord":"yes","pin":"007","ports":[80,443],"notes":"line 1\nline 2"}'
    note: Words such as "yes" and leading-zero codes like "007" are double-quoted so YAML 1.1 and 1.2 parsers read them back as strings rather than booleans or numbers.
  - title: Preserve numeric key order, decimals and large integers
    input: '{"10":"ten","2":"two","prec":1.00,"id":90071992547409931234}'
    note: Large integers and decimal precision pass through verbatim instead of being rounded through JavaScript Number serialization.
options:
  - name: Indentation (2 spaces / 4 spaces)
    description: Sets spaces per nested block level. Array object items align subsequent keys directly below the first key following "- ".
  - name: Quote all strings
    description: Off by default. Enable to emit every string scalar and key in double quotes instead of clean unquoted text or literal | blocks.
  - name: Auto-process on input
    description: Unchecked on first use. Converts after a 300 ms pause up to 512 KiB.
errorReference:
  - code: OUTPUT_TOO_LARGE
    description: 'Generated YAML would exceed the 20 MiB output limit.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (YAML still produced). Duplicate object keys are preserved in order; note that strict YAML 1.2 parsers forbid duplicate mapping keys and may reject or overwrite them.'
  - code: INPUT_TOO_COMPLEX
    description: 'JSON AST exceeds the 2,000,000-node limit.'
  - code: INPUT_TOO_DEEP
    description: 'JSON nesting exceeds the 2,500-level converter limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit and was not processed.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains an unpaired UTF-16 surrogate.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or unsupported whitespace outside strings.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before completing a root value, }, or ].'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing comma between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon after an object key.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must be double-quoted strings.'
  - code: JSON_INVALID_NUMBER
    description: 'Invalid RFC 8259 number literal.'
  - code: JSON_INVALID_ESCAPE
    description: 'Invalid backslash escape sequence.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped control character (U+0000–U+001F) inside a string.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing quote on a string literal.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON forbids // and /* ... */ comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra content after the first complete JSON root value.'
faq:
  - question: Why does JSON to YAML quote strings like "yes", "no", or "007"?
    answer: Older YAML 1.1 parsers silently interpret unquoted yes/no/on/off as booleans and 007 as octal integers, and all YAML parsers coerce unquoted true/false/null/numbers. Quoting ambiguous scalars guarantees they stay strings everywhere.
  - question: How are multi-line JSON strings converted?
    answer: Printable multi-line strings containing newlines emit cleanly as YAML literal blocks (| or |-). Strings containing tabs, carriage returns, or other control characters use YAML double-quoted escapes (\t, \r, \n) so no character is altered.
  - question: What happens if my JSON contains duplicate keys?
    answer: JSON to YAML preserves both entries in original order and emits a JSON_DUPLICATE_KEY warning. Be aware that the YAML 1.2 specification requires unique mapping keys, so strict YAML consumers typically fail or keep only one key unless duplicates are resolved first.
  - question: Does YAML output include custom tags or anchors?
    answer: No. Output uses plain YAML 1.2 syntax with zero !! custom tags or anchors, making it safe to load in standard YAML parsers.
relatedGuideIds:
  - json-minification
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Turning JSON payloads, Kubernetes manifests, or OpenAPI fragments into human-friendly YAML config files.
- Inspecting deeply nested JSON settings with block indentation and literal multi-line string blocks (`|`).

## Representational notes

- **Type coercion protection:** Ambiguous strings (`true`, `false`, `null`, `~`, `yes`, `no`, `on`, `off`, numeric patterns, `12:30`, dates such as `2026-12-16`, leading indicators like `-` or `#`, or empty `""`) are double-quoted cleanly.
- **Duplicate keys disclosure:** While JSON allows repeated keys syntactically (and this converter emits them verbatim with a warning), standard YAML mappings forbid duplicate keys; resolve duplicate keys in JSON before passing the YAML to strict validators.

## Common errors and troubleshooting

- **A YAML parser rejects the result because of a repeated key (`JSON_DUPLICATE_KEY`):** The JSON has the same key twice and both were kept. Remove one of them in the JSON.
- **Keys such as `"on"`, `"n"` or `"8080"` have quotes:** They would otherwise be read as a boolean or a number by some parsers. The quotes are not part of the key.
- **A long text stays on one line with `\t` or `\r\n` in it:** Block style (`|`) is used only for text without tabs and carriage returns. The value is unchanged. If you don't need Windows line endings, replace `\r\n` with `\n` in the JSON first.
- **One JSON object per line refused (`JSON_TRAILING_CONTENT`):** Convert one line at a time, or wrap the lines in an array.

## Limits and resource protection

- **Local Web Worker conversion:** Inputs above `128 KiB` run locally in a Web Worker with **Cancel** and a `30 s` timeout.
- **Application caps:** Input size stops at `10 MiB`, container nesting at `2,500` levels, AST nodes at `2,000,000`, and generated YAML output at `20 MiB`. Outputs above `512 KiB` skip preview rendering while remaining copyable and downloadable.
- **Session clear:** Open **Options** → **Reset and discard undo history** to clear text and undo state.
