---
headings:
  definition: 'Tables for readme files and issues'
  steps: 'Make a Markdown table'
  examples: 'Spreadsheet cells and a plain list'
  options: 'Alignment and layout'
showExampleSizes: false
definition: |-
  Writing a Markdown table by hand means counting pipes. Copy the cells from your spreadsheet, paste them here and take the finished table to GitHub or your docs.
steps:
  - 'Paste cells or CSV.'
  - 'Choose the alignment if the default does not suit.'
  - 'Copy the table.'
examples:
  - title: 'Cells copied from a spreadsheet'
    input: |-
      Station	Trains	Opened
      Westend	412	1908
      Harbour | East	95	1931
    note: 'Tabs are recognized, numbers move to the right and the pipe is escaped.'
  - title: 'A row that is too long'
    input: |-
      a,b
      1,2,3
    note: 'The extra value gets its own column and a warning.'
options:
  - name: 'Delimiter'
    description: 'Found by itself, or set it.'
  - name: 'Alignment'
    description: 'Numbers right, or everything left, center or right.'
  - name: 'Header row'
    description: 'Off gives an empty header, which Markdown requires.'
  - name: 'Line up the columns'
    description: 'Adds spaces so the source reads as a table.'
errorReference:
  - code: CSV_NO_RECORDS
    description: 'There are no rows.'
  - code: CSV_UNTERMINATED_QUOTE
    description: 'A quote is opened and never closed.'
  - code: CSV_TEXT_AFTER_QUOTE
    description: 'Text follows a closing quote.'
  - code: CSV_DELIMITER_DETECTED
    description: 'Info. A delimiter other than the comma was found.'
  - code: MD_UNEVEN_ROWS
    description: 'Warning. Rows have different lengths.'
  - code: INPUT_TOO_LARGE
    description: 'The CSV is larger than 5 MiB.'
faq:
  - question: 'Can a cell have two lines?'
    answer: 'A line break inside a quoted cell is written as <br>, which GitHub shows as a new line.'
  - question: 'Can I merge cells?'
    answer: 'No. Markdown tables have no merged cells.'
  - question: 'Where do tables work?'
    answer: 'On GitHub, GitLab and most documentation tools. Plain CommonMark has no tables.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Checking the result

Paste it into the [Markdown Viewer](/markdown-viewer) to see how it renders.

## Table troubleshooting

**The table shows as plain text.** Leave an empty line before it.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The table is built in your browser and not sent to our servers.
