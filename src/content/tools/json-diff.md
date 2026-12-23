---
headings:
  definition: Why not use a normal text diff?
  steps: How to compare two JSON files
  examples: Comparing two versions
  options: Comparison rules
showExampleSizes: false
definition: |-
  A text diff compares lines. If one JSON file is minified, or a program wrote the keys in another order, nearly every line looks different although the data is the same.

  JSON Diff parses both documents and compares values. For each difference it shows the path, such as $.limits.rps, with the old and the new value. By default, the order of keys does not count and the order of array items does.
steps:
  - Paste or upload the old document on the left and the new one on the right.
  - Choose how numbers are compared, and whether to ignore key order.
  - Select Compare JSON, or press Ctrl+Enter (⌘+Enter on a Mac) in either editor.
  - Read the list, or step through it with Previous diff and Next diff. Show unchanged also lists the fields that match.
examples:
  - title: A deployment setting before and after a release
    input: '{"left":"{\"image\":\"api:4.1\",\"replicas\":2,\"env\":{\"LOG\":\"info\",\"REGION\":\"eu\"}}","right":"{\"env\":{\"REGION\":\"eu\",\"LOG\":\"debug\",\"TRACE\":\"1\"},\"image\":\"api:4.2\",\"replicas\":2}"}'
    note: 'The keys are in a different order on the right, but only the three real differences are listed. replicas and REGION match and count as unchanged.'
  - title: A new item at the start of a list
    input: '{"left":"{\"queue\":[\"build\",\"test\"]}","right":"{\"queue\":[\"lint\",\"build\",\"test\"]}"}'
    note: 'Arrays are compared position by position. One new item at the front moves the others, so they show up as changed as well.'
options:
  - name: 'Numbers: Exact text (default)'
    description: '1.0 and 1 count as different. Use it to see whether a serializer changed the way numbers are written.'
  - name: 'Numbers: Numeric value'
    description: '1.0, 1 and 1e0 count as equal. Long IDs are still compared digit by digit, without rounding.'
  - name: Ignore key order (on by default)
    description: 'Turn it off to have moved keys reported as removed and added. JSON itself gives key order no meaning, but a signature or a snapshot test may depend on it.'
  - name: Auto-compare (off by default)
    description: Compares again shortly after you stop typing. Above 512 KiB for both documents together it waits for the Compare JSON button.
errorReference:
  - code: DIFF_LEFT_INVALID
    description: 'The left document is not valid JSON. Check it in the JSON Validator to see the line and column.'
  - code: DIFF_RIGHT_INVALID
    description: 'The right document is not valid JSON. Check it in the JSON Validator to see the line and column.'
  - code: DIFF_OUTPUT_TRUNCATED
    description: 'Warning (comparison still shown). Output stopped at 25,000 entries to prevent browser slowdown on massive diffs.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (comparison still produced). Duplicate object keys are paired by occurrence order (for example, key vs key (2)) with an explicit warning.'
  - code: INPUT_TOO_COMPLEX
    description: 'One side exceeds the 200,000-node AST cap.'
  - code: INPUT_TOO_DEEP
    description: 'One side exceeds the 1,000-level nesting limit.'
  - code: INPUT_TOO_LARGE
    description: 'Combined inputs exceed the 10 MiB limit and were not compared.'
  - code: INPUT_INVALID_UNICODE
    description: 'One side contains a broken (unpaired) UTF-16 surrogate.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected character or unsupported space outside string quotes.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before completing a value, object, or array.'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing comma between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon between an object key and its value.'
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
  - question: Is a missing field the same as null?
    answer: 'No. If the field is null on one side and missing on the other, it is listed as added or removed. Many APIs treat the two differently, for example "clear this value" and "leave it alone" in a PATCH request.'
  - question: Can it match array items by ID?
    answer: 'No. Item 0 is compared with item 0, item 1 with item 1 and so on. If your lists come back in random order, sort both by the same field before you compare them.'
  - question: Are "5" and 5 the same?
    answer: 'No. One is a string and the other a number, so the field is listed as changed. The number setting does not affect this.'
  - question: Does whitespace or indentation count?
    answer: 'Not outside strings. You can compare a minified file with a formatted one. Spaces inside a string are data and do count.'
  - question: Can I export the result?
    answer: 'There is no download. Select the text in the list to copy it, or run diff on two formatted files if you need a patch file.'
relatedGuideIds:
  - large-numbers-in-json
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Typical uses

- **API versions.** Save the response before and after a release. A removed field or a changed type is what breaks clients.
- **Environments.** Compare the exported configuration of staging and production when something works in only one of them.
- **Failed snapshot tests.** Paste the expected and the received JSON to see the one field that moved.

For plain text, code or JSON with errors, use [Text Diff](/text-diff). It compares lines and accepts anything.

## Reading the paths

`$` is the whole document. `$.env.LOG` is a field, and `$.queue[0]` is the first item of an array. Keys with spaces or hyphens are written as `$["x-id"]`.

If a key occurs twice in one object, the second one is compared separately and appears as `$["port (2)"]`. You also get a warning, because most programs read only one of them.

## Troubleshooting a comparison

**Nearly every array item is marked as changed.** An item was added or removed near the start, and all later positions moved. Compare the lengths first, then look at the first changed item.

**"Left JSON: Expected a complete JSON value."** One side is not valid JSON, and the message says which. It does not show the position, so paste that side into the [JSON Validator](/json-validator) to find it.

**Numbers look equal but are listed.** One side has `10.0` and the other `10`. Switch Numbers to **Numeric value**.

**No differences, although the files are not identical.** The files differ only in spacing, key order or escapes such as `\u00e9` for `é`. The data is the same.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` for both documents together |
| Automatic processing | Up to `512 KiB` for both together |
| Values per document | `200,000` |
| Nesting | `1,000` levels |
| Results | The first `25,000` compared values, with a warning |

Larger comparisons run in a background thread for at most `30 s`.

Both documents are compared in your browser and neither is sent to our servers. That makes it practical for configuration exports, but remove passwords first if you plan to share a screenshot.
