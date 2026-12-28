---
headings:
  definition: "By sheet or by row count"
  steps: "How to split an Excel file"
  examples: "Cells split by rows"
showExampleSizes: false
definition: "Send one sheet to each team, or cut a long list into files that another program accepts. Each part is its own .xlsx file inside one ZIP.\n\nThe values are written into new workbooks. Colors, formulas, charts and column widths are not carried over."
steps:
  - "Drop an .xlsx file, or paste cells copied from a spreadsheet."
  - "Choose one file per sheet, or every set number of rows."
  - "Set the rows per file if you split by rows."
  - "Download the ZIP."
examples:
  - title: "A list, two rows per file"
    input: "Name\tSeat\nAsha\t01\nBen\t02\nCarla\t03"
    note: "Every part starts with the header row."
    settings:
      rows: "2"
options:
  - name: "Split"
    description: "One file per sheet, or every set number of rows."
  - name: "Sheet"
    description: "Only for splitting by rows. Empty takes the first one."
  - name: "Rows per file"
    description: "Only for splitting by rows."
errorReference:
  - code: XLSX_OTHER_SHEETS
    description: "Info. The workbook has more sheets than the one split by rows."
  - code: CSV_UNTERMINATED_QUOTE
    description: "Pasted cells contain a quote that is never closed."
  - code: CSV_TEXT_AFTER_QUOTE
    description: "In pasted cells, text follows a closing quote."
  - code: INPUT_INVALID_UNICODE
    description: "Pasted text contains half of a character pair."
  - code: OUTPUT_TOO_LARGE
    description: "The unpacked sheet is too large for the browser."
  - code: XLSX_NOT_A_WORKBOOK
    description: "The file is not an .xlsx workbook."
  - code: XLSX_OLD_FORMAT
    description: "An old .xls file, or a workbook with a password."
  - code: XLSX_DAMAGED
    description: "A part of the workbook is missing or cannot be unpacked."
  - code: XLSX_SHEET_NOT_FOUND
    description: "No sheet has that name."
  - code: XLSX_NO_CELLS
    description: "There are no filled cells."
  - code: SPLIT_NEEDS_FILE
    description: "Splitting by sheet needs an .xlsx file."
  - code: SPLIT_ONE_SHEET
    description: "The workbook has a single sheet. Split by rows instead."
  - code: SPLIT_BAD_SIZE
    description: "The number of rows must be 1 or more."
  - code: SPLIT_TOO_MANY_PARTS
    description: "That would make more than 1,000 files."
  - code: INPUT_TOO_LARGE
    description: "The file is larger than 10 MiB."
faq:
  - question: "Is the formatting kept?"
    answer: "No. The new files hold the values only."
  - question: "Do formulas survive the split?"
    answer: "You get the result saved with the file."
  - question: "Is my workbook uploaded to split it?"
    answer: "No. The page opens it and writes the parts in your browser."
relatedGuideIds: [csv-too-large-for-excel]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Excel splitting troubleshooting

A big sheet needs much memory on a phone. If the page stops, split it on a computer, or save it as CSV and use [CSV Splitter](/csv-splitter).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |

Everything happens in your browser. Nothing you paste or drop is sent to our servers.
