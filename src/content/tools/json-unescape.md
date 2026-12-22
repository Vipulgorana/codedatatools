---
definition: Decode a quoted or unquoted JSON string literal back to plain text in your browser. JSON Unescape turns \n, \t, \", \\, and UTF-16 \uXXXX escape sequences (including emoji surrogate pairs) into readable text with strict RFC 8259 validation and zero code execution.
steps:
  - Paste an escaped JSON string (with or without surrounding double quotes) into Escaped JSON string, upload a file, or click Sample.
  - 'Pick Input handling in the toolbar (or inside Options on mobile): Auto detects outer quotes, or force Quoted ("…") or Unquoted body.'
  - Click Unescape JSON or press Ctrl/⌘+Enter. Optionally turn on Auto-process on input (up to 1 MiB).
  - Copy the decoded text or download it as unescaped.txt.
examples:
  - title: Unescape a quoted JSON string literal
    input: '"Line 1\n\"Quoted\" path: C:\\apps\\config.json\t\u00e9"'
    note: Leading and trailing double quotes are stripped when decoding a quoted JSON string value.
  - title: Decode surrogate-pair Unicode escapes (unquoted body)
    input: 'Hello \uD83D\uDE00 from \u0055\u0054\u0046-16'
    note: High and low \uXXXX surrogate pairs combine into the full Unicode character.
options:
  - name: Input handling (Auto / Quoted / Unquoted body)
    description: Auto inspects character 0—if input begins with ", it parses a single quoted JSON string; otherwise it treats input as a string body. Choose Quoted or Unquoted body explicitly when you want strict enforcement of one format.
  - name: Auto-process on input
    description: Unchecked on first use. Decodes after a 300 ms pause for inputs up to 1 MiB.
errorReference:
  - code: JSON_INVALID_ESCAPE
    description: 'Unsupported escape sequence (such as \x20, \'', short \u12, or a trailing backslash). Only RFC 8259 escapes are accepted.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped literal newline, tab, or ASCII control character (U+0000–U+001F) found in the JSON string literal.'
  - code: JSON_UNESCAPED_QUOTE
    description: 'Literal " found inside an unquoted string body. Escape it as \" or switch to quoted input.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Quoted input started with " but ended before a closing double quote.'
  - code: JSON_EXPECTED_QUOTED_STRING
    description: 'Quoted mode was selected, but the input does not begin with ".'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra characters appear after the closing double quote of a quoted JSON string.'
  - code: INPUT_UNPAIRED_SURROGATE
    description: 'Warning (output still produced). Input decoded an unpaired UTF-16 surrogate unit (\uD800–\uDFFF), which is invalid UTF-8.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit and was not processed.'
faq:
  - question: Does JSON Unescape ever use eval() or execute strings as JavaScript?
    answer: Never. It uses a single-pass character parser written for RFC 8259 §7 string rules. Even strings containing HTML, script tags, or JavaScript syntax remain inert plain text.
  - question: Why does an input containing literal newlines fail in JSON Unescape?
    answer: Under RFC 8259, raw line breaks and tabs inside a JSON string literal are invalid—they must be written as \n, \r, or \t.
  - question: Will JSON Unescape accidentally decode the same string twice?
    answer: No. Decoding runs strictly once per request (for example, \\n decodes to the two characters \n, not a newline character).
  - question: Can it decode \x41, single-quoted strings, or ES6 \u{1F600}?
    answer: No. Those are JavaScript or JSON5 string extensions, not standard RFC 8259 JSON, and are rejected cleanly with their exact error position.
relatedGuideIds:
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Inspecting stringified JSON payloads or escaped SQL/HTML/log blobs captured inside API fields without losing tabs or indentation.
- Verifying `\uXXXX` and UTF-16 surrogate pair sequences decode to the expected Unicode characters.
- Catching broken escapes, unescaped quotes, or trailing text when debugging serialized strings.

## Strict decoding and edge cases

- **No silent trimming:** Surrounding spaces are preserved unless outside quotes cause `JSON_TRAILING_CONTENT` in quoted mode.
- **Unicode surrogate pairs:** Adjacent valid high (`\uD800`–`\uDBFF`) and low (`\uDC00`–`\uDFFF`) escapes merge into one code point; lone surrogate escapes produce a warning (`INPUT_UNPAIRED_SURROGATE`) instead of crashing.

## Common errors and troubleshooting

- **`{"a":"b"}` is refused (`JSON_UNESCAPED_QUOTE`):** That is ordinary JSON, not an escaped string, so there is nothing to decode. Use [JSON Formatter](/json-formatter) to read it.
- **A quoted string is refused at column 2:** There is a space or another character before the opening quote, so **Auto** treats the input as an unquoted body. Delete whatever comes before the quote.
- **Backslashes remain in the result:** The text may have been escaped twice. Copy the output into the input and run it once more, but only if the backslashes left are escapes and not part of the text, as in a file path.
- **A Windows path is refused, or gains line breaks (`JSON_INVALID_ESCAPE`):** `C:\new\Users` is not escaped text. `\n` would become a line break and `\U` is not a JSON escape. A path that was escaped has two backslashes in each place.
- **`\'` is refused:** JavaScript and Python allow it, but JSON does not. Replace `\'` with `'`.

## Limits and resource protection

- **Local Web Worker processing:** Inputs larger than `256 KiB` run in a background Web Worker with **Cancel** and a `30 s` timeout.
- **Application limits:** Input size is capped at `10 MiB` (`INPUT_TOO_LARGE`), auto-processing pauses above `1 MiB`, and outputs above `1 MiB` skip preview rendering while staying copyable and downloadable.
- **Session cleanup:** Open **Options** → **Reset and discard undo history** to clear input, output, and undo history.
