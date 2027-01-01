---
headings:
  definition: Why not use a normal text diff?
  steps: How to compare two JSON files
  examples: Comparing two versions
  options: Comparison rules
showExampleSizes: false
definition: |-
  A text diff compares lines. If one JSON file is minified, or a program wrote the keys in another order, nearly every line looks different although the data is the same.

  JSON Diff parses both documents and compares values. It shows both documents formatted, with matching fields side by side and every difference marked. A list view gives the path of each one, such as $.limits.rps. By default, the order of keys does not count and the order of list items does.
steps:
  - Paste or upload the old document on the left and the new one on the right.
  - Choose how numbers and lists are compared, and which fields to ignore.
  - Select Compare JSON, or press Ctrl+Enter (⌘+Enter on a Mac) in either editor.
  - Read the marked lines, or step through them with the arrow buttons. Turn off a kind of difference to ignore it, or turn off Show unchanged to hide the lines that match.
  - Switch to List for the paths. Select an entry to open its line. Edit brings the two editors back.
  - Copy or download the result as a report or as a JSON Patch.
examples:
  - title: A deployment setting before and after a release
    input: '{"left":"{\"image\":\"api:4.1\",\"replicas\":2,\"env\":{\"LOG\":\"info\",\"REGION\":\"eu\"}}","right":"{\"env\":{\"REGION\":\"eu\",\"LOG\":\"debug\",\"TRACE\":\"1\"},\"image\":\"api:4.2\",\"replicas\":2}"}'
    note: 'The keys are in a different order on the right, but only the three real differences are listed. replicas and REGION match and count as unchanged.'
  - title: A new item at the start of a list
    input: '{"left":"{\"queue\":[\"build\",\"test\"]}","right":"{\"queue\":[\"lint\",\"build\",\"test\"]}"}'
    note: 'By default, lists are compared position by position. One new item at the front moves the others, so they are marked as changed as well. With Lists set to In any order, only lint is reported.'
options:
  - name: 'Numbers: Exact text (default)'
    description: '1.0 and 1 count as different. Use it to see whether a serializer changed the way numbers are written.'
  - name: 'Numbers: Numeric value'
    description: '1.0, 1 and 1e0 count as equal. Long IDs are still compared digit by digit, without rounding.'
  - name: 'Lists: By position (default)'
    description: 'The first item is compared with the first item, the second with the second and so on.'
  - name: 'Lists: By a field'
    description: 'Items with the same value in the Match field, for example the same id, are compared with each other wherever they are. Items without that field are compared by position.'
  - name: 'Lists: In any order'
    description: 'Equal items count as the same, wherever they are. Of the rest, objects and lists are compared in the order in which they are left over.'
  - name: Ignore fields
    description: 'Names or paths, separated by commas. updatedAt leaves out every field with that name. $.meta.id leaves out one field, and $.users[*].token that field in every item. Ignored fields stay visible in gray.'
  - name: Ignore key order (on by default)
    description: 'Turn it off to have moved keys reported as removed and added. JSON itself gives key order no meaning, but a signature or a snapshot test may depend on it.'
  - name: Compare as you type (off by default)
    description: Compares again shortly after you stop typing, and keeps the editors above the result. Above 2 MB for both documents together it waits for the Compare JSON button.
  - name: Swap sides
    description: Puts the left document on the right and the right one on the left.
errorReference:
  - code: DIFF_LEFT_INVALID
    description: 'The left document is not valid JSON. The message gives the line and column.'
  - code: DIFF_RIGHT_INVALID
    description: 'The right document is not valid JSON. The message gives the line and column.'
  - code: DIFF_OUTPUT_TRUNCATED
    description: 'Warning. There are more than 25,000 differences. All are counted and marked in the documents, but the list and the arrow buttons cover only the first 25,000.'
  - code: PATCH_REPEATED_NAME
    description: 'Only for JSON Patch. An object uses the same name twice, and a patch cannot say which of the two it means.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A key repeats in one object. The first is compared with the first, the second with the second, and so on. The second is shown as key (2).'
  - code: INPUT_TOO_COMPLEX
    description: 'One side has more than 1,000,000 values.'
  - code: INPUT_TOO_DEEP
    description: 'One side is nested more than 1,000 levels deep.'
  - code: INPUT_TOO_LARGE
    description: 'The two texts together are larger than 25 MB, so they were not compared.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is a character where a value should start, or a special space from a word processor.'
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
  - question: Is a missing field the same as null?
    answer: 'No. If the field is null on one side and missing on the other, it is listed as added or removed. Many APIs treat the two differently, for example "clear this value" and "leave it alone" in a PATCH request.'
  - question: Can it match array items by ID?
    answer: 'Yes. Set Lists to By a field and enter the name of the field, such as id. If the items have no such field, use In any order.'
  - question: Are "5" and 5 the same?
    answer: 'No. One is a string and the other a number, so the field is listed as changed. The number setting does not affect this.'
  - question: Does whitespace or indentation count?
    answer: 'Not outside strings. You can compare a minified file with a formatted one. Spaces inside a string are data and do count.'
  - question: Why does the right side look different from what I pasted?
    answer: 'Both documents are formatted for the comparison. The right one is also shown in the key order of the left one, and in its list order if you match lists by a field or in any order, so that matching values sit next to each other. To keep the key order, turn off Ignore key order. The text in the editor stays as you pasted it.'
  - question: Can I export the result?
    answer: 'Yes, as a text report with one line per difference, or as a JSON Patch (RFC 6902) with the steps that turn the left document into the right one. The patch includes the order of lists, even with In any order, and leaves ignored fields alone.'
relatedGuideIds:
  - large-numbers-in-json
  - fix-invalid-json
  - json-formatters-compared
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

## Reading the result

| Sign | Filter | Meaning |
| --- | --- | --- |
| `−` | only in left | The field is missing on the right. A striped gap marks its place there. |
| `+` | only in right | The field is missing on the left. |
| `T` | type changed | For example a number that became a string. |
| `~` | value changed | Same type, other value. The part that changed is marked more strongly. |

On a phone both documents share one column, with the old line above the new one.

## Reading the paths

`$` is the whole document. Positions in a list are those of the left document, or of the right one for items that are only there. `$.env.LOG` is a field, and `$.queue[0]` is the first item of an array. Keys with spaces or hyphens are written as `$["x-id"]`.

If a key occurs twice in one object, the second one is compared separately and appears as `$["port (2)"]`. You also get a warning, because most programs read only one of them.

## Comparing two JSON files from the command line

In a Bash shell with jq:

<pre tabindex="0"><code>diff <(jq -S . old.json) <(jq -S . new.json)</code></pre>

`jq -S` sorts the keys, so a different key order is not reported. The result is still a line by line comparison: one item added near the start of a list shows as many changed lines.

## Troubleshooting a comparison

**Nearly every array item is marked as changed.** An item was added or removed near the start, and all later positions moved. Set **Lists** to **By a field** or **In any order**.

**"The text ends before the JSON is complete."** One side ends too early, often because the copy was cut off. The title of the message names the side, line and column, and a button takes you there. For common mistakes such as trailing commas, try [JSON Repair](/json-repair).

**Numbers look equal but are listed.** One side has `10.0` and the other `10`. Switch Numbers to **Numeric value**.

**No differences, although the files are not identical.** The files differ only in spacing, key order or escapes such as `\u00e9` for `é`. The data is the same.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `25 MB` for both documents together |
| Updates as you type | Up to `2 MB` for both together |
| Values per document | `1,000,000` |
| Nesting | `1,000` levels |
| List of differences | The first `25,000`, with a warning. The counts are complete |

Larger comparisons run in a background thread for at most `2 min`.

Both documents are compared in your browser and neither is sent to our servers. That makes it practical for configuration exports, but remove passwords first if you plan to share a screenshot.
