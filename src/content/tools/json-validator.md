---
headings:
  definition: What does it mean for JSON to be valid?
  steps: How to check a JSON file
  examples: What the report shows
showExampleSizes: false
definition: |-
  JSON is valid when it follows the grammar in RFC 8259: keys and strings in double quotes, commas between items but not after the last one, and one value at the top level. A strict parser refuses anything else.

  This validator reads your text without changing it. If there is a mistake, it shows the line and column. If there is none, you get a short report on what the document contains.
steps:
  - Paste JSON into Input JSON, or upload a file.
  - Select Validate JSON, or press Ctrl+Enter (⌘+Enter on a Mac).
  - If the badge says Invalid JSON, use the Jump to line button and correct the text there.
  - Validate again. Only the first error is shown at a time, so a file can need more than one round.
examples:
  - title: A valid webhook payload
    input: '{"event":"invoice.paid","livemode":false,"data":{"amount":4200,"currency":"usd","lines":["pro-plan"],"discount":null}}'
    note: 'The report confirms the syntax and counts what it found. If you expected 20 records and see 1 object, the problem is in the data and not in the syntax.'
  - title: Valid, but a key appears twice
    input: '{"port":8080,"host":"db1","port":9090}'
    note: 'This is valid JSON, so it passes with a warning. Most parsers keep 9090 and drop 8080 without telling you, which is a common reason why a changed setting has no effect.'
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
    description: 'Extra values follow the first complete root JSON value. Files with one value per line (JSON Lines, NDJSON) are accepted, and an error names the record.'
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
  - question: Does this validator check JSON Schema?
    answer: 'No. It checks syntax only. It cannot tell you that a required field is missing or that a price should be a number. For that, write a schema and use the JSON Schema Validator on this site.'
  - question: Why does it show only one error?
    answer: 'After a missing quote or bracket, a parser has to guess where the next value starts, and most later messages would be wrong. Fix the first error and run it again.'
  - question: Is a single number or string valid JSON?
    answer: 'Yes. Since RFC 7159 in 2014, any JSON value can stand alone, so 42, "text" and null are valid documents. Some older libraries still expect an object or array at the top.'
  - question: Are duplicate keys an error?
    answer: 'Not in the grammar. RFC 8259 says that names should be unique, and that the result is unpredictable when they are not. You get a warning with the position of the first repeated key.'
  - question: Is tsconfig.json or VS Code settings.json valid JSON?
    answer: 'Often not. These files allow comments and trailing commas, a dialect usually called JSONC. This tool reports both as errors, and that is correct if the file is meant for a strict parser.'
relatedGuideIds:
  - open-json-file
  - fix-invalid-json
  - large-numbers-in-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## How to find the real mistake

The reported position is where the text stopped making sense. The mistake itself is there or just before it.

| Message | Look for |
| --- | --- |
| `Remove the trailing comma.` | A comma before `}` or `]` |
| `Expected a comma or the closing delimiter.` | A missing comma on the line above, or an unescaped quote inside a string |
| `Expected a double-quoted member name.` | Single quotes or no quotes around a key |
| `Expected a JSON value.` | `True`, `None`, curly quotes, or text before the first bracket |
| `Invalid number continuation.` | A number with a leading zero, such as `01234` |
| `Escape the control character.` | A real line break or tab inside a string |
| `Expected a complete JSON value.` | A bracket that is never closed, or a file that was cut off |

## Troubleshooting examples

### A bracket closed with the wrong character

<pre tabindex="0"><code>{
  "name": "nightly",
  "days": [1, 3, 5}
}</code></pre>

The error is on line 3, at the `}`. The list was opened with `[`, so it must end with `]`:

<pre tabindex="0"><code>{
  "name": "nightly",
  "days": [1, 3, 5]
}</code></pre>

### A postcode or ID that starts with zero

`{"zip": 01234}` is invalid, because JSON numbers cannot start with an extra zero. If the zero matters, the value is text:

<pre tabindex="0"><code>{"zip": "01234"}</code></pre>

### A date without quotes

`{"due": 2024-01-05}` gives a missing comma error after `2024`. JSON has no date type, so write the date as a string.

### Curly quotes from a document or chat

`“name”` and `"name"` look alike, but only the straight quotes are JSON. Word processors and chat apps replace them while you type.

If the file has many mistakes of the same kind, such as single quotes everywhere, [JSON Repair](/json-repair) can fix them together and lists every change.

## What a passing result does not tell you

A document can be valid JSON and still be wrong for the program that reads it. The validator does not know which fields are required, which values are allowed or how large a number may be. It also accepts numbers that some languages cannot store, such as `1e400`.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Automatic processing | Up to `1 MiB` |
| Nesting | `100,000` levels |

Files above `256 KiB` are checked in a background thread, for at most `30 s`.

The check runs in your browser and the file is not sent to our servers. The report contains counts, not your values, so you can share it without sharing the data.
