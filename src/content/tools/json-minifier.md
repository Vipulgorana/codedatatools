---
headings:
  steps: How to minify JSON
  examples: JSON minification examples
definition: |-
  JSON Minifier removes the spaces, tabs and line breaks that only make JSON easier to read. The result is one line of text that means the same to a parser and takes fewer bytes.

  This tool copies every key, string and number as you typed it. It does not rebuild the document with JSON.parse and JSON.stringify, so a long ID such as 90071992547409931 is not rounded and 49.90 does not turn into 49.9.
steps:
  - Paste your JSON into Input JSON, drop a file on the editor, or choose Upload for a .json file.
  - Select Minify JSON, or press Ctrl+Enter (⌘+Enter on a Mac).
  - If there is an error, use the Jump to line button to go to it. A valid document shows the bytes saved in the status bar.
  - Select Copy, or Download to save the result as minified.json.
examples:
  - title: Shrink an order payload
    input: |
      {
        "orderId": 90071992547409931,
        "currency": "EUR",
        "total": 49.90,
        "items": [
          { "sku": "MUG-01", "qty": 2, "note": "gift  wrap" },
          { "sku": "TEE-M", "qty": 1, "note": null }
        ]
      }
    note: 'The indentation is gone, but the two spaces inside "gift  wrap" are data and stay. The order ID is larger than JavaScript can store exactly, so running this document through JSON.parse and JSON.stringify would change it.'
  - title: Escapes are not rewritten
    input: '{ "city": "Z\u00fcrich", "path": "\/api\/v2", "tab": "a\tb" }'
    note: 'Writing ü instead of \u00fc would save a few more bytes. The tool leaves it alone, because some systems accept only ASCII and a signature may depend on the exact text.'
  - title: A repeated key produces a warning
    input: '{ "timeout": 30, "retries": 3, "timeout": 60 }'
    note: Both timeout entries are kept. Many parsers silently use the last one, so decide which value you want and delete the other.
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
    description: 'More than one root JSON value was supplied. Files with one value per line (JSON Lines, NDJSON) are accepted.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line (JSON Lines). Each record is minified and stays on its own line.'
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
  - question: How much smaller does minified JSON get?
    answer: It depends on how much of the file is indentation. Deeply nested data with short values shrinks the most, and JSON that is already on one line barely changes. The status bar shows the saving for your own input, and the examples on this page show theirs.
  - question: Is it still worth minifying if my server uses gzip or Brotli?
    answer: The gain is smaller, because compression already handles repeated spaces well. Minifying still helps where nothing compresses the text, for example in a database column, an environment variable, a log line or a message queue with a size limit.
  - question: Can minifying break my JSON?
    answer: Not for a program that parses it, because whitespace between JSON tokens has no meaning. It does change the text itself. A checksum or signature made from the formatted file will not match the minified one, so sign the version you send.
  - question: Can I minify JSON with comments or trailing commas?
    answer: No. Files such as tsconfig.json often contain both, but they are not standard JSON, so the tool stops at the first one. Remove them by hand, or use JSON Repair to strip them first.
  - question: How do I turn minified JSON back into readable JSON?
    answer: Paste it into the JSON Formatter. The original indentation is not stored anywhere, so you choose a new one, but no data has been lost.
relatedGuideIds:
  - json-minification
  - large-numbers-in-json
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## When a one-line JSON file helps

- **Environment variables and CI secrets.** A service account key or feature flag set is easier to store as a single line than as a block with line breaks.
- **Test fixtures and API mocks.** Large recorded responses take less space in a repository, although diffs become harder to read.
- **Request bodies in a shell.** `curl -d '{"qty":2}'` is easier to quote than a multi-line string.
- **JSON Lines files.** Each record must fit on one line. Records that are spread over several lines have to be minified one at a time.

Keep the formatted version if people edit the file. To get it back later, use the [JSON Formatter](/json-formatter).

## <span id="validation-and-file-handling"></span>What stays the same and what changes

Only four characters are removed, and only outside strings: space, tab, line feed and carriage return. These are the whitespace characters that [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259#section-2) allows between tokens.

| Kept as written | Not kept |
| --- | --- |
| Order of keys and array items | Indentation and blank lines |
| Number spelling, such as `1.00`, `-0` and `6.02e23` | Spaces after `:` and `,` |
| Escapes, such as `\/` and `\u00fc` | A byte order mark at the start |
| Repeated keys, with a warning | |

The tool does not shorten keys, drop `null` values or remove empty objects. Those edits change the data, so make them where the JSON is produced.

## JSON minifier errors and troubleshooting

Input is checked before anything is removed. At the first problem the tool stops, shows the line and column, and gives no output.

### A comma after the last item

<pre tabindex="0"><code>{
  "debug": false,
  "level": "info",
}</code></pre>

This gives "Remove the trailing comma." at line 3. JavaScript allows that comma and JSON does not. The **Remove trailing comma** button makes the edit for you, and Undo reverses it.

### Backslashes in a Windows path

<pre tabindex="0"><code>{"logDir": "C:\data\logs"}</code></pre>

The message is "Invalid JSON escape.", because `\d` is not one of the escapes JSON defines. Double each backslash:

<pre tabindex="0"><code>{"logDir": "C:\\data\\logs"}</code></pre>

Watch out for paths like `C:\temp`. `\t` is a valid escape for a tab, so that mistake produces no error.

### Several JSON values in one file

Log exports often put one object on each line. This format is called JSON Lines or NDJSON. Each record is minified and keeps its own line. To make one JSON document of them, wrap the records in `[` and `]` with commas in between.

### Python output instead of JSON

`{'active': True}` fails on the single quote. It is a printed Python dictionary. Use `json.dumps()` in the script, or let [JSON Repair](/json-repair) convert the quotes and `True`.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Automatic processing | Up to `1 MiB` |
| Output preview | Up to `1 MiB`. Copy and Download still give you everything |
| Nesting | `100,000` levels |

Input above `256 KiB` is handled in a background thread that you can cancel, with a limit of `30 s`. Above one million characters, syntax colors and undo are switched off to save memory.

Minifying happens in your browser, and your JSON is not sent to our servers or saved by the site. The page does remember whether you switched on **Auto-process on input**. The [Privacy Policy](/privacy) covers the rest.
