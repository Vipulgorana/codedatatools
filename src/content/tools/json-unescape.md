---
headings:
  definition: 'Get the text back out of a JSON string'
  steps: How to decode an escaped string
  examples: Escaped strings and their text
  options: Input handling
showExampleSizes: false
definition: |-
  Logs and APIs often carry text as a JSON string: one long line full of \n and \". JSON Unescape turns it back into the text it stands for, so a stack trace has its lines again and a nested payload can be read.

  It decodes one level. It does not run anything in the text.
steps:
  - Paste the string into Escaped JSON string, with or without its outer quotes.
  - Leave Input handling on Auto unless you need to force one reading.
  - The plain text appears on the right. For a string above 1 MiB, select Unescape JSON.
  - Copy the text, or download it.
examples:
  - title: A message with lines, quotes and a path
    input: '"Line 1\n\"Quoted\" path: C:\\apps\\config.json"'
    note: 'The outer quotes are removed, \n starts a new line and each doubled backslash becomes one.'
  - title: A JSON payload stored inside a string
    input: '"{\"event\":\"signup\",\"note\":\"line one\\nline two\"}"'
    note: 'The result is JSON again. The \n inside the note stays, because it belongs to the inner document.'
options:
  - name: Auto (default)
    description: If the first character is a double quote, the input is read as one quoted string. Otherwise it is read as the inside of a string.
  - name: Quoted or Unquoted body
    description: Require the outer quotes, or treat the input as the part between them.
errorReference:
  - code: JSON_INVALID_ESCAPE
    description: 'JSON does not know the escape. Examples are \x20, \'', a short \u12 and a backslash at the end.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'The string contains a real line break, tab or other control character instead of its escape.'
  - code: JSON_UNESCAPED_QUOTE
    description: 'There is a plain " in a string without outer quotes. Write \", or switch to quoted input.'
  - code: JSON_UNTERMINATED_STRING
    description: 'The string starts with a quote but has none at the end.'
  - code: JSON_EXPECTED_QUOTED_STRING
    description: 'Quoted was chosen, but the input does not start with a quote.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more text after the closing quote.'
  - code: INPUT_UNPAIRED_SURROGATE
    description: 'Warning. The string contains half of a character, which cannot be saved as UTF-8.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
faq:
  - question: How do I decode text that was escaped twice?
    answer: 'Run the tool, then put the result into the input and run it again. Only do this if the remaining backslashes are escapes. In a file path they are part of the text.'
  - question: Why is \x41 rejected?
    answer: 'JSON has no \x escapes. That form comes from JavaScript and other languages. The JSON way to write the same letter is \u0041.'
  - question: Can I paste a whole JSON object?
    answer: 'Not here. An object such as {"a":"b"} is not a string, so there is nothing to decode. Paste only the escaped string value, or format the whole object.'
  - question: Does it handle emoji written as two \u codes?
    answer: 'Yes. A pair such as \uD83D\uDE00 is joined into one character. A single half is kept, with a warning.'
relatedGuideIds:
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Getting the string out of a log line

Copy only the value: from its opening quote to the matching closing quote. A trailing comma or the field name makes the input more than one string, and the tool says so.

If the decoded text is JSON, paste it into the [JSON Formatter](/json-formatter) to indent it. To put edited text back into a string, use [JSON Escape](/json-escape).

## Decoding troubleshooting

**"JSON has no escape" on a Windows path.** `C:\new\Users` was never escaped: `\U` is not a JSON escape. Worse, `C:\new` alone decodes without an error and turns `\n` into a line break. Only decode paths that have two backslashes in each place.

**`JSON_UNESCAPED_QUOTE` at column 2.** Something, often a space, comes before the opening quote, so **Auto** read the input as a string body. Delete it.

**`it\'s` is refused.** JSON does not escape single quotes. Remove that backslash.

**"The string contains a real line break or tab."** The string was wrapped onto two lines, usually by a terminal. Join the lines and try again.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `1 MiB` |
| Output preview | Up to `1 MiB` |

Input above `256 KiB` is decoded in a background thread that stops after `30 s`.

Decoding happens on your device, and the string is not uploaded to our servers. Log lines often hold tokens and email addresses, so check the result before you share it.
