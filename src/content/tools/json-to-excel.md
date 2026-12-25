---
headings:
  definition: 'Handing data to people who use Excel'
  steps: 'Convert JSON to Excel'
  examples: 'A staff list'
  options: 'Columns and dates'
showExampleSizes: false
definition: |-
  An API gives you JSON and a colleague wants a spreadsheet. This makes a real .xlsx file with one row for each entry and one column for each field.

  Text stays text, so an ID like 00712 keeps its zeros.
steps:
  - 'Paste a JSON list or drop the file.'
  - 'Check the preview.'
  - 'Download the .xlsx file.'
examples:
  - title: 'Two people with addresses'
    input: '[{"id":"00712","name":"Ada","address":{"city":"Leeds"},"joined":"2025-11-03"},{"id":"00713","name":"Lin","address":{"city":"Oslo"},"joined":"2025-12-01"}]'
    note: 'address.city gets its own column and joined becomes a date that sorts correctly.'
options:
  - name: 'Nested objects'
    description: 'Own columns such as address.city, or the JSON in one cell.'
  - name: 'Sheet name'
    description: 'The name of the tab.'
  - name: 'Dates'
    description: 'Turns texts such as 2025-11-03 into Excel dates.'
errorReference:
  - code: JSON_LINES
    description: 'Notice. There is one JSON value per line, and the lines are read as one list.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A name repeats in one object. The last value counts.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'A character stands where JSON doesn''t allow it.'
  - code: JSON_UNEXPECTED_END
    description: 'The JSON stops too early, often because the paste was cut off.'
  - code: JSON_TRAILING_COMMA
    description: 'A comma stands before a closing bracket.'
  - code: JSON_MISSING_COMMA
    description: 'A comma between two items is missing.'
  - code: JSON_MISSING_COLON
    description: 'A colon after a name is missing.'
  - code: JSON_EXPECTED_KEY
    description: 'Names need double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'A number is not written as JSON allows, such as 007 or .5.'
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
  - code: CSV_UNSUPPORTED_SHAPE
    description: 'The document is not a list of objects or a single object.'
  - code: XLSX_TOO_MANY_ROWS
    description: 'The data has more rows or columns than a sheet holds.'
  - code: XLSX_CELL_TOO_LONG
    description: 'A text is longer than a cell allows.'
  - code: XLSX_KEPT_AS_TEXT
    description: 'Info. Some values stayed text to keep them exact.'
  - code: XLSX_SHEET_NAME_CHANGED
    description: 'Info. The sheet name was adjusted to the rules of Excel.'
  - code: INPUT_TOO_LARGE
    description: 'The input is too large.'
  - code: INPUT_TOO_DEEP
    description: 'The document has too many levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'The document has too many values.'
  - code: OUTPUT_TOO_LARGE
    description: 'The workbook would be too large.'
faq:
  - question: 'Do numbers stay numbers?'
    answer: 'Yes. A JSON number is written as a number and a JSON string as text.'
  - question: 'What happens to lists inside an entry?'
    answer: 'They are written as JSON text in one cell.'
  - question: 'Does it open in Google Sheets?'
    answer: 'The file is a standard .xlsx, which Sheets and LibreOffice open too.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Shaping the input

The top level should be a list of objects. If your data sits inside another key, such as {"results": [...]}, copy the list on its own. The [JSONPath Tester](/jsonpath-tester) can pull it out.

## Workbook troubleshooting

**Columns are missing values.** Entries with different keys leave empty cells where a key does not exist.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The workbook is built in your browser and the data is not sent to our servers.
