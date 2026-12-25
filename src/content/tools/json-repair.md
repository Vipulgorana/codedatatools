---
headings:
  definition: What can JSON Repair fix?
  steps: How to repair broken JSON
  examples: Before and after a repair
  options: Output format
showExampleSizes: false
definition: |-
  Text that is almost JSON: the answer of a chatbot, a log line that was cut off, a printed Python dictionary, or a file in which somebody forgot a comma. JSON Repair mends commas, brackets, quotes and comments, and lists each change with its line and column.

  It never makes up a value. Where one is missing or unclear, it stops and shows you the place. The result is checked with a strict JSON parser before you see it, and your original text stays in the left editor.
steps:
  - Paste the text into Broken JSON, or upload a file.
  - The repaired version appears on the right. For more than 512 KiB, select Repair JSON.
  - Read the list of changes. Select a line number to see that place in your text.
  - Copy or download the result. “Use this as the input” puts it into the left editor, and you can undo that.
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
  - title: A chatbot answer that stops too early
    input: |
      Here is the JSON:

      ```json
      {
        "title": "Leek soup",
        "serves": 4
        "steps": ["Wash the leeks", "Cut them into ri
    note: 'The sentence and the fence are removed, and the comma after 4 is added. The last text is closed where it ends, so you can see that a part of the recipe is missing.'
options:
  - name: '2 spaces (default), 4 spaces or Compact'
    description: The layout of the result. Compact writes everything on one line. Valid input is laid out again as well, because the output always gets the chosen format.
errorReference:
  - code: REPAIR_APPLIED
    description: 'Warning. The text was changed. Go through the numbered Change log before you rely on the result.'
  - code: REPAIR_CHANGE
    description: 'Info. One fix and its position, for example a removed comment, an added comma or a changed quote. The first 50 are shown.'
  - code: REPAIR_CHANGE_LIMIT
    description: 'Info. There were more than 50 fixes, and only the first 50 are listed. Changed lines are marked for up to 10,000 fixes.'
  - code: REPAIR_NO_CHANGES
    description: 'Info. The input was already valid JSON, so nothing was changed.'
  - code: REPAIR_AMBIGUOUS_SYNTAX
    description: 'Refused. A value or colon is missing, or it is not clear where one entry ends and the next begins.'
  - code: REPAIR_UNSUPPORTED_CONSTRUCT
    description: 'Refused. NaN, Infinity, undefined, hex numbers (0x10) and numbers such as 007 could mean different things, so you have to correct them yourself.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A key repeats in one object. Both entries are kept, in the same order.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 10 MiB.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 5 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 2,500 levels deep.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is a character where a value should start.'
  - code: JSON_UNEXPECTED_END
    description: 'There is no JSON in the text, only spaces or comments.'
  - code: JSON_TRAILING_COMMA
    description: 'There is an extra comma that could not be removed.'
  - code: JSON_MISSING_COMMA
    description: 'A comma may be missing, but it is not clear where.'
  - code: JSON_MISSING_COLON
    description: 'A colon is missing between a key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'A key contains characters that cannot be put in quotes without a guess.'
  - code: JSON_INVALID_NUMBER
    description: 'This is not a valid JSON number.'
  - code: JSON_INVALID_ESCAPE
    description: 'The code \u is not followed by four hex digits.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A string contains a control character.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A quote was forgotten, and the string runs over several lines. Close it where it should end.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'A comment starts with /* and never ends.'
  - code: JSON_TRAILING_CONTENT
    description: 'The text holds several JSON values, for example one per line. They cannot become one document without changing the structure.'
faq:
  - question: Can it complete JSON that was cut off?
    answer: 'It closes the open brackets, so that a program can read what has arrived. An entry without a value at the end is removed. The missing part does not come back, so get the complete document if you need all of it.'
  - question: Is the repaired JSON always what the author meant?
    answer: 'It is valid JSON, but check the changes. A comment that explained a value is gone, and in rare cases True or None may have been meant as text. Do not use the result in production without looking at the list.'
  - question: How is this different from the validator?
    answer: 'JSON Validator tells you what is wrong and leaves the text alone. JSON Repair changes the text. Use the validator when the file should have been correct, so that you can fix the program that wrote it.'
  - question: Why does it refuse NaN and Infinity?
    answer: 'JSON has no such values. null, 0 and the text "NaN" would all be possible, and each changes the data in a different way. Decide which one your application expects and replace it yourself.'
  - question: Can it fix JSON from an AI chatbot?
    answer: 'Yes, you can paste the whole answer. The sentence before the JSON, the Markdown fence and the text after it are removed. If the answer holds several blocks of JSON, paste one of them.'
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
| Curly quotes from a word processor | Changed to straight ones |
| Missing comma between two entries | Added |
| Missing closing bracket | Added |
| Text that ends in the middle | Closed, and an entry without a value is removed |
| `.5` or `+5` | `0.5` or `5` |
| A sentence, a Markdown fence or `callback(…)` around the JSON | Removed |
| Missing colon or value | Refused |
| `NaN`, `Infinity`, `undefined`, `0x10`, `007` | Refused |

## Troubleshooting a refused repair

### An apostrophe ends the string too early

<pre tabindex="0"><code>{'status': 'can't connect'}</code></pre>

The message is "A comma may be missing here". The string ends after `can`, and the rest makes no sense. Put a backslash before the apostrophe, or use double quotes around the value:

<pre tabindex="0"><code>{'status': "can't connect"}</code></pre>

### Code around the JSON

From `callback({"id":1})` and `const x = {"id":1}` you get only the object. Code with several statements is refused. Copy the part from the first bracket to the last one.

### More than one document

`{"id":1}` followed by another object on the next line is a JSON Lines file. Repair one line at a time.

### A Windows path

<pre tabindex="0"><code>{"dir": "C:\data"}</code></pre>

JSON has no `\d`, so the backslash is doubled and the path is right: `C:\\data`. Be careful with `C:\new`. It is valid JSON and contains a line break, so nothing is changed and you have to double that backslash yourself.

When the document is valid again, the [JSON Formatter](/json-formatter) can indent it with tabs, and [JSON Diff](/json-diff) can compare it with an older version.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB`. Copy and Download still give you everything |
| Repaired size | `10 MiB` |
| Changes listed | The first `50`, with the total |

Input above `128 KiB` is repaired in a background thread within `30 s`.

The text is not sent to our servers, and no AI service is involved. The fixes are fixed rules that run in your browser, so the same input gives the same result.
