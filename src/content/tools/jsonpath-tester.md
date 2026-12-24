---
headings:
  definition: JSONPath in one minute
  steps: How to test a JSONPath expression
  examples: Expressions and what they find
  options: What the result shows
showExampleSizes: false
definition: |-
  A JSONPath points at values inside a JSON document, a bit like a file path. $ is the whole document, .name goes one level down, [0] takes the first item of a list and .. searches every level.

  It turns up in Kubernetes commands, API tests, log pipelines and workflow tools. Each of them runs the expression silently, so it helps to see here what it matches.
steps:
  - Paste your JSON, or drop a .json file.
  - Type the expression under JSONPath. The start value, $..*, lists everything in the document.
  - Read the matches. The number of them stands above the result.
  - Switch Show to Paths to see where each value sits.
examples:
  - title: Shipments over 25 kg
    input: |-
      $.shipments[?@.weight > 25].id
      {
        "warehouse": "Rotterdam",
        "shipments": [
          { "id": "S-311", "weight": 12.5, "status": "sent" },
          { "id": "S-312", "weight": 48, "status": "waiting" },
          { "id": "S-313", "weight": 30.2, "status": "waiting" }
        ]
      }
    note: 'The first line is the expression. ? starts a filter, and @ is the item being checked.'
  - title: Every price, wherever it is
    input: |-
      $..price
      {
        "ticket": { "price": 18, "extras": [{ "name": "Locker", "price": 4 }] },
        "guide": { "price": 7.5 }
      }
    note: 'Two dots look at all levels. The order follows the document.'
options:
  - name: JSONPath
    description: The expression. It starts with $ and is checked while you type, if automatic processing is on.
  - name: Show
    description: Values, Paths, or both. Paths are written in the standard form, such as $['shipments'][1]['id'], and work as expressions of their own.
errorReference:
  - code: JSONPATH_INVALID
    description: The expression has a mistake. The message gives the position of the character.
  - code: JSONPATH_NO_MATCH
    description: 'Info. The expression is correct but finds nothing in this document.'
  - code: JSONPATH_MATCHES
    description: 'Info. The number of matches.'
  - code: JSONPATH_ANCHOR
    description: 'Info. A pattern contains ^ or $, which have no special meaning in JSONPath patterns.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line, and the lines are read as one list.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A name repeats in one object. The expression finds all of them.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'The JSON has a character that does not belong there.'
  - code: JSON_UNEXPECTED_END
    description: 'The JSON stops too early.'
  - code: JSON_TRAILING_COMMA
    description: 'A comma stands before a closing bracket.'
  - code: JSON_MISSING_COMMA
    description: 'A comma between two items or members is missing.'
  - code: JSON_MISSING_COLON
    description: 'A colon after a name is missing.'
  - code: JSON_EXPECTED_KEY
    description: 'Names need double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'A number is not written as JSON allows.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a wrong character.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A text contains a raw line break or tab.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A text has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'More text follows after the end of the document.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character pair.'
  - code: INPUT_TOO_DEEP
    description: 'The document is nested deeper than 500 levels.'
  - code: INPUT_TOO_LARGE
    description: The JSON is larger than 5 MiB.
  - code: INPUT_TOO_COMPLEX
    description: The document has more than a million values.
  - code: OUTPUT_TOO_LARGE
    description: There are more than 100,000 matches, or the result is larger than 10 MiB.
faq:
  - question: Why does the result always have square brackets?
    answer: 'An expression can match any number of values, so the answer is a list, even if it holds one value or none.'
  - question: How do I get the last item of a list?
    answer: 'Use $.shipments[-1]. The older form with (@.length-1) is not part of the standard and is refused here.'
  - question: Is JSONPath the same as jq?
    answer: 'No. jq is a small programming language that can also change and rebuild data. JSONPath only selects, and expressions for one do not work in the other.'
  - question: Why does my expression work here but not in Kubernetes?
    answer: 'kubectl has its own dialect with braces, as in {.items[*].metadata.name}, and doesn''t know every filter. Many older libraries also differ in details, because the standard only came out in 2024.'
relatedGuideIds: [jsonpath-differences]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Cheat sheet

| Expression | Finds |
| --- | --- |
| `$.warehouse` | One member by name |
| `$['street name']` | A name with spaces or dashes |
| `$.shipments[0]` | The first item, counted from 0 |
| `$.shipments[0:2]` | The first two items |
| `$.shipments[*].id` | The id of every item |
| `$..id` | Every id at any level |
| `$.shipments[?@.status == 'sent']` | Items with that status |
| `$.shipments[?@.weight > 20 && @.weight < 40]` | Both conditions |
| `$.shipments[?@.note]` | Items that have a note |
| `$.shipments[?length(@.id) > 5]` | Compare the length of a text or list |
| `$.shipments[?search(@.id, '31[12]')]` | A pattern anywhere in the text |

## JSONPath troubleshooting

**No matches, but the value is there.** Names are case sensitive. Set the path to `$..*` and Show to Paths, and compare the spelling.

**Numbers in quotes don't match.** `"25"` is text. `[?@.weight == '25']` finds it, and `[?@.weight == 25]` doesn't.

**A single `=` is an error.** Comparisons need two: `==`. Use `&&` and `||`, not `and` and `or`.

**It fails at a dash.** `$.user-id` isn't allowed. Write `$['user-id']`.

To look around a document that you don't know yet, open it in the [JSON Viewer](/json-viewer), which also copies the path of a value. For patterns in `match()` and `search()`, the [Regex Tester](/regex-tester) is close, but JavaScript has more syntax than JSONPath allows.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Matches | `100,000` |

The document is searched by your browser and is not sent to our servers. An expression that runs for more than 5 seconds is stopped. We checked the tool against the official test suite of the standard, and all of its cases pass.
