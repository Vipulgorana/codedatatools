---
headings:
  definition: What happens to each cell?
  steps: How to convert CSV to JSON
  examples: Rows and the JSON they become
  options: Conversion options
showExampleSizes: false
definition: |-
  CSV to JSON reads the first line as column names and turns every following row into an object. CSV stores only text, so the converter has to decide which cells are numbers or booleans.

  It is cautious. A cell becomes a number only if JSON can hold the same digits, so 02139 and a 17-digit ID stay strings.
steps:
  - Paste rows into Input CSV, or upload a .csv, .tsv or UTF-8 .txt file.
  - Leave Delimiter on Auto-detect, or choose it yourself.
  - Check the first objects on the right. A file above 512 KiB is converted when you select Convert to JSON.
  - Read the warnings above the result, then copy or download the JSON.
examples:
  - title: A customer export
    input: |
      id,name,zip,balance,active
      90071992547409931,"Lovelace, Ada",02139,1250.50,true
      42,"Grace ""Amazing"" Hopper",10001,,FALSE
    note: 'The long id and the ZIP code stay strings. 1250.50 keeps its zero, FALSE becomes false, and the empty balance becomes an empty string.'
  - title: Semicolons and decimal commas
    input: |
      city;temperature
      Berlin;3,5
      Oslo;-2
    note: 'The semicolon is detected from the first line. 3,5 stays a string because a JSON number needs a decimal point.'
options:
  - name: Delimiter
    description: Auto-detect looks at the first line. Choose comma, semicolon, tab or pipe if the result has a single column.
  - name: Rows as
    description: Objects use the header names as keys. Arrays write each row, including the header, as a list.
  - name: Indentation
    description: 2 spaces, 4 spaces, or Compact for one line.
  - name: Header row
    description: On by default. When off, the keys are column_1, column_2 and so on.
  - name: Detect types
    description: On by default. Turn it off to keep every cell as a string.
  - name: Empty as null
    description: Off by default, which writes an empty string.
  - name: Nest dotted names
    description: Off by default. When on, the columns user.name and user.city become one object called user with the keys name and city.
errorReference:
  - code: CSV_UNTERMINATED_QUOTE
    description: 'A field starts with a quote that is never closed.'
  - code: CSV_TEXT_AFTER_QUOTE
    description: 'There is text after a closing quote. Write a quote inside a quoted field twice.'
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
  - code: CSV_NESTED_CONFLICT
    description: 'Warning. A dotted name could not be nested, because a part of it is empty or another column already holds a value there. It stays one key.'
  - code: CSV_QUOTE_IN_UNQUOTED_FIELD
    description: 'Warning. A quote appears inside a field that is not quoted. It was kept as text.'
  - code: CSV_NO_DATA_ROWS
    description: 'Warning. There is a header but no rows, so the result is an empty array.'
  - code: CSV_DELIMITER_DETECTED
    description: 'Info. Names the detected separator when it is not a comma.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: OUTPUT_TOO_LARGE
    description: 'The JSON would be larger than 20 MiB. Header names repeat in every object, so try Compact or Arrays.'
faq:
  - question: Why did one of my numbers stay a string?
    answer: 'It has a leading zero or plus sign, more than 15 digits, an exponent such as 1e5, or a decimal comma. Spaces around a number also keep it a string.'
  - question: What if rows have different numbers of cells?
    answer: 'Nothing is thrown away. A short row gets empty values, a long one gets extra keys named by position, and a warning gives the first uneven line.'
  - question: Do dotted headers become nested objects?
    answer: 'Only if you turn on Nest dotted names. Otherwise a column called billing.city stays a single key with a dot in it. Numbers in a name, as in tags.0, become keys and not list positions.'
  - question: Can I open an .xlsx file?
    answer: 'No. Save the sheet as CSV UTF-8 in your spreadsheet program first.'
relatedGuideIds:
  - large-numbers-in-json
  - garbled-characters
  - csv-excel-leading-zeros
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Check the types before you import

Quotes in CSV do not mark a value as text: `"12"` and `12` both become a number. If a column such as an order number must always be a string, turn off **Detect types** and convert the other columns in your own code.

A repeated header gets a number, as in `a (2)`, so that no column overwrites another.

The reverse direction is [JSON to CSV](/json-to-csv).

## CSV troubleshooting

**Each object has one long key.** The delimiter was guessed wrong. Select it in the toolbar.

**"A quoted field is never closed."** The line shown is where the field starts. Find the missing quote from there.

**A value begins with a literal quote character.** There is a space between the comma and the quote, so the quote is read as text. Remove the space.

**Accented letters are wrong or the upload is refused.** The file is not UTF-8. Export it again as CSV UTF-8.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Columns | `5,000` |
| Generated JSON | `20 MiB` |

Blank lines are skipped. Rows are parsed by your browser and are not sent to our servers. Spreadsheet exports often hold names and addresses, so share the output with the same care as the file.
