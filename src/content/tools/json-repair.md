---
headings:
  definition: What can JSON Repair fix?
  steps: How to repair broken JSON
  examples: Before and after a repair
  options: Output format
showExampleSizes: false
definition: |-
  JSON Repair corrects text that is almost JSON: a JavaScript object, a printed Python dictionary, or a config file with comments. It makes only changes with one clear meaning and lists them with their line and column.

  If a value or bracket is missing, it stops instead of guessing. The result is checked with a strict JSON parser before you see it, and your original text stays in the left editor.
steps:
  - Paste the text into Malformed JSON input, or upload a file.
  - Select Repair JSON, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Read the list of changes. Select a line number to see that place in your text.
  - Copy or download the result. Apply repaired JSON to input replaces the left editor, and you can undo that.
examples:
  - title: A settings file with comments
    input: |
      {
        // used by staging only
        endpoint: "http://10.0.0.5:9200//logs",
        retries: 3, /* was 5 */
        active: True,
      }
    note: 'Comments are removed because JSON has no place for them, and True becomes true. The two slashes inside the address are part of a string, so they stay.'
  - title: A Python dictionary from a log
    input: "{'user': 'O\\'Brien', 'active': True, 'manager': None, 'roles': ['admin', 'audit',]}"
    note: "This is what print() shows for a Python dictionary. The quotes, True, None and the last comma are converted. The apostrophe in O'Brien no longer needs a backslash."
options:
  - name: '2 spaces (default), 4 spaces or Compact'
    description: The layout of the result. Compact writes everything on one line. Valid input is laid out again as well, because the output always gets the chosen format.
errorReference:
  - code: REPAIR_APPLIED
    description: 'Warning (repaired output produced). Indicates heuristic changes ran; inspect the numbered Change log with line/column jumps before treating output as authoritative data.'
  - code: REPAIR_CHANGE
    description: 'Info detail entry identifying one applied fix (comment, trailing comma, single-quoted string, unquoted key, Python literal, control char, or outer space) and its exact location (first 50 shown inline).'
  - code: REPAIR_CHANGE_LIMIT
    description: 'Info notice shown when more than 50 repairs occurred; the first 50 entries render inline while per-line metadata tracking caps at 10,000 entries.'
  - code: REPAIR_NO_CHANGES
    description: 'Info notice indicating the input was already valid RFC 8259 JSON with zero repairs needed.'
  - code: REPAIR_AMBIGUOUS_SYNTAX
    description: 'Error (refused). Missing values, missing colons, missing commas, numbers starting with a dot or plus sign (.5, +1), or structural ambiguities where repairing would require guessing user intent.'
  - code: REPAIR_UNSUPPORTED_CONSTRUCT
    description: 'Error (refused). Constructs such as NaN, Infinity, undefined, hex literals (0x10), and numbers with a leading zero (01) or a trailing dot (1.) cannot be converted cleanly without changing meaning.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (repaired output still valid). Duplicate object keys stay in original order.'
  - code: OUTPUT_TOO_LARGE
    description: 'Repaired output exceeds the 10 MiB cap.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 5 MiB limit and was not processed.'
  - code: INPUT_TOO_DEEP
    description: 'Container nesting exceeds the 2,500-level limit.'
  - code: INPUT_INVALID_UNICODE
    description: 'String contains a broken (unpaired) UTF-16 surrogate.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token.'
  - code: JSON_UNEXPECTED_END
    description: 'Missing closing quotes, braces, brackets, or value before EOF.'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma could not be resolved cleanly.'
  - code: JSON_MISSING_COMMA
    description: 'Ambiguous missing comma between items.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon after object key.'
  - code: JSON_EXPECTED_KEY
    description: 'Unsupported key token that cannot be converted into a string key safely.'
  - code: JSON_INVALID_NUMBER
    description: 'Non-RFC 8259 number literal.'
  - code: JSON_INVALID_ESCAPE
    description: 'Unsupported escape sequence (such as \\xXX or \\a) where the intended Unicode value is ambiguous.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Control character inside string quotes.'
  - code: JSON_UNTERMINATED_STRING
    description: 'String opened without a matching closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Unterminated block comment (/* ... without */).'
  - code: JSON_TRAILING_CONTENT
    description: 'Multiple top-level values or NDJSON lines cannot be repaired into a single JSON root without structural rewriting.'
faq:
  - question: Can it complete JSON that was cut off?
    answer: 'No. If the end of a response is missing, nobody can know which values belonged there, so the tool reports the missing end. Get the complete document again.'
  - question: Is the repaired JSON always what the author meant?
    answer: 'It is valid JSON, but check the changes. A comment that explained a value is gone, and in rare cases True or None may have been meant as text. Do not use the result in production without looking at the list.'
  - question: How is this different from the validator?
    answer: 'JSON Validator tells you what is wrong and leaves the text alone. JSON Repair changes the text. Use the validator when the file should have been correct, so that you can fix the program that wrote it.'
  - question: Why does it refuse NaN and Infinity?
    answer: 'JSON has no such values. null, 0 and the text "NaN" would all be possible, and each changes the data in a different way. Decide which one your application expects and replace it yourself.'
  - question: Can it fix JSON from an AI chatbot?
    answer: 'Often, if the mistakes are trailing commas, comments or single quotes. Remove the Markdown fence and any sentence around the JSON first, because text before the first bracket is refused.'
relatedGuideIds:
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Fixed, and refused on purpose

| Problem | Result |
| --- | --- |
| Comma after the last item | Removed |
| `//` and `/* */` comments | Removed |
| Single quotes around keys and strings | Changed to double quotes |
| Keys without quotes, such as `user-id:` | Quoted |
| `True`, `False`, `None` | `true`, `false`, `null` |
| Line break or tab inside a string | Written as `\n` or `\t` |
| Missing comma, colon or value | Refused |
| Missing closing bracket or quote | Refused |
| `NaN`, `Infinity`, `undefined`, `0x10`, `007`, `.5` | Refused |
| Curly quotes | Refused |

## Troubleshooting a refused repair

### An apostrophe ends the string too early

<pre tabindex="0"><code>{'status': 'can't connect'}</code></pre>

The message is "Missing comma or unexpected token between items". The string ends after `can`, and the rest makes no sense. Put a backslash before the apostrophe, or use double quotes around the value:

<pre tabindex="0"><code>{'status': "can't connect"}</code></pre>

### Text around the JSON

`callback({"id":1})`, `const x = {"id":1}` and a semicolon at the end are all refused. Delete everything before the first bracket and after the last one.

### More than one document

`{"id":1}` followed by another object on the next line is a JSON Lines file. Repair one line at a time.

### A Windows path

<pre tabindex="0"><code>{"dir": "C:\data"}</code></pre>

The tool cannot know whether `\d` was meant as a backslash and a letter, so it asks you to decide. Double the backslash: `C:\\data`. Be careful with `C:\new`, which is valid JSON and contains a line break.

When the document is valid again, the [JSON Formatter](/json-formatter) can indent it with tabs, and [JSON Diff](/json-diff) can compare it with an older version.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB`. Copy and Download still give you everything |
| Repaired size | `10 MiB` |
| Changes listed | The first `50`, with the total |

Input above `128 KiB` is repaired in a background thread within `30 s`.

The text is not sent to our servers, and no AI service is involved. The fixes are fixed rules that run in your browser, so the same input gives the same result.
