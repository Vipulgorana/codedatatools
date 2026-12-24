---
headings:
  definition: How does JSON become CSV?
  steps: Convert JSON to CSV
  examples: Example conversions
  options: Delimiter, nesting and formula options
showExampleSizes: false
definition: |-
  JSON to CSV turns an array of objects into a table. Each object becomes a row and each field name becomes a column, in the order in which the names first appear.

  A field inside a nested object gets a column such as user.city. Values are copied as text, so an ID with more than 16 digits is not rounded on the way into the file.
steps:
  - Paste a JSON array of objects into Input JSON, or upload a .json file. A single object works too and gives one row.
  - Choose a delimiter and the other settings.
  - Select Convert to CSV, or press Ctrl+Enter (⌘+Enter on a Mac), and read any warnings above the result.
  - Copy the text or download it. An uploaded orders.json is saved as orders.csv.
examples:
  - title: Orders with a nested user
    input: |
      [
        {"id": 90071992547409931, "user": {"name": "Lindqvist, Maja", "city": "Malmö"}, "total": 149.50},
        {"id": 90071992547409932, "user": {"name": "Osei Ltd"}, "total": 20.00, "coupon": "WINTER"}
      ]
    note: 'The name that contains a comma is quoted. The second order has no city, so that cell is empty, and coupon becomes the last column because it first appears in the second object.'
  - title: Lists, null and empty values
    input: '[{"sku":"TEE-M","tags":["cotton","sale"],"weight":null,"note":""}]'
    note: 'The tags array stays together in one cell as JSON text. After conversion you can no longer tell null from an empty string, because CSV has only text and both become an empty cell.'
options:
  - name: 'Delimiter: Comma (default), Semicolon or Tab'
    description: 'Choose the semicolon if your spreadsheet uses a decimal comma, as Excel does in many European locales. Tab gives TSV, which pastes cleanly into a sheet.'
  - name: Nested objects
    description: 'Flatten with dot paths (default) makes one column per nested field. Keep compact JSON string puts the whole nested object into one cell, which is useful when another program will parse it again.'
  - name: Header row (on by default)
    description: Turn it off when you append rows to a file that already has a header.
  - name: Protect formulas (off by default)
    description: 'Adds an apostrophe in front of cells that start with =, +, - or @, which a spreadsheet could run as a formula. Negative numbers are changed as well, so use it for files that people will open, not for imports.'
  - name: Auto-process on input (off by default)
    description: Converts shortly after you stop typing, for input up to 512 KiB.
errorReference:
  - code: CSV_UNSUPPORTED_SHAPE
    description: 'Input was an empty array, top-level scalar, or array containing non-object items. Supply an array of objects or a single object.'
  - code: CSV_FORMULA_INJECTION
    description: 'Warning (CSV still produced). A header or cell starts with =, +, -, @, tab, or CR, which spreadsheets may interpret as a formula. Review the cells or turn on Protect formulas.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line. Each record becomes a row.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (CSV still produced). Repeated keys in the same object are kept as distinct numbered columns (such as key (2)) instead of overwriting each other.'
  - code: OUTPUT_TOO_LARGE
    description: 'Generated CSV exceeds the 20 MiB output limit or the 5,000-column cap.'
  - code: INPUT_TOO_COMPLEX
    description: 'JSON AST exceeds the 2,000,000-node limit.'
  - code: INPUT_TOO_DEEP
    description: 'JSON nesting exceeds the 2,500-level converter limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit and was not processed.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains a broken (unpaired) UTF-16 surrogate.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or non-standard outer space outside string literals.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before finishing a value, object, or array.'
  - code: JSON_TRAILING_COMMA
    description: 'Comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing , between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing : between an object key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must use double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Invalid JSON number syntax.'
  - code: JSON_INVALID_ESCAPE
    description: 'Invalid backslash escape sequence inside a string.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped ASCII control character inside quotes.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing quote on a string literal.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON does not allow // or /* ... */ comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra data after the first complete JSON root value.'
faq:
  - question: What JSON structure can I convert to CSV?
    answer: 'An array of objects, or one object. A list of plain values such as [1, 2] has no field names, so it is refused. If the records sit inside a wrapper such as {"data": [...]}, copy only the array.'
  - question: How are arrays inside an object converted?
    answer: 'They are written into one cell as JSON text, for example ["cotton","sale"]. The tool does not create one row per array item. If you need that, reshape the data first so that each item is its own object.'
  - question: Why do long numbers change when I open the CSV in Excel?
    answer: 'The file has the full number, but Excel keeps only 15 significant digits when it reads a cell as a number. Import the file through Data and set that column to Text instead of opening the file with a double click.'
  - question: Is it safe to open the CSV in a spreadsheet?
    answer: 'Check the warnings first. If a value starts with =, +, - or @, Excel and Google Sheets may treat it as a formula. That matters when the text came from your users. The apostrophe option makes such cells plain text.'
  - question: Can I convert the CSV back to the same JSON?
    answer: 'Not always. The CSV no longer records which cells were numbers, which were null and which were missing. CSV to JSON gives you rows again, and its Nest dotted names option rebuilds objects from names such as user.city.'
relatedGuideIds:
  - open-json-file
  - fix-invalid-json
  - large-numbers-in-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## How fields become columns

- Columns are the union of all fields. A field that exists in only one record still gets a column, and the other rows are empty there.
- Nested objects are followed to the last level, so `{"a":{"b":{"c":1}}}` becomes `a.b.c`. An empty object is written as `{}`.
- If two fields end up with the same column name, the second is numbered. `[{"a.b":1,"a":{"b":2}}]` gives the columns `a.b` and `a.b (2)`. A key that is repeated in one object is treated the same way and also produces a warning.
- Cells that contain the delimiter, a quote or a line break are put in double quotes, and quotes inside them are doubled, as [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180#section-2) describes.
- Rows end with a line feed. RFC 4180 specifies CRLF, but common spreadsheets and CSV libraries read both.

## Spreadsheet formulas in exported data

Someone who types `=HYPERLINK(...)` into a form on your site can have it run on a colleague's computer when the export is opened. This is known as [CSV injection](https://owasp.org/www-community/attacks/CSV_Injection).

The converter leaves values alone by default and warns you. With the apostrophe option on, `[{"balance":-5,"note":"=SUM(A1)"}]` becomes:

<pre tabindex="0"><code>balance,note
'-5,'=SUM(A1)</code></pre>

The formula is now harmless, and the number is now text.

## Troubleshooting a JSON to CSV conversion

**Everything ended up in one cell.** The top level is an object with the list inside it. `{"items":[{"id":1}]}` is one record with one field. Paste only the part from `[` to `]`.

**"Array item 0 is number; expected a JSON array of objects or a single object."** The list holds plain values. Give each one a name, for example `[{"value":1},{"value":2}]`.

**The file has one JSON object per line.** This is called JSON Lines or NDJSON. Paste it as it is: each record becomes a row.

**`00123` shows as `123`.** The zeros are in the CSV. The spreadsheet removed them when it read the column as numbers, so import that column as text.

**Accented letters look wrong in Excel.** The download is UTF-8 without a byte order mark, and Excel may guess a different encoding when you double-click the file. Use **Data → From Text/CSV** and choose UTF-8.

If the JSON itself has a syntax error, the message gives the line and column. The [JSON Validator](/json-validator) shows the same error without converting anything.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB`. Copy and Download still give you everything |
| CSV size | `20 MiB` |
| Columns | `5,000` |

Input above `128 KiB` runs in a background thread for at most `30 s`.

Customer exports often contain personal data. The conversion happens in your browser and the records are not sent to our servers, but the downloaded file is an ordinary unprotected file on your computer. To go the other way, use [CSV to JSON](/csv-to-json).
