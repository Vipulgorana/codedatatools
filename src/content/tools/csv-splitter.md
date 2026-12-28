---
headings:
  definition: "Smaller files, same rows"
  steps: "How to split a CSV file"
  examples: "Two rows per file"
showExampleSizes: false
definition: "Some programs refuse a CSV with too many rows. This page cuts the file between records, never inside a quoted field, and repeats the header in every part.\n\nThe cells are copied as they are, so nothing is reformatted."
steps:
  - "Paste the CSV, or drop a .csv file."
  - "Set the rows per file."
  - "Leave Header row on if the first line names the columns."
  - "Download the ZIP with all parts."
examples:
  - title: "Orders, two per file"
    input: "id,note\n1,first\n2,\"two\nlines\"\n3,third"
    note: "The note with a line break stays in one piece."
    settings:
      rows: "2"
options:
  - name: "Rows per file"
    description: "Without the header row."
  - name: "Header row"
    description: "Puts the first row at the top of every file."
errorReference:
  - code: CSV_NO_RECORDS
    description: "There are no rows to split."
  - code: CSV_UNTERMINATED_QUOTE
    description: "A quoted field is never closed."
  - code: CSV_TEXT_AFTER_QUOTE
    description: "Text follows a closing quote."
  - code: SPLIT_BAD_SIZE
    description: "The number of rows must be 1 or more."
  - code: SPLIT_TOO_MANY_PARTS
    description: "That would make more than 1,000 files."
  - code: INPUT_INVALID_UNICODE
    description: "The text contains half of a character pair."
  - code: INPUT_TOO_LARGE
    description: "The file is larger than 20 MiB."
faq:
  - question: "Are the values changed?"
    answer: "No. Each row is copied byte for byte, with the line endings of your file."
  - question: "How many files can it make?"
    answer: "Up to 1,000."
  - question: "Does the CSV leave my computer?"
    answer: "No. It is split in your browser."
relatedGuideIds: [zip-not-smaller, csv-too-large-for-excel]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## CSV splitting troubleshooting

A sheet in Excel holds 1,048,576 rows. To stay under that, split with a number below it.

For a workbook, use [Excel Splitter](/excel-splitter).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |

Everything happens in your browser. Nothing you paste or drop is sent to our servers.
