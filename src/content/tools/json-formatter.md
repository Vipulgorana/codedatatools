---
headings:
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
  - Select Format JSON, or press Ctrl+Enter (⌘+Enter on a Mac).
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
    description: 'Comma immediately before } or ]. Remove the trailing comma manually or use the undoable Remove trailing comma action in the error banner.'
  - code: JSON_MISSING_COMMA
    description: 'Missing , between array items or object entries, or unexpected text after a value.'
  - code: JSON_MISSING_COLON
    description: 'Missing : between an object key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must be double-quoted strings ("key"). Replace unquoted or single-quoted keys with double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Number breaks RFC 8259 rules. Remove leading + (use 1 instead of +1) or extra leading zeros (01), add 0 before bare decimals (0.5), convert hex values to decimal or strings, and replace NaN or Infinity.'
  - code: JSON_INVALID_ESCAPE
    description: 'Unsupported backslash sequence in a string. Escape backslashes as \\ and limit escapes to \", \\, \/, \b, \f, \n, \r, \t or \uXXXX.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped control character (U+0000–U+001F) inside a string. Encode newlines, tabs, and control characters with \n, \t, or \u00XX.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing " before the end of input.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before finishing a root value, }, or ].'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON does not allow // or /* ... */ comments. Remove comments before formatting.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected character or unsupported space character (such as NBSP U+00A0 or U+2028) outside string quotes.'
  - code: JSON_TRAILING_CONTENT
    description: 'More than one top-level JSON value supplied. Files with one value per line (JSON Lines, NDJSON) are accepted.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line. Each record is formatted on its own. The result is easier to read, but is no longer JSON Lines.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (output still produced). Two entries in the same object decode to the same key name; both stay in their original order.'
  - code: INPUT_INVALID_UNICODE
    description: 'Pasted text contains a broken (unpaired) UTF-16 character. Replace it with valid Unicode text or a \uXXXX escape.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes (exact byte offset reported). Convert the file to valid UTF-8 before uploading.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 10 MiB input limit. Split large documents externally before loading.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting depth exceeds the application-enforced 2,500-level formatter limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'With Sort keys on, a document can have at most 2,000,000 values.'
  - code: OUTPUT_TOO_LARGE
    description: 'Formatted output would exceed the application-enforced 20 MiB output limit due to added indentation. Switch to Tab indentation or split the file externally.'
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

## Troubleshooting: JSON that cannot be formatted

**"Expected a comma or the closing delimiter."** A comma is missing, or a string ended early at an unescaped quote. The position is where the parser noticed, which is often just after the mistake:

<pre tabindex="0"><code>{"size": "5" wide"}</code></pre>

Here the string ends after `5`. Write the inner quote as `\"`:

<pre tabindex="0"><code>{"size": "5\" wide"}</code></pre>

**"Expected a JSON value." at the first character.** The response is probably not JSON. An HTML error page starts with `<`, and some APIs put `)]}'` in front of the data to stop other sites from reading it. Look at the start of the raw response.

**"Expected a double-quoted member name."** The keys have single quotes or none, which is normal in JavaScript source and invalid in JSON.

**The output limit is reached.** Indentation can make deeply nested data several times larger. Choose Tab, or format one part of the document.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB`. Copy and Download still give you everything |
| Formatted size | `20 MiB` |
| Nesting | `2,500` levels |

Above `128 KiB`, formatting moves to a background thread with a **Cancel** button and a limit of `30 s`. Above one million characters, syntax colors and undo are off.

Responses often contain tokens or personal data. The text is formatted in your browser, is not sent to our servers and is gone when you close the page, but it stays in your clipboard after you copy it.
