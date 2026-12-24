---
headings:
  definition: What gets lost on the way to CSV?
  steps: How to convert Excel to CSV
  examples: Cells pasted from a spreadsheet
  options: Which sheet, and how it is written
showExampleSizes: false
definition: |-
  Colors, formulas, comments and column widths go, because a CSV holds nothing but text. What should not get lost is the data, and that happens more often than you would think: a date turns into 45964, or a second sheet is forgotten.

  You get the values as they are stored, dates written as 2025-11-03, and the names of the sheets that you didn't convert.
steps:
  - Drop an .xlsx file on the page. You can also paste cells that you copied from Excel or Google Sheets.
  - For another sheet than the first one, type its name under Sheet.
  - Choose a delimiter. Many programs in Europe expect a semicolon.
  - Select Convert to CSV, then copy or download the result.
examples:
  - title: Cells with a comma and quotes
    input: "Name\tCity\tNote\nJonas\tKiel, DE\t\"said \"\"later\"\"\"\nMira\tGraz\t"
    note: 'Copied cells arrive with tabs between them. Kiel, DE gets quotes in the CSV, or its comma would start a new column.'
  - title: A timetable with a gap
    input: "Room\tMonday\tTuesday\nA1\tMaths\tHistory\nB2\t\tArt"
    note: 'The empty cell stays as nothing between two commas, so Art is still under Tuesday.'
options:
  - name: Sheet
    description: The name of a sheet, or its number counted from 1. Empty takes the first visible sheet.
  - name: Delimiter
    description: Comma, semicolon, tab or pipe. Values that contain it are put in quotes.
  - name: Skip empty rows
    description: Off by default, so that the row numbers match the sheet. Empty rows at the end are always left out.
  - name: Mark as UTF-8
    description: Adds an invisible mark at the start of the file. Turn it on if the CSV will be opened in Excel by double click.
errorReference:
  - code: XLSX_NOT_A_WORKBOOK
    description: The file is not an .xlsx workbook, whatever its name says.
  - code: XLSX_OLD_FORMAT
    description: An .xls file from Excel 2003 or earlier, or a workbook with a password.
  - code: XLSX_DAMAGED
    description: A part of the workbook is missing or can't be unpacked.
  - code: XLSX_SHEET_NOT_FOUND
    description: No sheet has the name you typed. The message lists the names that exist.
  - code: XLSX_OTHER_SHEETS
    description: 'Info. The workbook has more sheets than the one shown.'
  - code: XLSX_NO_CELLS
    description: The sheet has no filled cells.
  - code: CSV_UNTERMINATED_QUOTE
    description: Pasted cells contain a quote that is never closed.
  - code: CSV_TEXT_AFTER_QUOTE
    description: In pasted cells, text follows a closing quote.
  - code: INPUT_INVALID_UNICODE
    description: Pasted text contains half of a character pair.
  - code: INPUT_TOO_LARGE
    description: The file is larger than 10 MiB.
  - code: OUTPUT_TOO_LARGE
    description: The CSV, or the unpacked sheet, is too large for the browser.
faq:
  - question: Can I convert an .xls file?
    answer: 'No, that format is a different one from before 2007. Open the file in Excel, LibreOffice or Google Sheets and save it as .xlsx first.'
  - question: What happens to formulas?
    answer: 'You get the result that was saved with the file. If a program wrote the workbook without calculating it, those cells are empty. Open it once in Excel and save it.'
  - question: Why does a price have more decimals than in Excel?
    answer: 'Excel shows a rounded number and stores the full one. The CSV gets the stored value, so 12.35 on the screen can be 12.3456 in the file.'
  - question: How do I export all sheets?
    answer: 'One after the other. A CSV file can hold a single table, so each sheet needs its own file.'
relatedGuideIds: [csv-excel-leading-zeros]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Dates, times and yes or no

Excel stores a date as the number of days since 1900 and only shows it as a date. The converter looks at the format of the cell to know which numbers are dates.

| In Excel | In the CSV |
| --- | --- |
| 3-Nov-25 | `2025-11-03` |
| 11/3/2025 2:30 PM | `2025-11-03 14:30:00` |
| 7:45 | `07:45:00` |
| TRUE | `TRUE` |
| 12% | `0.12` |

Workbooks that count from 1904, as old Mac versions did, are converted with the right offset.

## Excel to CSV troubleshooting

**The wrong sheet was converted.** The first visible sheet is taken. The note above the result names the others.

**Letters such as é look wrong in Excel.** The CSV is fine, but Excel didn't recognize UTF-8. Turn on **Mark as UTF-8** and download again.

**ZIP codes have no zeros.** They were already stored as numbers in the workbook, and a special format added the zero on the screen. Set the column to Text and enter them again, or add the zeros in the program that reads the CSV.

**The file is refused but opens in Excel.** Check for a password, which encrypts the whole file.

To go the other way, use [CSV to Excel](/csv-to-excel). For an API, you can paste the result into [CSV to JSON](/csv-to-json).

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

An .xlsx file is a ZIP archive, so 10 MiB can hold a few hundred thousand rows. Your browser unpacks it, and the workbook is not sent to our servers. Macros in .xlsm files are ignored.
