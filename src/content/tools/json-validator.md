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
  - The badge below the editor says Valid JSON or Invalid JSON while you type.
  - If the badge says Invalid JSON, use the Jump to line button and correct the text there.
  - Go on until the badge changes. Only the first error is shown at a time, so a file can need more than one round.
examples:
  - title: A valid webhook payload
    input: '{"event":"invoice.paid","livemode":false,"data":{"amount":4200,"currency":"usd","lines":["pro-plan"],"discount":null}}'
    note: 'The report confirms the syntax and counts what it found. If you expected 20 records and see 1 object, the problem is in the data and not in the syntax.'
  - title: Valid, but a key appears twice
    input: '{"port":8080,"host":"db1","port":9090}'
    note: 'This is valid JSON, so it passes with a warning. Most parsers keep 9090 and drop 8080 without telling you, which is a common reason why a changed setting has no effect.'
errorReference:
  - code: JSON_TRAILING_COMMA
    description: 'There is a comma right before } or ]. Delete it, or use the button in the error message. You can undo that.'
  - code: JSON_MISSING_COMMA
    description: 'A comma is missing between two entries, or something else follows a value.'
  - code: JSON_MISSING_COLON
    description: 'A colon is missing between a key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'A key needs double quotes. Single quotes or no quotes are not valid JSON.'
  - code: JSON_INVALID_NUMBER
    description: 'The number is written in a way JSON does not know, such as +1, 01, .5, a hex number, NaN or Infinity.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by the wrong character. Allowed are \", \\, \/, \b, \f, \n, \r, \t and \uXXXX.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A tab, line break or other control character stands inside quotes. Write it as an escape, such as \t or \n.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: JSON_UNEXPECTED_END
    description: 'The text ends before the JSON is complete.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments. Remove them.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is an unexpected character outside a string. If it is an invisible one, such as a no-break space, the message names it.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more than one JSON value. Files with one value per line (JSON Lines, NDJSON) are accepted, and an error names the record.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. The document is valid, but a key repeats in one object. The position is that of the first repeat.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 100,000 levels deep.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 50 MB.'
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
  - json-lines
  - json-formatters-compared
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
| `Expected a comma or a closing bracket.` | A missing comma on the line above, or an unescaped quote inside a string |
| `Expected a key in double quotes.` | Single quotes or no quotes around a key |
| `Expected a value.` | `True`, `None`, curly quotes, or text before the first bracket |
| `This number is followed by a character that does not belong to it.` | A number with a leading zero, such as `01234` |
| `A string cannot contain a real line break, tab or other control character.` | A real line break or tab inside a string |
| `The text ends before the JSON is complete.` | A bracket that is never closed, or a file that was cut off |

## Checking a file from the command line

| Command | Prints nothing bad when | Watch out for |
| --- | --- | --- |
| `jq empty file.json` | the file parses | jq 1.7 reads `NaN` and turns it into `null` |
| `python3 -m json.tool file.json > /dev/null` | the file parses | Python accepts `NaN` and `Infinity` |

Neither `NaN` nor `Infinity` is valid JSON, so a file can pass these commands and still be refused by another program. This page reports both as errors.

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

### A character you cannot see

`{"id": 7}` can fail even though it looks perfect. Text copied from a web page, a chat or a PDF may carry a no-break space or a zero width space, and JSON allows neither outside quotes. The message then gives its name and code, for example `Zero width space (U+200B)`, and a button takes out all of them after that point. Characters inside quotes stay, because they are valid there. To find those too, use the [Invisible Character Detector](/invisible-character-detector).

### Curly quotes from a document or chat

`“name”` and `"name"` look alike, but only the straight quotes are JSON. Word processors and chat apps replace them while you type.

If the file has many mistakes of the same kind, such as single quotes everywhere, [JSON Repair](/json-repair) can fix them together and lists every change.

## What a passing result does not tell you

A document can be valid JSON and still be wrong for the program that reads it. The validator does not know which fields are required, which values are allowed or how large a number may be. It also accepts numbers that some languages cannot store, such as `1e400`.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `50 MB` |
| Updates as you type | Up to `5 MB` |
| Nesting | `100,000` levels |

Files above `256 KiB` are checked in a background thread, for at most `2 min`.

The check runs in your browser and the file is not sent to our servers. The report contains counts, not your values, so you can share it without sharing the data.
