---
headings:
  definition: Why not open the CSV in Excel directly?
  steps: How to convert CSV to Excel
  examples: What each column becomes
  options: Settings for the sheet
showExampleSizes: false
definition: |-
  Because Excel guesses, and it guesses before you can stop it. A ZIP code like 02139 loses its zero, and a 17-digit order number ends in zeros that were never there. Once the file is saved, the lost digits are gone.

  Here the types are written into the workbook, so Excel has nothing left to guess. Values that would be damaged as a number are stored as text.
steps:
  - Paste the rows, or upload a .csv, .tsv or UTF-8 .txt file.
  - Leave Delimiter on Auto-detect unless everything lands in one column.
  - Check the preview. Numbers and dates stand on the right, text on the left.
  - Select Download to get the .xlsx file.
examples:
  - title: Orders with ZIP codes
    input: |
      order,placed,zip,total
      1004,2025-11-03,02139,89.90
      1005,2025-11-04,10001,120
      1006,2025-11-04,60614,15.25
    note: 'Only 02139 is text in the zip column. If you want every ZIP code as text, turn off Numbers and dates.'
  - title: A European export with decimal commas
    input: |
      article;price;stock
      Desk lamp;39,90;12
      Office chair;249;3
    note: 'Files with semicolons usually write 39,90 for 39.90, so it becomes a number. Excel shows it with the comma or point of your own country.'
options:
  - name: Delimiter
    description: Auto-detect looks at the first line. You can also set comma, semicolon, tab or pipe.
  - name: Sheet name
    description: 'Sheet1 if you leave it empty. Excel allows 31 characters and no [ ] : * ? / \.'
  - name: Header row
    description: On by default. The first row is bold, stays in view when you scroll and gets filter buttons.
  - name: Numbers and dates
    description: On by default. When off, every cell is text and looks exactly as in the CSV.
errorReference:
  - code: CSV_NO_RECORDS
    description: The input has only blank lines.
  - code: CSV_UNTERMINATED_QUOTE
    description: A field starts with a quote that is never closed.
  - code: CSV_TEXT_AFTER_QUOTE
    description: Text follows a closing quote before the next delimiter.
  - code: CSV_DELIMITER_DETECTED
    description: 'Info. Names the separator that was found when it is not a comma.'
  - code: XLSX_TOO_MANY_ROWS
    description: The file has more rows than one Excel sheet can hold.
  - code: XLSX_TOO_MANY_COLUMNS
    description: A row has more columns than an Excel sheet. The wrong delimiter is the usual reason.
  - code: XLSX_CELL_TOO_LONG
    description: One value is longer than an Excel cell allows.
  - code: XLSX_KEPT_AS_TEXT
    description: 'Info. Counts the values that look like numbers but were kept as text, with an example.'
  - code: XLSX_SHEET_NAME_CHANGED
    description: 'Info. The sheet name had characters that Excel refuses, or was too long.'
  - code: INPUT_INVALID_UNICODE
    description: The text contains half of a character pair.
  - code: INPUT_TOO_LARGE
    description: The CSV is larger than 25 MB.
faq:
  - question: Which dates are recognized?
    answer: 'Only 2025-11-03, with or without a time such as 2025-11-03 14:30. Nobody can tell whether 03/11/2025 is in March or November, so dates like that stay text.'
  - question: Why is there a green corner in some cells?
    answer: 'Excel marks numbers that are stored as text. It is a hint and not an error, and here it is what keeps the leading zeros.'
  - question: Are formulas in the CSV run?
    answer: 'No. A cell that starts with an equals sign is stored as text. That also protects you from exports with a harmful formula in them.'
  - question: Does the file open in Google Sheets and LibreOffice?
    answer: 'Yes, both open .xlsx files. We checked the result with LibreOffice, including the dates, the frozen header and the filter.'
relatedGuideIds: [csv-excel-leading-zeros, csv-to-excel-converters-compared]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## What becomes a number

`1250`, `-3.5` and `0.75` do. These stay text, because Excel would change them or could mean something else:

- a leading zero or plus sign, as in `02139` or `+49301234567`
- whole numbers of 12 or more digits, such as barcodes and tracking numbers, which Excel shows like 8.9E+12
- more than 15 digits in any number, which is all that Excel keeps
- an exponent such as `1E5`, which is often a part number
- thousands separators, percent signs and currencies

To calculate with a column that stayed text, select it in Excel and use **Data > Text to Columns > Finish**.

## CSV to Excel troubleshooting

**Everything is in column A.** The wrong delimiter was used. Choose it yourself and convert again.

**Accented letters are broken, or the upload is refused.** The CSV isn't UTF-8. Old Excel versions export in the character set of the country. Save it again as CSV UTF-8.

**Rows are shifted to the right.** A value contains the delimiter without quotes around it, such as a comma in an address. Fix it where the file was exported.

The way back is [Excel to CSV](/excel-to-csv), and [CSV to JSON](/csv-to-json) uses the same rules for zeros and long IDs.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `25 MB` |
| Updates as you type | Up to `2 MB` |
| Rows | `1,048,576` |
| Columns | `16,384` |
| Characters in a cell | `32,767` |

The workbook is built by your browser and the rows are not sent to our servers. It has one sheet and no formulas, colors or charts.
