---
headings:
  definition: "A table instead of commas"
  steps: "View a CSV file"
  examples: "Delimiters"
  options: "Settings"
showExampleSizes: false
definition: "A CSV file is plain text, which is hard to read when rows are long. This viewer shows it as a table without changing any value: leading zeros and long numbers stay as written."
steps:
  - "Open a file or paste the text."
  - "Select a column name to sort by it. Select it again to reverse."
  - "Type in the filter box to keep matching rows. Download CSV saves the rows shown."
examples:
  - title: "Comma separated"
    input: "id,name\n007,Ada"
    note: "The zero in front stays."
  - title: "Semicolon separated"
    input: "city;total\nLondon;12,5"
    note: "Common where the comma marks decimals."
options:
  - name: "First row is a header"
    description: "Turn it off if the file has no column names."
  - name: "Filter rows"
    description: "Keeps rows where any cell contains the text."
errorReference:
  - code: INPUT_TOO_LARGE
    description: "The text is larger than 50 MB or has more than 2,000,000 lines."
  - code: CSV_NO_RECORDS
    description: "There are no rows to show."
  - code: CSV_UNTERMINATED_QUOTE
    description: "A quoted value is never closed."
  - code: CSV_TOO_MANY_COLUMNS
    description: "A row has too many columns."
faq:
  - question: "How big a file can it open?"
    answer: "Up to 50 MB."
  - question: "Can I edit cells?"
    answer: "Edit the text above the table. The table follows it."
  - question: "Is my file uploaded?"
    answer: "No. It is read in your browser."
relatedGuideIds: [csv-too-large-for-excel, csv-excel-leading-zeros]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Chart a column

To draw shares of a total, copy the name column and the number column into the [Pie Chart Maker](/pie-chart-maker).

## Why look before opening in a spreadsheet

A spreadsheet may change values while it opens a CSV file: a code such as `007` loses its zeros, a long order number is rounded after 15 digits, and some text is read as a date. This viewer shows the characters as they are in the file, so you can tell whether a problem is in the data or happened later.

## Table troubleshooting

**Everything is in one column.** The delimiter was not recognized. Comma, semicolon, tab and the vertical bar are detected.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The file is read in your browser and is not sent anywhere.
