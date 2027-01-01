---
headings:
  definition: "The header row names the elements"
  steps: "How to convert Excel to XML"
  examples: "Cells from a spreadsheet"
showExampleSizes: false
definition: "Each row of the sheet becomes one element, and each column a child element named after its header.\n\nHeaders that are not valid XML names are adjusted: spaces become underscores and a leading digit gets an underscore in front."
steps:
  - "Drop an .xlsx file, or paste cells copied from Excel or Google Sheets."
  - "Pick the sheet if it is not the first one."
  - "Name the outer element and the row element."
  - "Copy or download the XML."
examples:
  - title: "Two people"
    input: "Name\tTown\tPlan 2027\nAsha\tPune\tPro\nBen\tLeeds\t"
    note: "Plan 2027 becomes Plan_2027, and an empty cell gives an empty element."
options:
  - name: "Sheet"
    description: "Name or number of the sheet. Empty takes the first visible one."
  - name: "Outer element"
    description: "The element around all rows."
  - name: "Row element"
    description: "The element for one row."
errorReference:
  - code: CSV_UNTERMINATED_QUOTE
    description: "Pasted cells contain a quote that is never closed."
  - code: CSV_TEXT_AFTER_QUOTE
    description: "In pasted cells, text follows a closing quote."
  - code: INPUT_INVALID_UNICODE
    description: "Pasted text contains half of a character pair."
  - code: XLSX_NOT_A_WORKBOOK
    description: "The file is not an .xlsx workbook."
  - code: XLSX_OLD_FORMAT
    description: "An old .xls file, or a workbook with a password."
  - code: XLSX_DAMAGED
    description: "A part of the workbook is missing or cannot be unpacked."
  - code: XLSX_SHEET_NOT_FOUND
    description: "No sheet has that name."
  - code: XLSX_OTHER_SHEETS
    description: "Info. The workbook has more sheets."
  - code: XLSX_NO_CELLS
    description: "There are no filled cells."
  - code: INPUT_TOO_LARGE
    description: "The file is larger than 25 MB."
  - code: OUTPUT_TOO_LARGE
    description: "The sheet is too large for the browser."
faq:
  - question: "Are formulas kept?"
    answer: "No. You get the value saved with the file."
  - question: "Can it follow my XML schema?"
    answer: "No. It writes one element per column. Rename the elements to match what you need."
  - question: "Is the spreadsheet sent anywhere?"
    answer: "No. It is read in your browser."
relatedGuideIds: [fix-xml-errors]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Excel to XML troubleshooting

**Two columns had the same header.** The second element gets `_2` at the end.

**The first row is data, not headers.** Add a header row in the sheet first.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `25 MB` |

Everything happens in your browser. Nothing you paste or drop is sent to our servers.
