---
headings:
  definition: When is a tree better than text?
  steps: How to open a JSON file
  examples: How JSON appears in the tree
showExampleSizes: false
definition: |-
  A JSON viewer shows objects and arrays as branches that you can open and close. In a long response you see the top level first and open only the part you need, instead of scrolling through thousands of lines.

  Select a row to see its path, such as $.items[0].price. You can copy that path, or copy everything below the row as JSON.
steps:
  - Upload a .json file or paste JSON into Input JSON.
  - Select View JSON Tree, or press Ctrl+Enter (⌘+Enter on a Mac). The first level opens.
  - Select a row with a triangle to open or close it, or choose Expand level to open one more level everywhere.
  - Type in the filter box to show only matching keys, values and paths.
  - Select a row, then Copy path or Copy value.
examples:
  - title: An order response with two items
    input: '{"service":"shop","items":[{"id":90071992547409931234,"price":89.00,"stock":3},{"id":90071992547409931235,"price":89.00,"stock":0}]}'
    note: 'This is a text version of the tree, with the path of each node in brackets. To read the stock of the second item in code, copy $.items[1].stock. The long IDs and the .00 are shown as written.'
  - title: Keys that need brackets
    input: '{"content-type":"image/png","x y":{"2024":17}}'
    note: 'A key with a hyphen, a space or a digit at the start cannot follow a dot, so its path uses brackets and quotes.'
errorReference:
  - code: INPUT_TOO_COMPLEX
    description: 'Document exceeds the 500,000-node viewer limit.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting depth exceeds the 2,500-level viewer limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit and was not processed.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line. The records are shown as the items of one array.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (tree still built). Repeated member names stay visible in original order and are badged as duplicates.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains a broken (unpaired) UTF-16 surrogate.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or unsupported whitespace outside strings.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before completing a value, }, or ].'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing comma between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon after an object key.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must use double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Invalid RFC 8259 number literal.'
  - code: JSON_INVALID_ESCAPE
    description: 'Invalid backslash escape sequence.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped ASCII control character inside a string.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing quote on a string literal.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON forbids comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra content after the first complete JSON root value.'
faq:
  - question: What is JSONPath?
    answer: 'A short way to point to a value inside a JSON document, standardized as RFC 9535. $ is the whole document, .name goes into a field and [0] takes the first item of an array. Libraries exist for most languages, and kubectl supports a similar syntax.'
  - question: Can I edit values in the tree?
    answer: 'No. The tree is for reading. Change the text in Input JSON and build the tree again.'
  - question: How large a file can I open?
    answer: 'Up to 10 MiB and 500,000 nodes, where each object, array and value counts as one node. The tree draws 500 rows at first and adds more when you ask, so a long list does not freeze the page.'
  - question: Why do two rows have the same path?
    answer: 'The object contains the same key twice, and the second one is marked as a duplicate. JSONPath cannot tell them apart, so a program that uses the path may get either value.'
relatedGuideIds:
  - open-json-file
  - fix-invalid-json
  - large-numbers-in-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Moving around with the keyboard

Select any row, then use these keys:

| Key | Action |
| --- | --- |
| `↓` and `↑` | Next or previous visible row |
| `→` | Open the branch |
| `←` | Close the branch, or go to its parent |
| `Home` and `End` | First or last visible row |

## Finding something in an unfamiliar API

Start with the filter and type a value you can see in the application, such as an order number. The tree keeps the matching rows and the branches above them, so you learn which field holds the value. Copy its path into your code or test.

To find what changed between two responses, use [JSON Diff](/json-diff). To get the whole document as indented text, use the [JSON Formatter](/json-formatter).

## Troubleshooting the tree view

**A key seems to be missing.** Only the first level is open at the start, and long lists stop after 500 rows. Filter by part of the key, or select **Load 500 more** at the end of the list.

**The copied value has no line breaks.** **Copy value** returns compact JSON for objects and arrays. A string is copied with its quotes, because that is its JSON form.

**A string contains more JSON.** Some APIs put JSON inside a string, as in `"{\"id\":1}"`. The viewer shows it as text. Copy the value, decode it with [JSON Unescape](/json-unescape) and open the result here.

**A string starts with `iVBORw0KGgo` or `/9j/`.** It is a PNG or JPEG picture stored as Base64. Copy the value and paste it into [Base64 to Image](/base64-to-image).

**The tree starts with an array that is not in the file.** The file has one JSON value per line (JSON Lines). The records are shown as the items of one array.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Nodes | `500,000` |
| Nesting | `2,500` levels |

Files above `128 KiB` are parsed in a background thread that stops after `30 s`.

Opening a file here means that your browser reads it from your disk. It is not uploaded to our servers. **Reset session** clears the text, the tree and the filter.
