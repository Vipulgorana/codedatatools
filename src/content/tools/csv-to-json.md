---
definition: Turn CSV, TSV or other delimited rows into a JSON array in your browser. CSV to JSON takes property names from the header row, reads quoted fields with commas and line breaks, and converts a cell to a number only when no digits can be lost, so ZIP codes and long IDs stay intact.
steps:
  - Paste rows into Input CSV, upload a .csv, .tsv or UTF-8 .txt file, or click Sample.
  - Leave Delimiter on Detect automatically, or pick Comma, Semicolon, Tab or Pipe. Row shape, indentation and value types are under Options.
  - Click Convert to JSON or press Ctrl/⌘+Enter.
  - Read any warnings about uneven rows or repeated headers, then use Copy or Download.
examples:
  - title: Quoted fields, leading zeros and a long ID
    input: |
      id,name,zip,balance,active
      90071992547409931,"Lovelace, Ada",02139,1250.50,true
      42,"Grace ""Amazing"" Hopper",10001,,FALSE
    note: The 17-digit id and the ZIP code 02139 stay strings because a JSON number would change them. The balance keeps its trailing zero.
  - title: Semicolon-separated export with decimal commas
    input: |
      city;temperature
      Berlin;3,5
      Oslo;-2
    note: The semicolon is detected from the first line. "3,5" stays a string because JSON numbers use a decimal point.
options:
  - name: Delimiter
    description: Detect automatically picks the separator that occurs most often outside quotes in the first line. Choose one yourself if the result has a single column.
  - name: Rows as
    description: Objects use the header names as keys. Arrays keep every row, including the header, as a plain list of values.
  - name: Indentation
    description: 2 spaces, 4 spaces, or Compact for JSON on one line.
  - name: First row is a header
    description: On by default. When off, objects use column_1, column_2 and so on, and the first row becomes data.
  - name: Detect numbers and booleans
    description: On by default. Plain decimals of up to 15 digits become numbers, and true or false in any letter case becomes a boolean. Turn it off to keep every cell as a string.
  - name: Write empty cells as null
    description: Off by default, which writes an empty string.
  - name: Auto-process on input
    description: Off on first visit. Converts after a short typing pause for input up to 512 KiB.
errorReference:
  - code: CSV_UNTERMINATED_QUOTE
    description: 'A field starts with a quote that is never closed.'
  - code: CSV_TEXT_AFTER_QUOTE
    description: 'Text follows a closing quote before the next delimiter. Quotes inside a quoted field must be doubled.'
  - code: CSV_NO_RECORDS
    description: 'The input has only blank lines.'
  - code: CSV_TOO_MANY_COLUMNS
    description: 'A row has more than 5,000 columns.'
  - code: CSV_ROW_LENGTH_MISMATCH
    description: 'Warning. Some rows are shorter or longer than the first row. Missing cells are written as empty and extra cells get a name such as column_4.'
  - code: CSV_DUPLICATE_HEADER
    description: 'Warning. Two columns share a header, so the later one is numbered.'
  - code: CSV_EMPTY_HEADER
    description: 'Warning. A column has no header and is named by its position.'
  - code: CSV_QUOTE_IN_UNQUOTED_FIELD
    description: 'Warning. A quote appears inside a field that is not quoted. It was kept as text.'
  - code: CSV_NO_DATA_ROWS
    description: 'Warning. There is a header but no rows, so the result is an empty array.'
  - code: CSV_DELIMITER_DETECTED
    description: 'Info. Names the detected separator when it is not a comma.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
  - code: INPUT_INVALID_UNICODE
    description: 'The input contains an unpaired UTF-16 surrogate.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: OUTPUT_TOO_LARGE
    description: 'The JSON would be larger than 20 MiB. Header names repeat in every object, so try Compact or Arrays of values.'
faq:
  - question: Why is my ID or phone number a string instead of a number?
    answer: A JSON number cannot keep a leading zero or plus sign, and most programs round numbers with more than 15 to 17 digits. Those cells stay strings so that nothing changes. Values such as 1e5 also stay strings, because they are often product codes.
  - question: What happens when rows have different lengths?
    answer: Every cell is kept. A short row gets empty values for the missing columns, a long row gets extra keys named by position, and a warning points to the first uneven row.
  - question: Can it rebuild nested objects from headers such as user.name?
    answer: No. A header with a dot stays one key, "user.name". JSON to CSV can flatten nested data, but this tool does not reverse that step.
  - question: Can I convert an Excel file?
    answer: Not directly. An .xlsx file is a compressed package rather than text. Save the sheet as CSV UTF-8 in Excel first, then upload that file.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Turning a spreadsheet export into seed data or test fixtures for an application.
- Preparing a CSV download for an API that accepts JSON.
- Checking why an import fails, using the reported line of the first uneven row or open quote.

## How cells become JSON values

| Cell | JSON value | Reason |
| --- | --- | --- |
| `12` or `-3.50` | `12`, `-3.50` | Plain decimal, written exactly as in the CSV |
| `007` | `"007"` | JSON does not allow leading zeros |
| `12345678901234567` | `"12345678901234567"` | More than 15 digits can be rounded |
| `TRUE` | `true` | Spreadsheets often export booleans in capitals |
| `null` or `N/A` | `"null"`, `"N/A"` | CSV has no null, so the word is treated as text |

Quoting does not change the type: `"12"` and `12` both become a number, because many programs quote every field. Spaces around a value are kept, as RFC 4180 requires.

## Common errors and troubleshooting

- **Everything lands in one column:** The delimiter is wrong. Choose it in the toolbar instead of using detection.
- **A quote is never closed (`CSV_UNTERMINATED_QUOTE`):** The position shown is where the field starts. Look for a missing closing quote from there on.
- **Accented letters are replaced or the file is refused:** The file is not UTF-8. Export it again as CSV UTF-8.

## Limits and resource protection

- Conversion runs in browser memory, and in a Web Worker above `128 KiB` with **Cancel** and a `30 s` timeout.
- Input is capped at `10 MiB`, output at `20 MiB` and rows at `5,000` columns. Blank lines are skipped.
- Open **Options** → **Reset and discard undo history** to clear the input and output.
