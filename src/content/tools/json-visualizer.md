---
headings:
  definition: JSON as boxes and lines
  steps: How to draw JSON
  examples: Two JSON diagrams
  options: Settings of the drawing
showExampleSizes: false
definition: |-
  Each object and each list becomes a box, each value a row in it, and a line leads from a row to the box it holds. You see at a glance how deep a document goes and what belongs together, which is hard to tell from brackets.

  It is made for getting to know an API answer or a configuration file, and for showing the structure to someone else. For reading or searching a large file row by row, the JSON Viewer is the better tool.
steps:
  - Paste JSON, YAML, XML or CSV, or upload a file.
  - Type in the box on the diagram to mark names and values.
  - Select a row with a plus or minus sign to open or close its box.
  - Drag the diagram or scroll to move around, and use Larger, Smaller and Fit.
  - Point at a value to see its path. Then press Save picture for a PNG or SVG file.
examples:
  - title: An order from a shop
    input: |
      {
        "order": "2025-0419",
        "paid": true,
        "customer": { "name": "Ines Duarte", "city": "Porto" },
        "items": [
          { "sku": "TEA-01", "qty": 2, "price": 6.5 },
          { "sku": "CUP-07", "qty": 1, "price": 12 }
        ],
        "coupon": null
      }
    note: Text is green, numbers are orange, and true or false is violet. The items hang on the list, each with its position.
  - title: A workflow file as JSON
    input: |
      {
        "name": "deploy",
        "on": { "push": { "branches": ["main"] } },
        "jobs": {
          "test": { "runs-on": "ubuntu-latest", "steps": ["checkout", "install", "test"] },
          "release": { "needs": "test", "environment": "production" }
        }
      }
    note: The short names in "on" and "push" are three boxes in a row, which shows how deep a single setting can sit.
options:
  - name: Find
    description: Marks every row whose name or value holds the text, and opens all levels so that nothing is hidden.
  - name: Input
    description: Auto-detect tells JSON, YAML, XML and CSV apart. Choose a format if it guesses wrong.
  - name: Open levels
    description: How many levels of boxes are open at the start. Boxes you opened or closed yourself stay that way.
  - name: Rows per box
    description: Long lists show their first rows only. 25 is the default.
  - name: Background
    description: White, transparent or dark. The colors of the text change with it.
errorReference:
  - code: INPUT_TOO_COMPLEX
    description: The document has more than 500,000 values.
  - code: INPUT_TOO_DEEP
    description: The input is nested more than 2,500 levels deep.
  - code: INPUT_TOO_LARGE
    description: The input is larger than 5 MiB.
  - code: JSON_LINES
    description: Notice. The input has one JSON value per line. The lines are drawn as the items of one list.
  - code: JSON_DUPLICATE_KEY
    description: Warning. A key repeats in one object. Both entries are drawn.
  - code: INPUT_INVALID_UNICODE
    description: The text contains half of a character, often because it was cut in the middle of an emoji.
  - code: JSON_UNEXPECTED_CHARACTER
    description: There is a character where a value should start, or a special space outside a string.
  - code: JSON_UNEXPECTED_END
    description: The text ends before the JSON is complete.
  - code: JSON_TRAILING_COMMA
    description: There is a comma right before } or ].
  - code: JSON_MISSING_COMMA
    description: A comma is missing between two items or entries.
  - code: JSON_MISSING_COLON
    description: A colon is missing between a key and its value.
  - code: JSON_EXPECTED_KEY
    description: A key has no double quotes around it.
  - code: JSON_INVALID_NUMBER
    description: This is not a valid JSON number.
  - code: JSON_INVALID_ESCAPE
    description: A backslash is followed by a character that JSON does not allow there.
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: A string contains a real line break or tab. Write \n or \t instead.
  - code: JSON_UNTERMINATED_STRING
    description: A string has no closing quote.
  - code: JSON_COMMENT_NOT_ALLOWED
    description: JSON has no comments. Remove them.
  - code: JSON_TRAILING_CONTENT
    description: There is more text after the end of the JSON value.
  - code: GRAPH_READ_AS
    description: Info. The input was read as YAML, XML or CSV.
  - code: GRAPH_FOUND
    description: Info. How many rows the search marked.
  - code: GRAPH_BOXES_CLOSED
    description: Info. The document has more than 400 objects and lists, so the deepest ones stay closed.
  - code: GRAPH_ROWS_HIDDEN
    description: Info. A list or object has more rows than its box shows.
faq:
  - question: Can I edit the JSON in the diagram?
    answer: No. Change the text in the JSON field, and the diagram follows.
  - question: Why are some boxes closed although I chose All?
    answer: The picture holds up to 400 boxes. The levels near the top come first, and the rest stays closed. Close a branch you don't need, and the next boxes open.
  - question: Can I draw YAML or XML?
    answer: Yes. Paste it as it is. It is turned into the same boxes, and a note says which format was read.
  - question: Which format is best for documentation?
    answer: SVG. It stays sharp at any size, and people can search and copy the text in most viewers.
relatedGuideIds: [open-json-file]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Reading the path of a value

When you point at a row, its path appears, such as `$.items[1].sku`. `$` is the whole document, a dot goes into a field, and a number in brackets is a position that starts at 0. You can use the path in code, or try it on the same JSON in the [JSONPath Tester](/jsonpath-tester).

With the keyboard, move through the rows that have boxes with `Tab`, and open or close one with `Enter`.

## Diagram troubleshooting

**The diagram is a wall of small boxes.** Set Open levels to 1 or 2 and open only the branch you are interested in.

**A list of 100 records looks the same a hundred times.** Lower Rows per box to 10, or cut the sample to two or three records before you share the picture.

**The PNG is blurry.** A very wide diagram has to be made smaller to fit into the 8,192 pixels a PNG can have here. Use the SVG, or close some boxes.

**Nothing is drawn.** The JSON has an error, and the message shows its line. [JSON Repair](/json-repair) can fix the usual ones, such as a trailing comma.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Boxes in the diagram | `400` |

The JSON is read and drawn in this browser tab. It is not uploaded, so an answer with customer data can be opened here, but look at the picture before you share it.
