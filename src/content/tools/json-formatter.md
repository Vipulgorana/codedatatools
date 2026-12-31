---
headings:
  definition: 'New spacing, same data'
  steps: How to format JSON
  examples: From one line to readable JSON
  options: Indentation and key order
showExampleSizes: false
definition: |-
  A JSON formatter adds line breaks and indentation, so you can see which values belong together. People also call it a JSON beautifier or pretty printer.

  Only the spacing changes, unless you choose to sort the keys. The tool does not round long numbers or turn 1.00 into 1, which happens when you print JSON through JSON.parse and JSON.stringify in a browser console.
steps:
  - Paste the JSON into Input JSON, or upload a .json file.
  - Choose 2 spaces, 4 spaces or Tab. On a phone this is under Settings.
  - The indented JSON appears on the right.
  - Copy the result, or download it. An uploaded user.json is saved as user.formatted.json.
examples:
  - title: Read an API error response
    input: '{"service":"billing","error":{"status":422,"title":"Validation failed","fields":[{"name":"email","reason":"already registered"},{"name":"age","reason":"must be a number"}]},"tags":[],"requestId":"9f2c"}'
    note: 'On one line it is easy to miss that two fields failed. Indented, the fields array clearly belongs to error, and requestId sits next to it. The empty tags array stays on one line.'
  - title: Empty objects and arrays stay short
    input: '{"filters":{},"results":[],"page":1,"next":null}'
    note: 'Empty containers stay on one line, so a response without results is still quick to scan.'
  - title: Numbers that JavaScript would change
    input: '{"tweetId":1846987139428634858,"price":12.50,"offset":-0}'
    note: 'JSON.parse would return 1846987139428635000, 12.5 and -0, and JSON.stringify would then print the last one as 0. The formatter copies the digits from the input.'
options:
  - name: 2 spaces (default)
    description: The most common choice in JavaScript projects, and narrow enough for deeply nested data.
  - name: 4 spaces
    description: Easier to follow in short files, and the default of many Python tools.
  - name: Tab
    description: One character for each level, so readers can set the width in their editor. It also gives the smallest file of the three.
  - name: Sort keys
    description: Off by default. Puts the keys of every object in alphabetical order, capital letters first. Lists keep their order, because it can carry meaning.
errorReference:
  - code: JSON_TRAILING_COMMA
    description: 'There is a comma right before } or ]. Delete it, or use Remove trailing comma in the error message. You can undo that.'
  - code: JSON_MISSING_COMMA
    description: 'A comma is missing between two entries, or something else follows a value.'
  - code: JSON_MISSING_COLON
    description: 'A colon is missing between a key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'A key has single quotes or none. JSON needs double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'The number is written in a way JSON does not know. Write 1 instead of +1 or 01, and 0.5 instead of .5. Hex numbers, NaN and Infinity need another form, such as a string.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by the wrong character. Allowed are \", \\, \/, \b, \f, \n, \r, \t and \uXXXX. A plain backslash is written \\.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A string contains a real line break, tab or other control character. Write it as \n, \t or \u00XX.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: JSON_UNEXPECTED_END
    description: 'The text ends before the JSON is complete.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments. Remove them first.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is a character where a value should start, or a special space from a word processor.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more than one JSON value. Files with one value per line (JSON Lines, NDJSON) are accepted.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line. Each record is formatted on its own. The result is easier to read, but is no longer JSON Lines.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. Two entries in the same object have the same key. Both stay where they are.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. The message names the first wrong byte. Save the file as UTF-8 and upload it again.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 50 MB. Split it into smaller files first.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'With Sort keys on, a document can have at most 2,000,000 values.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 200 MB. Tabs need less room than spaces, or you can split the file first.'
faq:
  - question: Is formatting the same as validating?
    answer: 'Formatting includes a syntax check, because broken JSON cannot be indented reliably. If you only want to know whether a document is valid, the JSON Validator also counts the objects, keys and values in it.'
  - question: Why does JavaScript show a different number than this tool?
    answer: 'JavaScript stores numbers as 64-bit floating point, which is exact only up to 9007199254740991. Longer IDs are rounded when they are parsed. This tool never turns the digits into a number, so it shows what the server sent.'
  - question: Can it sort the keys alphabetically?
    answer: 'Yes. Turn on Sort keys. It sorts every object, also nested ones, and leaves lists as they are. To compare two documents whose keys are in a different order you do not need to sort: JSON Diff ignores key order by default.'
  - question: Can it format JSON that has an error?
    answer: 'No. It stops at the first error and shows the line and column. It can remove a trailing comma for you after you confirm. For comments, single quotes or Python values, try JSON Repair.'
  - question: Does it keep short arrays on one line?
    answer: 'No. Every item of a filled array gets its own line, which makes long lists of coordinates or numbers tall. Only empty arrays and objects stay on one line.'
relatedGuideIds:
  - open-json-file
  - fix-invalid-json
  - large-numbers-in-json
  - json-minification
  - json-vs-yaml
  - curl-mistakes
  - json-formatters-compared
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Reading a large response

Formatting is the quickest way to answer a specific question about a payload: is this field inside the right object, is that value a string or a number, did the list come back empty?

For a document with thousands of lines, indentation alone does not help much. The JSON Viewer, listed below, shows the same data as a tree that you can fold and filter, and it copies the path to a value.

Before you commit a formatted file, check which indentation the project uses. Changing it rewrites almost every line in the diff.

## What formatting does not change

- **Order.** Numeric keys such as `"10"` and `"2"` are not moved to the front, as JavaScript objects do.
- **Escapes.** `\/` and `\u00e9` stay in that form.
- **Repeated keys.** Both entries stay and you get a warning, because most programs will use only one of them.
- **Text inside strings.** A line break written as `\n` is not turned into a real one, so a long log message or an embedded JSON string stays on one line. Use [JSON Unescape](/json-unescape) to read it.

Outside strings, all spacing is replaced. If you format the result again with the same setting, nothing changes.

## Formatting JSON from the command line

`jq . file.json` and `python3 -m json.tool file.json` both indent a file. Given `{"price":12.50,"big":1e400}`, jq 1.7 keeps `12.50`, while Python writes `12.5` and turns the large number into `Infinity`, which is not valid JSON. If a key is used twice, both commands keep only the last value without a warning.

## Troubleshooting: JSON that cannot be formatted

**"Expected a comma or a closing bracket."** A comma is missing, or a string ended early at an unescaped quote. The position is where the parser noticed, which is often just after the mistake:

<pre tabindex="0"><code>{"size": "5" wide"}</code></pre>

Here the string ends after `5`. Write the inner quote as `\"`:

<pre tabindex="0"><code>{"size": "5\" wide"}</code></pre>

**"Expected a value." at the first character.** The response is probably not JSON. An HTML error page starts with `<`, and some APIs put `)]}'` in front of the data to stop other sites from reading it. Look at the start of the raw response.

**"Expected a key in double quotes."** The keys have single quotes or none, which is normal in JavaScript source and invalid in JSON.

**The output limit is reached.** Indentation can make deeply nested data several times larger. Choose Tab, or format one part of the document.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `50 MB` |
| Updates as you type | Up to `5 MB` |
| Formatted size | `200 MB` |
| Nesting | `2,500` levels |

Above `128 KiB`, formatting moves to a background thread with a **Cancel** button and a limit of `2 min`.

Responses often contain tokens or personal data. The text is formatted in your browser, is not sent to our servers and is gone when you close the page, but it stays in your clipboard after you copy it.
