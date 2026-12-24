---
headings:
  definition: What changes when JSON becomes YAML?
  steps: How to convert JSON to YAML
  examples: JSON and the YAML it becomes
  options: YAML layout options
showExampleSizes: false
definition: |-
  The data stays the same and the punctuation goes. Braces and brackets turn into indentation and dashes, and most quotes disappear.

  The quotes that remain matter. In YAML a bare no, on or 1.10 can be read as a boolean or a number, so this converter keeps quotes around strings like these.
steps:
  - Paste JSON into Input JSON, or upload a .json file.
  - Choose 2 or 4 spaces under Indentation.
  - The YAML appears on the right. A document above 512 KiB is converted when you select Convert to YAML.
  - Read any warning, then copy or download the YAML.
examples:
  - title: Strings that look like other types
    input: '{"service":"billing","flagWord":"yes","country":"NO","version":"1.10","zip":"02134","on":true}'
    note: 'yes, NO, 1.10 and 02134 were strings in the JSON and are quoted, so they stay strings. The key on is quoted for the same reason, and true is left bare because it was a boolean.'
  - title: Lists, empty values and a long string
    input: '{"ports":[80,443],"labels":{},"motd":"Welcome\nMaintenance at 22:00","ratio":1.50}'
    note: 'A string with line breaks becomes a block after |-, which is easier to edit. The empty object stays {}, and 1.50 keeps its zero.'
options:
  - name: Indentation
    description: 2 spaces (default) or 4 spaces for each level.
  - name: Quote all strings
    description: Puts double quotes around every key and string, and writes line breaks as \n instead of blocks.
errorReference:
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line. The records become the items of one YAML list.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A key repeats in one object. Both lines are kept, but YAML does not allow this, so the program that reads the file may refuse it or drop one.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 2,000,000 values.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 2,500 levels deep.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is a character where a value should start, or a special space outside a string.'
  - code: JSON_UNEXPECTED_END
    description: 'The text ends before the JSON is complete.'
  - code: JSON_TRAILING_COMMA
    description: 'There is a comma right before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'A comma is missing between two items or entries.'
  - code: JSON_MISSING_COLON
    description: 'A colon is missing between a key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'A key has no double quotes around it.'
  - code: JSON_INVALID_NUMBER
    description: 'This is not a valid JSON number.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a character that JSON does not allow there.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A string contains a real line break or tab. Write \n or \t instead.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments. Remove them.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more text after the end of the JSON value.'
faq:
  - question: Is JSON already valid YAML?
    answer: 'Mostly, under YAML 1.2, so many tools accept a .json file as it is. Converting is about making a file that people can read and edit.'
  - question: Are comments added to the result?
    answer: 'No. JSON has no comments, so there are none to carry over. Add them to the YAML afterwards.'
  - question: Can I convert several documents at once?
    answer: 'No. The input is one JSON value. A JSON array becomes a YAML list, not a series of documents separated by ---.'
  - question: Why are dates in quotes?
    answer: 'Older YAML readers turn a bare 2026-12-23 into a date object. The quotes keep it as the text that your JSON held.'
relatedGuideIds:
  - json-vs-yaml
  - large-numbers-in-json
  - fix-invalid-json
  - yaml-multiline-strings
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Using the result in a config file

YAML depends on indentation. When you paste the result under an existing key, indent the whole block by the same amount, with spaces and not tabs.

The converter does not know the schema of Kubernetes, GitHub Actions or any other program. It changes the notation only, so a wrong field name stays wrong.

To read a YAML file back as JSON, use [YAML to JSON](/yaml-to-json). To tidy YAML that you have edited, use the [YAML Formatter](/yaml-formatter).

## Conversion troubleshooting

**The YAML reader reports a duplicate key.** The JSON had the same key twice, and both were written. Delete one in the JSON and convert again.

**A multi-line string appears as `"...\r\n..."`.** Text with carriage returns or tabs cannot be written as a block without losing them, so it is escaped. The value is unchanged.

**The input is refused.** Check for comments or a trailing comma. The message gives the line and column, and [JSON Repair](/json-repair) can fix both.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Generated YAML | `20 MiB` |

Conversion runs on your own computer, and the JSON is not uploaded to our servers. Config files tend to hold passwords, so remove them or replace them with placeholders before you share the result.
